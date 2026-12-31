import express from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';

const router = express.Router();
const __driverRouteDir = path.dirname(fileURLToPath(import.meta.url));
const NAV_LITE_CACHE_DIR = path.join(os.tmpdir(), 'jbc-nav-lite-cache');
const NAV_LITE_CACHE_MAX_FILES = 40;
let _sharpLoaderPromise = null;
let _navLiteLock = Promise.resolve();

const NAV_DOC_ALLOWED_COLLECTIONS = new Set([
  'vehicle_documents', 'truck_documents', 'trucks',
  'employees', 'employee_documents', 'driver_documents',
]);

async function getSharpSafe() {
  if (!_sharpLoaderPromise) {
    _sharpLoaderPromise = import('sharp')
      .then((mod) => {
        const s = mod.default || mod;
        if (typeof s.cache === 'function') s.cache(false);
        if (typeof s.concurrency === 'function') s.concurrency(1);
        return s;
      })
      .catch((err) => {
        logger.warn(`[DriverNavLite] sharp unavailable, serving original files: ${err.message}`);
        return null;
      });
  }
  return _sharpLoaderPromise;
}

function pruneNavLiteCache() {
  try {
    if (!fs.existsSync(NAV_LITE_CACHE_DIR)) return;
    const files = fs.readdirSync(NAV_LITE_CACHE_DIR)
      .filter((f) => f.endsWith('.webp'))
      .map((f) => {
        const p = path.join(NAV_LITE_CACHE_DIR, f);
        return { p, mtime: fs.statSync(p).mtimeMs };
      })
      .sort((a, b) => a.mtime - b.mtime);
    while (files.length > NAV_LITE_CACHE_MAX_FILES) {
      const oldest = files.shift();
      try { fs.unlinkSync(oldest.p); } catch (_) {}
    }
  } catch (err) {
    logger.warn(`[DriverNavLite] cache prune notice: ${err.message}`);
  }
}

async function optimizeNavImageLite(buf, cacheKey) {
  const cachePath = path.join(NAV_LITE_CACHE_DIR, `${cacheKey}.webp`);
  try {
    if (fs.existsSync(cachePath)) {
      const cached = fs.readFileSync(cachePath);
      if (cached.length > 0) return { buf: cached, contentType: 'image/webp', mode: 'cache' };
    }
  } catch (_) {}

  const sharp = await getSharpSafe();
  if (!sharp) return { buf, contentType: null, mode: 'no-sharp' };

  let release;
  const prev = _navLiteLock;
  _navLiteLock = new Promise((resolve) => { release = resolve; });
  await prev;
  try {
    if (fs.existsSync(cachePath)) {
      const cached = fs.readFileSync(cachePath);
      if (cached.length > 0) return { buf: cached, contentType: 'image/webp', mode: 'cache' };
    }
    const liteBuf = await sharp(buf, { limitInputPixels: 120000000 })
      .rotate()
      .resize({ width: 1200, withoutEnlargement: true })
      .webp({ quality: 76, effort: 3 })
      .toBuffer();
    if (liteBuf && liteBuf.length > 0 && liteBuf.length < buf.length) {
      try {
        fs.mkdirSync(NAV_LITE_CACHE_DIR, { recursive: true });
        fs.writeFileSync(cachePath, liteBuf);
        pruneNavLiteCache();
      } catch (_) {}
      return { buf: liteBuf, contentType: 'image/webp', mode: 'webp' };
    }
    return { buf, contentType: null, mode: 'orig-smaller' };
  } catch (err) {
    logger.warn(`[DriverNavLite] compress fallback (${cacheKey}): ${err.message}`);
    return { buf, contentType: null, mode: 'fallback' };
  } finally {
    release();
  }
}

/**
 * GET /api/driver/pdfjs/:file
 * Serves pdfjs-dist ESM bundle & worker from 'self' so CSP allows inline PDF canvas rendering on mobile.
 */
router.get('/pdfjs/:file', (req, res) => {
  const allowed = new Set(['pdf.min.mjs', 'pdf.worker.min.mjs']);
  const fname = String(req.params.file || '').trim();
  if (!allowed.has(fname)) {
    return res.status(404).send('Not found');
  }
  const candidates = [
    path.resolve(__driverRouteDir, '../vendor/pdfjs', fname),
    path.resolve(__driverRouteDir, '../../node_modules/pdfjs-dist/build', fname),
    path.resolve(process.cwd(), 'node_modules/pdfjs-dist/build', fname),
    path.resolve(process.cwd(), 'apps/api/node_modules/pdfjs-dist/build', fname),
  ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    return res.status(404).send('PDF renderer unavailable');
  }
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  return res.sendFile(filePath);
});

