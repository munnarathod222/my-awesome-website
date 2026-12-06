import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import logger from '../utils/logger.js';
import { getWorkforceDb } from './supabaseWorkforceClient.js';
import { ingestEvent } from './auditService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../../../data');
const PRIVATE_VAULT_DIR = path.resolve(__dirname, '../../private_vault');
const VAULT_STORE_FILE = path.join(DATA_DIR, 'corporate_vault_store.json');

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY || '';
const VAULT_BUCKET = process.env.VAULT_STORAGE_BUCKET || 'vault-private';
const SIGNING_SECRET = process.env.VAULT_SIGNING_SECRET || process.env.JWT_SECRET || 'jbc-corporate-vault-hmac-secret-2026';

export const VALID_CATEGORIES = new Set([
  'KYC',
  'BANKING',
  'FLEET_RC',
  'DIRECTOR_KYC',
  'ITR',
  'GST_RETURN',
  'AGREEMENT',
]);

export const VALID_PERIOD_TYPES = new Set(['MONTHLY', 'QUARTERLY', 'ANNUAL', 'NONE']);
export const VALID_FILING_STATUSES = new Set(['FILED', 'PENDING', 'OVERDUE', 'N/A']);

function normalizeCategory(raw) {
  const s = String(raw || '').trim().toUpperCase();
  if (VALID_CATEGORIES.has(s)) return s;
  if (s.includes('ITR')) return 'ITR';
  if (s.includes('GST_RETURN') || s.includes('TAX RETURNS (GST)')) return 'GST_RETURN';
  if (s.includes('FLEET') || s.includes('RC') || s.includes('VEHICLE')) return 'FLEET_RC';
  if (s.includes('DIRECTOR') || s.includes('AADHAAR') || s.includes('LICENSE')) return 'DIRECTOR_KYC';
  if (s.includes('BANK') || s.includes('FINANCIAL')) return 'BANKING';
  if (s.includes('AGREEMENT') || s.includes('CONTRACT') || s.includes('LOAN')) return 'AGREEMENT';
  return 'KYC';
}

function normalizeFy(raw) {
  const s = String(raw || '').trim();
  if (!s || s === 'N/A') return 'N/A';
  return s.replace(/^FY\s+/i, '');
}

function readLocalStore() {
  try {
    if (fs.existsSync(VAULT_STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(VAULT_STORE_FILE, 'utf8'));
      return {
        documents: Array.isArray(parsed.documents) ? parsed.documents : [],
        shares: Array.isArray(parsed.shares) ? parsed.shares : [],
        logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      };
    }
  } catch (err) {
    logger.warn('[VaultService] Local store read failed:', err.message);
  }
  return { documents: [], shares: [], logs: [] };
}

function writeLocalStore(store) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(VAULT_STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch (err) {
    logger.warn('[VaultService] Local store write failed:', err.message);
  }
}

export function signFileAccessToken(docId, side = 'front', ttlSeconds = 600, shareToken = '') {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${docId}:${side}:${exp}:${shareToken || ''}`;
  const sig = crypto.createHmac('sha256', SIGNING_SECRET).update(payload).digest('hex');
  const params = new URLSearchParams({ exp: String(exp), sig, side });
  if (shareToken) params.set('share', shareToken);
  return `/api/vault/files/${encodeURIComponent(docId)}?${params.toString()}`;
}

export function verifyFileAccessToken(docId, { exp, sig, side = 'front', share = '' }) {
  const expNum = Number(exp);
  if (!Number.isFinite(expNum) || expNum < Math.floor(Date.now() / 1000)) return false;
  const payload = `${docId}:${side}:${expNum}:${share || ''}`;
  const expected = crypto.createHmac('sha256', SIGNING_SECRET).update(payload).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(String(sig || '')), Buffer.from(expected));
  } catch {
    return false;
  }
}

async function uploadToPrivateStorage(fileBuffer, originalName, mimeType) {
  const safeName = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}_${path.basename(originalName || 'document.pdf').replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  if (!fs.existsSync(PRIVATE_VAULT_DIR)) fs.mkdirSync(PRIVATE_VAULT_DIR, { recursive: true });
  const localPath = path.join(PRIVATE_VAULT_DIR, safeName);
  fs.writeFileSync(localPath, fileBuffer);

  // Also upload to private Supabase Storage bucket if configured
  if (SUPABASE_URL && SUPABASE_KEY) {
    try {
      const upRes = await fetch(`${SUPABASE_URL}/storage/v1/object/${VAULT_BUCKET}/${safeName}`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': mimeType || 'application/octet-stream',
          'x-upsert': 'true',
        },
        body: fileBuffer,
      });
      if (upRes.ok) {
        return `supabase://${VAULT_BUCKET}/${safeName}`;
      }
    } catch (err) {
      logger.warn('[VaultService] Supabase private bucket upload fallback to local:', err.message);
    }
  }
  return `local://${safeName}`;
}

export async function logVaultAccess({ event_type, document_id = '', share_token = '', actor = {}, req = null, metadata = {} }) {
  const entry = {
    id: crypto.randomUUID(),
    event_type,
    document_id: String(document_id || ''),
    share_token: String(share_token || ''),
    actor_id: String(actor?.id || ''),
    actor_name: String(actor?.name || actor?.email || 'System'),
    ip_address: req ? String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim() : '',
    user_agent: req ? String(req.headers['user-agent'] || '').slice(0, 220) : '',
    metadata,
    created_at: new Date().toISOString(),
  };

  const store = readLocalStore();
  store.logs.unshift(entry);
  if (store.logs.length > 500) store.logs.length = 500;
  writeLocalStore(store);

  try {
    const db = getWorkforceDb();
    if (db) {
      await db.from('vault_access_logs').insert([entry]);
    }
  } catch (err) {
    logger.warn('[VaultService] DB audit log warning:', err.message);
  }

  try {
    ingestEvent({
      module: 'DOCUMENTS',
      entity_type: 'VAULT_DOCUMENT',
      entity_id: String(document_id || share_token || 'VAULT'),
      action: event_type,
      outcome: 'SUCCESS',
      severity: 'INFO',
      details: `Company Vault: ${event_type}${document_id ? ` (${document_id})` : ''}`,
      actor: {
        id: actor?.id || 'system',
        name: actor?.name || 'System',
        email: actor?.email || '',
        role: actor?.role || 'user',
        tenant_id: 'JBC_MAIN',
      },
      new_values: metadata,
    });
  } catch (_) {}

  return entry;
}

export async function listVaultDocuments({ category = 'ALL', financial_year = 'ALL', return_type = 'ALL' } = {}) {
  let docs = [];
  try {
    const db = getWorkforceDb();
    if (db) {
      const { data, error } = await db
        .from('vault_documents')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && Array.isArray(data)) docs = data;
    }
  } catch (err) {
    logger.warn('[VaultService] Supabase list warning:', err.message);
  }

  const store = readLocalStore();
  if (docs.length === 0 && store.documents.length > 0) {
    docs = store.documents;
  } else if (store.documents.length > 0) {
    const seen = new Set(docs.map((d) => d.id));
    for (const localDoc of store.documents) {
      if (!seen.has(localDoc.id)) docs.push(localDoc);
    }
  }

  return docs.filter((d) => {
    if (category !== 'ALL' && normalizeCategory(d.category) !== normalizeCategory(category)) return false;
    if (financial_year !== 'ALL' && normalizeFy(d.financial_year) !== normalizeFy(financial_year)) return false;
    if (return_type !== 'ALL' && String(d.return_type || '').toUpperCase() !== String(return_type).toUpperCase()) return false;
    return true;
  });
}