/**
 * GET /api/driver/nav-doc-view?col=&id=&file=&lite=1
 * Streams an authorized truck/DL document inline (never forces download).
 */
router.get('/nav-doc-view', async (req, res) => {
  try {
    const col = String(req.query.col || '').trim();
    const id = String(req.query.id || '').trim();
    const file = String(req.query.file || '').trim();
    const wantLite = String(req.query.lite || '') === '1';
    const isAllowed = NAV_DOC_ALLOWED_COLLECTIONS.has(col) || /^pbc_\d+$/.test(col);
    if (!isAllowed || !id || !file || file.includes('..') || file.includes('/')) {
      return res.status(400).json({ success: false, error: 'Invalid document parameters.' });
    }
    const lower = file.toLowerCase();
    const isImg = /\.(jpe?g|png|webp|gif)$/.test(lower);
    const localPort = process.env.PORT || 3001;
    const pbBase = String(pb.baseUrl || pb.baseURL || 'http://127.0.0.1:8090').replace(/\/+$/, '');
    const thumbQs = wantLite && isImg ? '?thumb=1000x0' : '';
    const candidateUrls = [
      ...(thumbQs ? [
        `${pbBase}/api/files/${encodeURIComponent(col)}/${encodeURIComponent(id)}/${encodeURIComponent(file)}${thumbQs}`,
        `http://127.0.0.1:${localPort}/hcgi/platform/api/files/${encodeURIComponent(col)}/${encodeURIComponent(id)}/${encodeURIComponent(file)}${thumbQs}`,
      ] : []),
      `http://127.0.0.1:${localPort}/hcgi/platform/api/files/${encodeURIComponent(col)}/${encodeURIComponent(id)}/${encodeURIComponent(file)}`,
      `${pbBase}/api/files/${encodeURIComponent(col)}/${encodeURIComponent(id)}/${encodeURIComponent(file)}`,
    ];
    let upstream = null;
    for (const targetUrl of candidateUrls) {
      const r = await fetch(targetUrl, {
        headers: pb.authStore?.token ? { Authorization: pb.authStore.token } : {},
      }).catch(() => null);
      if (r && r.ok) { upstream = r; break; }
    }
    if (!upstream) {
      return res.status(404).json({ success: false, error: 'Document unavailable.' });
    }
    let contentType = upstream.headers.get('content-type') || 'application/octet-stream';
    if (lower.endsWith('.pdf')) contentType = 'application/pdf';
    else if (lower.endsWith('.png') && !contentType.startsWith('image/')) contentType = 'image/png';
    else if (lower.endsWith('.webp') && !contentType.startsWith('image/')) contentType = 'image/webp';
    else if ((lower.endsWith('.jpg') || lower.endsWith('.jpeg')) && !contentType.startsWith('image/')) contentType = 'image/jpeg';

    const originalBuf = Buffer.from(await upstream.arrayBuffer());
    let outBuf = originalBuf;
    let outType = contentType;
    let liteMode = 'raw';

    if (wantLite && isImg && originalBuf.length > 120 * 1024) {
      const cacheKey = crypto.createHash('sha1').update(`${col}/${id}/${file}/${originalBuf.length}`).digest('hex');
      const opt = await optimizeNavImageLite(originalBuf, cacheKey);
      outBuf = opt.buf;
      if (opt.contentType) outType = opt.contentType;
      liteMode = opt.mode;
    }

    res.setHeader('Content-Type', outType);
    res.setHeader('Content-Disposition', 'inline; filename="view-only"');
    res.setHeader('Cache-Control', 'private, max-age=3600, stale-while-revalidate=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-JBC-Lite', liteMode);
    res.setHeader('X-JBC-Original-Bytes', String(originalBuf.length));
    res.setHeader('X-JBC-Out-Bytes', String(outBuf.length));
    return res.send(outBuf);
  } catch (err) {
    logger.warn(`[DriverNavDocView] Notice: ${err.message}`);
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /api/driver/nav-docs
 * Safe read-only endpoint for Driver Nav Portal: returns ONLY the assigned
 * truck's compliance documents and the assigned driver's Driving License (DL).
 * Never exposes salary, Aadhaar, PAN, or bank details.
 */
router.get('/nav-docs', async (req, res) => {
  try {
    const truckId = String(req.query.truck_id || '').trim();
    const truckNumber = String(req.query.truck_number || '').trim();
    const driverId = String(req.query.driver_id || '').trim();
    const driverName = String(req.query.driver_name || '').trim();

    const isMediaStr = (val) => typeof val === 'string' && (
      /^https?:\/\//i.test(val) ||
      val.startsWith('data:') ||
      /\.(pdf|jpe?g|png|webp|gif)(\?|$)/i.test(val)
    );

    const makeInlineList = (rec, fname, fallbackCol = '') => {
      if (!rec || !fname) return [];
      const arr = Array.isArray(fname) ? fname : [fname];
      const out = [];
      const col = rec.collectionId || rec.collectionName || fallbackCol;
      for (const f of arr) {
        if (!f || typeof f !== 'string') continue;
        const trimmed = f.trim();
        if (!trimmed) continue;
        const isPdf = /\.pdf(\?|$)/i.test(trimmed) || /^data:application\/pdf/i.test(trimmed);
        if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:')) {
          out.push({ url: trimmed, is_pdf: isPdf });
        } else if (col && rec.id) {
          out.push({
            url: `/api/driver/nav-doc-view?col=${encodeURIComponent(col)}&id=${encodeURIComponent(rec.id)}&file=${encodeURIComponent(trimmed)}${isPdf ? '' : '&lite=1'}`,
            is_pdf: isPdf,
          });
        }
      }
      return out;
    };

    const extractAllMedia = (rec, preferredKeys, fallbackCol) => {
      const seen = new Set();
      const pages = [];
      const pushPages = (list) => {
        for (const item of list) {
          if (!item?.url || seen.has(item.url)) continue;
          seen.add(item.url);
          pages.push(item);
        }
      };
      for (const k of preferredKeys) {
        if (rec && rec[k]) pushPages(makeInlineList(rec, rec[k], fallbackCol));
      }
      if (pages.length === 0 && rec && typeof rec === 'object') {
        for (const [k, v] of Object.entries(rec)) {
          if (k === 'id' || k === 'collectionId' || k === 'collectionName' || k === 'expand') continue;
          if (Array.isArray(v) && v.some(isMediaStr)) {
            pushPages(makeInlineList(rec, v.filter(isMediaStr), fallbackCol));
          } else if (isMediaStr(v)) {
            pushPages(makeInlineList(rec, v, fallbackCol));
          }
        }
      }
      return pages;
    };

    const getExpiryStatus = (expStr) => {
      if (!expStr) return 'VALID';
      const ms = new Date(expStr).getTime();
      if (Number.isNaN(ms)) return 'VALID';
      const daysLeft = (ms - Date.now()) / 86400000;
      if (daysLeft < 0) return 'EXPIRED';
      if (daysLeft <= 30) return 'EXPIRING_SOON';
      return 'VALID';
    };

    let truck = null;
    if (truckId) {
      truck = await pb.collection('trucks').getOne(truckId, { $autoCancel: false }).catch(() => null);
    }
    if (!truck && truckNumber) {
      const norm = truckNumber.replace(/\s+/g, '').toUpperCase();
      const allTrucks = await pb.collection('trucks').getFullList({ $autoCancel: false }).catch(() => []);
      truck = (allTrucks || []).find((t) => String(t.truck_number || '').replace(/\s+/g, '').toUpperCase() === norm) || null;
    }

    const truckDocs = [];
    if (truck?.id) {
      const truckFileKeys = ['file', 'files', 'document_file', 'document_files', 'document_url', 'file_url', 'attachment', 'attachments', 'image', 'images'];
      for (const colName of ['vehicle_documents', 'truck_documents']) {
        const docs = await pb.collection(colName).getFullList({
          filter: `truck_id = "${truck.id}"`,
          $autoCancel: false,
        }).catch(() => []);
        for (const d of docs || []) {
          const pages = extractAllMedia(d, truckFileKeys, colName);
          if (pages.length === 0) continue;
          const exp = d.expiry_date || d.valid_until || '';
          truckDocs.push({
            id: d.id,
            title: d.document_type || d.doc_type || d.title || d.name || 'Vehicle Document',
            expiry_date: exp ? String(exp).slice(0, 10) : '',
            status: getExpiryStatus(exp),
            url: pages[0].url,
            is_pdf: pages[0].is_pdf,
            pages,
          });
        }
      }
      const directFields = [
        ['rc_file', 'RC (Registration Certificate)', truck.rc_expiry],
        ['insurance_file', 'Insurance Policy', truck.insurance_expiry],
        ['permit_file', 'National / State Permit', truck.permit_expiry],
        ['fitness_file', 'Fitness Certificate (FC)', truck.fitness_expiry],
        ['puc_file', 'Pollution / PUC Certificate', truck.puc_expiry],
        ['tax_file', 'Road Tax Receipt', truck.tax_expiry],
      ];
      for (const [field, title, exp] of directFields) {
        if (!truck[field]) continue;
        const pages = makeInlineList(truck, truck[field], 'trucks');
        if (pages.length === 0) continue;
        truckDocs.push({
          id: `${truck.id}_${field}`,
          title,
          expiry_date: exp ? String(exp).slice(0, 10) : '',
          status: getExpiryStatus(exp),
          url: pages[0].url,
          is_pdf: pages[0].is_pdf,
          pages,
        });
      }
    }

    let driver = null;
    if (driverId) {
      driver = await pb.collection('employees').getOne(driverId, { $autoCancel: false }).catch(() => null);
    }
    if (!driver && driverName) {
      const target = driverName.toLowerCase();
      const allEmps = await pb.collection('employees').getFullList({ $autoCancel: false }).catch(() => []);
      driver = (allEmps || []).find((emp) => String(emp.name || emp.full_name || '').trim().toLowerCase() === target) || null;
    }

    let frontInfo = { url: '', is_pdf: false };
    let backInfo = { url: '', is_pdf: false };
    const dlPages = [];
    const dlSeen = new Set();
    const pushDlPage = (p) => {
      if (!p?.url || dlSeen.has(p.url)) return;
      dlSeen.add(p.url);
      dlPages.push(p);
    };
    let dlExpiry = driver?.license_expiry ? String(driver.license_expiry).slice(0, 10) : '';
    let dlNumber = driver?.license_number || '';

    if (driver) {
      const frontCandidates = [
        driver.license_front, driver.license_file, driver.license_photo,
        driver.dl_front, driver.dl_photo, driver.driving_license_front,
        driver.driving_license, driver.driving_license_url,
      ];
      const backCandidates = [driver.license_back, driver.dl_back, driver.driving_license_back];
      for (const fc of frontCandidates) {
        if (!fc) continue;
        const list = makeInlineList(driver, fc, 'employees');
        if (list.length > 0) {
          if (!frontInfo.url) frontInfo = list[0];
          list.forEach(pushDlPage);
        }
      }
      for (const bc of backCandidates) {
        if (!bc) continue;
        const list = makeInlineList(driver, bc, 'employees');
        if (list.length > 0) {
          if (!backInfo.url) backInfo = list[0];
          list.forEach(pushDlPage);
        }
      }

      const allEmpDocs = await pb.collection('employee_documents').getFullList({
        $autoCancel: false,
      }).catch(() => []);
      const empDocs = (allEmpDocs || []).filter((d) =>
        String(d.employee_id || '') === String(driver.id) ||
        String(d.employee || '') === String(driver.id) ||
        String(d.driver_id || '') === String(driver.id)
      );
      const empFileKeys = [
        'files', 'file', 'document_files', 'document_file',
        'front_file', 'back_file', 'file_back', 'back_image',
        'document_url', 'file_url', 'image', 'images', 'attachment', 'attachments', 'documents',
      ];
      for (const d of empDocs) {
        const label = String(d.document_type || d.doc_type || d.title || d.name || d.document_name || d.category || '').toLowerCase();
        if (!/(license|licence|\bdl\b|driving)/.test(label)) continue;
        const pages = extractAllMedia(d, empFileKeys, 'employee_documents');
        if (pages.length > 0) {
          if (label.includes('back')) {
            if (!backInfo.url) backInfo = pages[0];
          } else {
            if (!frontInfo.url) frontInfo = pages[0];
            if (!backInfo.url && pages.length > 1) backInfo = pages[1];
          }
          pages.forEach(pushDlPage);
        }
        if (!dlExpiry && (d.expiry_date || d.valid_until)) dlExpiry = String(d.expiry_date || d.valid_until).slice(0, 10);
        if (!dlNumber && d.document_number) dlNumber = d.document_number;
      }
    }

    const license = driver ? {
      name: driver.name || driver.full_name || '',
      number: dlNumber,
      expiry_date: dlExpiry,
      status: getExpiryStatus(dlExpiry),
      front_url: frontInfo.url,
      front_is_pdf: frontInfo.is_pdf,
      back_url: backInfo.url,
      back_is_pdf: backInfo.is_pdf,
      pages: dlPages,
    } : null;

    return res.json({
      success: true,
      truck_number: truck?.truck_number || truckNumber || '',
      truck_docs: truckDocs,
      license,
    });
  } catch (err) {
    logger.warn(`[DriverNavDocs] Notice: ${err.message}`);
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