export async function createVaultDocument(body, files = {}, actor = {}, req = null) {
  const title = String(body.title || '').trim();
  if (!title) {
    const e = new Error('Document title is required');
    e.statusCode = 400;
    throw e;
  }

  const frontFile = Array.isArray(files.file) ? files.file[0] : files.file || null;
  const backFile = Array.isArray(files.back_file) ? files.back_file[0] : files.back_file || null;

  let storagePath = '';
  let backStoragePath = '';
  let fileName = String(body.file_name || '');
  let mimeType = 'application/pdf';
  let fileSize = String(body.file_size || 'N/A');

  if (frontFile) {
    storagePath = await uploadToPrivateStorage(frontFile.buffer, frontFile.originalname, frontFile.mimetype);
    fileName = frontFile.originalname;
    mimeType = frontFile.mimetype || 'application/pdf';
    fileSize = `${(frontFile.size / (1024 * 1024)).toFixed(2)} MB`;
  }
  if (backFile) {
    backStoragePath = await uploadToPrivateStorage(backFile.buffer, backFile.originalname, backFile.mimetype);
  }

  const category = normalizeCategory(body.category);
  const periodType = VALID_PERIOD_TYPES.has(String(body.period_type || '').toUpperCase())
    ? String(body.period_type).toUpperCase()
    : category === 'GST_RETURN'
      ? 'MONTHLY'
      : category === 'ITR'
        ? 'ANNUAL'
        : 'NONE';

  const taxMonth = body.tax_month ? Number(body.tax_month) : null;
  const doc = {
    id: crypto.randomUUID(),
    title,
    category,
    sub_category: String(body.sub_category || 'General').trim(),
    storage_path: storagePath,
    back_storage_path: backStoragePath,
    legacy_file_url: String(body.legacy_file_url || '').trim(),
    file_name: fileName || title,
    mime_type: mimeType,
    file_size: fileSize,
    financial_year: normalizeFy(body.financial_year),
    period_type: periodType,
    tax_month: taxMonth && taxMonth >= 1 && taxMonth <= 12 ? taxMonth : null,
    tax_quarter: ['Q1', 'Q2', 'Q3', 'Q4'].includes(String(body.tax_quarter || '').toUpperCase())
      ? String(body.tax_quarter).toUpperCase()
      : null,
    return_type: String(body.return_type || '').trim().toUpperCase(),
    arn_or_ack_no: String(body.arn_or_ack_no || '').trim(),
    filing_date: body.filing_date ? String(body.filing_date).split('T')[0] : null,
    filing_status: VALID_FILING_STATUSES.has(String(body.filing_status || '').toUpperCase())
      ? String(body.filing_status).toUpperCase()
      : 'FILED',
    expiry_date: body.expiry_date ? String(body.expiry_date).split('T')[0] : null,
    notes: String(body.notes || '').trim(),
    metadata: {},
    uploaded_by: String(actor?.id || actor?.name || 'admin'),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const store = readLocalStore();
  store.documents.unshift(doc);
  writeLocalStore(store);

  try {
    const db = getWorkforceDb();
    if (db) {
      await db.from('vault_documents').insert([doc]);
    }
  } catch (err) {
    logger.warn('[VaultService] Supabase insert warning:', err.message);
  }

  await logVaultAccess({
    event_type: 'UPLOAD',
    document_id: doc.id,
    actor,
    req,
    metadata: { title: doc.title, category: doc.category, return_type: doc.return_type, financial_year: doc.financial_year },
  });

  return doc;
}

export async function updateVaultDocument(docId, patch = {}, actor = {}, req = null) {
  const store = readLocalStore();
  let updated = null;
  store.documents = store.documents.map((d) => {
    if (d.id !== docId) return d;
    updated = {
      ...d,
      ...(patch.title !== undefined ? { title: String(patch.title).trim() } : {}),
      ...(patch.category !== undefined ? { category: normalizeCategory(patch.category) } : {}),
      ...(patch.sub_category !== undefined ? { sub_category: String(patch.sub_category).trim() } : {}),
      ...(patch.financial_year !== undefined ? { financial_year: normalizeFy(patch.financial_year) } : {}),
      ...(patch.period_type !== undefined ? { period_type: String(patch.period_type).toUpperCase() } : {}),
      ...(patch.tax_month !== undefined ? { tax_month: patch.tax_month ? Number(patch.tax_month) : null } : {}),
      ...(patch.tax_quarter !== undefined ? { tax_quarter: patch.tax_quarter || null } : {}),
      ...(patch.return_type !== undefined ? { return_type: String(patch.return_type).toUpperCase() } : {}),
      ...(patch.arn_or_ack_no !== undefined ? { arn_or_ack_no: String(patch.arn_or_ack_no).trim() } : {}),
      ...(patch.filing_date !== undefined ? { filing_date: patch.filing_date || null } : {}),
      ...(patch.filing_status !== undefined ? { filing_status: String(patch.filing_status).toUpperCase() } : {}),
      ...(patch.expiry_date !== undefined ? { expiry_date: patch.expiry_date || null } : {}),
      ...(patch.notes !== undefined ? { notes: String(patch.notes).trim() } : {}),
      updated_at: new Date().toISOString(),
    };
    return updated;
  });
  if (updated) writeLocalStore(store);

  try {
    const db = getWorkforceDb();
    if (db) {
      const dbPatch = { ...patch, updated_at: new Date().toISOString() };
      const { data } = await db.from('vault_documents').update(dbPatch).eq('id', docId).select('*').single();
      if (data) updated = data;
    }
  } catch (err) {
    logger.warn('[VaultService] Supabase update warning:', err.message);
  }

  if (!updated) {
    const e = new Error('Vault document not found');
    e.statusCode = 404;
    throw e;
  }

  await logVaultAccess({
    event_type: 'DOC_UPDATED',
    document_id: docId,
    actor,
    req,
    metadata: { fields: Object.keys(patch) },
  });

  return updated;
}

export async function getDocumentById(docId) {
  try {
    const db = getWorkforceDb();
    if (db) {
      const { data } = await db.from('vault_documents').select('*').eq('id', docId).single();
      if (data) return data;
    }
  } catch (_) {}
  const store = readLocalStore();
  return store.documents.find((d) => d.id === docId) || null;
}

export async function getSignedUrlForDocument(docId, { side = 'front', ttlSeconds = 600, actor = {}, req = null, shareToken = '' } = {}) {
  const doc = await getDocumentById(docId);
  if (!doc) {
    const e = new Error('Vault document not found');
    e.statusCode = 404;
    throw e;
  }
  const targetPath = side === 'back' ? doc.back_storage_path : doc.storage_path;

  let url = '';
  if (targetPath && targetPath.startsWith(`supabase://${VAULT_BUCKET}/`) && SUPABASE_URL && SUPABASE_KEY) {
    const objectName = targetPath.replace(`supabase://${VAULT_BUCKET}/`, '');
    try {
      const signRes = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/${VAULT_BUCKET}/${objectName}`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ expiresIn: ttlSeconds }),
      });
      if (signRes.ok) {
        const j = await signRes.json();
        if (j?.signedURL) url = `${SUPABASE_URL}/storage/v1${j.signedURL}`;
      }
    } catch (_) {}
  }

  if (!url) {
    if (targetPath) {
      url = signFileAccessToken(docId, side, ttlSeconds, shareToken);
    } else if (doc.legacy_file_url) {
      url = doc.legacy_file_url;
    }
  }

  await logVaultAccess({
    event_type: 'SIGNED_URL_ISSUED',
    document_id: docId,
    share_token: shareToken,
    actor,
    req,
    metadata: { side, ttlSeconds },
  });

  return { url, expiresIn: ttlSeconds, fileName: doc.file_name || doc.title, mimeType: doc.mime_type || 'application/pdf' };
}

export async function readPrivateFileStreamInfo(docId, side = 'front') {
  const doc = await getDocumentById(docId);
  if (!doc) return null;
  const targetPath = side === 'back' ? doc.back_storage_path : doc.storage_path;
  if (!targetPath) return null;
  const fileName = targetPath.replace(/^local:\/\//, '').replace(`supabase://${VAULT_BUCKET}/`, '');
  const localPath = path.join(PRIVATE_VAULT_DIR, path.basename(fileName));
  if (fs.existsSync(localPath)) {
    return { localPath, mimeType: doc.mime_type || 'application/pdf', fileName: doc.file_name || path.basename(localPath) };
  }
  return null;
}

export async function createShareLink({ label = 'Corporate Vault Dossier', financial_year = '', document_ids = [], include_company_profile = true, expires_in_days = 7, pack_type = 'CUSTOM', gst_months = 6 } = {}, actor = {}, req = null) {
  let finalIds = Array.isArray(document_ids) ? [...document_ids] : [];
  const allDocs = await listVaultDocuments();

  // 1-Click Loan Tax Pack auto-bundling
  if (pack_type === 'LOAN_TAX_PACK') {
    const fy = normalizeFy(financial_year || '2025-26');
    const itrDocs = allDocs.filter((d) => normalizeCategory(d.category) === 'ITR' && normalizeFy(d.financial_year) === fy);
    const gst3bDocs = allDocs
      .filter((d) => normalizeCategory(d.category) === 'GST_RETURN' && String(d.return_type || '').toUpperCase() === 'GSTR-3B' && normalizeFy(d.financial_year) === fy)
      .slice(0, Number(gst_months) === 12 ? 12 : 6);
    const auditedDocs = allDocs.filter((d) => normalizeCategory(d.category) === 'BANKING' && /balance sheet|audited|26as/i.test(`${d.title} ${d.sub_category} ${d.return_type}`));
    finalIds = [...new Set([...itrDocs, ...auditedDocs, ...gst3bDocs].map((d) => d.id))];
    label = label || `FY ${fy} Loan Tax Pack (${finalIds.length} Docs)`;
  }

  const token = crypto.randomBytes(24).toString('hex');
  const days = Math.max(1, Math.min(90, Number(expires_in_days) || 7));
  const expiresAt = new Date(Date.now() + days * 86400000).toISOString();

  const share = {
    id: crypto.randomUUID(),
    token,
    label: String(label || 'Corporate Vault Dossier').trim(),
    financial_year: normalizeFy(financial_year),
    document_ids: finalIds,
    include_company_profile: Boolean(include_company_profile),
    created_by: String(actor?.id || actor?.name || 'admin'),
    expires_at: expiresAt,
    revoked_at: null,
    view_count: 0,
    last_viewed_at: null,
    created_at: new Date().toISOString(),
  };

  const store = readLocalStore();
  store.shares.unshift(share);
  writeLocalStore(store);

  try {
    const db = getWorkforceDb();
    if (db) {
      await db.from('vault_share_links').insert([share]);
    }
  } catch (err) {
    logger.warn('[VaultService] Supabase share insert warning:', err.message);
  }

  await logVaultAccess({
    event_type: 'SHARE_CREATED',
    share_token: token,
    actor,
    req,
    metadata: { label: share.label, document_count: finalIds.length, expires_at: expiresAt, pack_type },
  });

  return share;
}

export async function resolveShareLink(token, req = null) {
  let share = null;
  try {
    const db = getWorkforceDb();
    if (db) {
      const { data } = await db.from('vault_share_links').select('*').eq('token', token).single();
      if (data) share = data;
    }
  } catch (_) {}

  const store = readLocalStore();
  if (!share) {
    share = store.shares.find((s) => s.token === token) || null;
  }

  if (!share) {
    const e = new Error('Share link not found');
    e.statusCode = 404;
    throw e;
  }
  if (share.revoked_at) {
    const e = new Error('This share link has been revoked');
    e.statusCode = 410;
    throw e;
  }
  if (new Date(share.expires_at).getTime() < Date.now()) {
    const e = new Error('This share link has expired');
    e.statusCode = 410;
    throw e;
  }

  // Increment view count
  share.view_count = Number(share.view_count || 0) + 1;
  share.last_viewed_at = new Date().toISOString();
  store.shares = store.shares.map((s) => (s.token === token ? { ...s, view_count: share.view_count, last_viewed_at: share.last_viewed_at } : s));
  writeLocalStore(store);
  try {
    const db = getWorkforceDb();
    if (db) {
      await db.from('vault_share_links').update({ view_count: share.view_count, last_viewed_at: share.last_viewed_at }).eq('token', token);
    }
  } catch (_) {}

  const allDocs = await listVaultDocuments();
  const idSet = new Set(Array.isArray(share.document_ids) ? share.document_ids : []);
  const sharedDocs = allDocs.filter((d) => idSet.size === 0 || idSet.has(d.id));

  const docsWithSignedUrls = await Promise.all(
    sharedDocs.map(async (d) => {
      const signed = d.storage_path
        ? { url: signFileAccessToken(d.id, 'front', 600, token) }
        : { url: d.legacy_file_url || '' };
      return {
        id: d.id,
        title: d.title,
        category: d.category,
        sub_category: d.sub_category,
        financial_year: d.financial_year,
        return_type: d.return_type,
        arn_or_ack_no: d.arn_or_ack_no,
        filing_date: d.filing_date,
        filing_status: d.filing_status,
        file_name: d.file_name,
        signed_url: signed.url,
      };
    })
  );

  await logVaultAccess({
    event_type: 'SHARE_VIEWED',
    share_token: token,
    actor: { id: 'external_viewer', name: 'External Dossier Viewer' },
    req,
    metadata: { label: share.label, view_count: share.view_count },
  });

  return {
    share: {
      label: share.label,
      financial_year: share.financial_year,
      expires_at: share.expires_at,
      view_count: share.view_count,
      include_company_profile: share.include_company_profile,
    },
    documents: docsWithSignedUrls,
  };
}

export async function listVaultAccessLogs(limit = 50) {
  try {
    const db = getWorkforceDb();
    if (db) {
      const { data, error } = await db
        .from('vault_access_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (!error && Array.isArray(data) && data.length > 0) return data;
    }
  } catch (_) {}
  const store = readLocalStore();
  return store.logs.slice(0, limit);
}
