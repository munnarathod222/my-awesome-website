import express from 'express';
import crypto from 'node:crypto';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import { requireVerifiedWorkforceAuth } from '../middleware/workforceAuth.js';

const router = express.Router();

function getSigningSecret() {
  return (
    process.env.BILTY_SHARE_SECRET ||
    process.env.JWT_SECRET ||
    process.env.PB_ADMIN_PASSWORD ||
    'jbc-bilty-public-share-key-2026'
  );
}

function signTripId(tripId) {
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(String(tripId || '').trim())
    .digest('hex')
    .slice(0, 32);
}

function verifySig(tripId, sig) {
  const expected = signTripId(tripId);
  const provided = String(sig || '').trim();
  if (provided.length !== expected.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(provided, 'utf8'));
  } catch {
    return false;
  }
}

function escHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeDocUrl(url) {
  const u = String(url || '').trim();
  if (!u) return '';
  if (u.startsWith('https://') || u.startsWith('http://') || u.startsWith('/')) {
    return u;
  }
  return '';
}

function formatDate(d) {
  if (!d) return '—';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return escHtml(d);
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ── POST /api/public/bilty/:tripId/share-link ─────────────────────────────────
// Generates a signed public Bilty & POD link for a trip or LR.
router.post('/:tripId/share-link', async (req, res) => {
  try {
    const tripId = String(req.params.tripId || '').trim();
    if (!tripId) {
      return res.status(400).json({ error: 'tripId is required' });
    }
    const sig = signTripId(tripId);
    const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
    const host = req.headers['x-forwarded-host'] || req.get('host') || 'www.jaibhavanicargo.com';
    const baseUrl = `${proto}://${host}`;
    const url = `${baseUrl}/lr/${encodeURIComponent(tripId)}?sig=${sig}`;
    return res.json({ success: true, url, sig });
  } catch (err) {
    logger.error('POST /api/public/bilty/:tripId/share-link error:', err);
    return res.status(500).json({ error: err.message || 'Failed to generate share link' });
  }
});

// ── GET /lr/:tripId or /api/public/bilty/:tripId?sig=... ──────────────────────
// Public, unauthenticated Digital Bilty & POD Verification page.
router.get('/:tripId', async (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  try {
    const tripId = String(req.params.tripId || '').trim();
    const sig = String(req.query.sig || '').trim();
    const isLrPath = String(req.baseUrl || '').startsWith('/lr');

    if (!tripId || (!isLrPath && !verifySig(tripId, sig)) || (sig && !verifySig(tripId, sig))) {
      return res.status(403).send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Jai Bhavani Cargo — Invalid Link</title>
<style>body{font-family:system-ui,-apple-system,sans-serif;background:#070b14;color:#e2e8f0;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:20px}
.card{max-width:440px;background:#0d1424;border:1px solid #1e293b;border-radius:16px;padding:28px;text-align:center}
h1{font-size:20px;margin:0 0 8px;color:#fff}p{font-size:14px;color:#94a3b8;margin:0}</style></head>
<body><div class="card"><h1>Jai Bhavani Cargo</h1><p>This Bilty share link is invalid or expired. Please request a fresh link from dispatch.</p></div></body></html>`);
    }

    let trip = null;
    try {
      trip = await pb.collection('trip_logs').getOne(tripId, {
        expand: 'client_id',
        $autoCancel: false,
      });
    } catch {
      try {
        const list = await pb.collection('trip_logs').getFullList({
          filter: pb.filter('trip_id = {:tid} || lr_number = {:tid}', { tid: tripId }),
          expand: 'client_id',
          $autoCancel: false,
        });
        if (list.length > 0) trip = list[0];
      } catch (_) {}
    }

    if (!trip) {
      return res.status(404).send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Jai Bhavani Cargo — Not Found</title>
<style>body{font-family:system-ui,-apple-system,sans-serif;background:#070b14;color:#e2e8f0;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:20px}
.card{max-width:440px;background:#0d1424;border:1px solid #1e293b;border-radius:16px;padding:28px;text-align:center}
h1{font-size:20px;margin:0 0 8px;color:#fff}p{font-size:14px;color:#94a3b8;margin:0}</style></head>
<body><div class="card"><h1>Jai Bhavani Cargo</h1><p>Lorry Receipt / Bilty record could not be found.</p></div></body></html>`);
    }

    const lrNum = trip.lr_number || trip.bilty_number || trip.trip_id || trip.id;
    const clientName = trip.expand?.client_id?.client_name || trip.expand?.client_id?.name || trip.client_name || '—';
    const route = trip.route || `${trip.origin || ''} → ${trip.destination || ''}`.trim() || '—';
    const truck = trip.truck_number || '—';
    const driver = trip.driver_name || '—';
    const podStatus = trip.pod_status || (trip.pod_file_url || trip.pod_file ? 'Uploaded' : 'Pending');
    const isVerified = String(podStatus).toLowerCase() === 'verified';

    const docs = [
      { label: 'Lorry Receipt (LR Copy)', url: safeDocUrl(trip.lr_file_url || trip.lr_file) },
      { label: 'Signed POD', url: safeDocUrl(trip.pod_file_url || trip.pod_file || trip.pod_link) },
      { label: 'Invoice Copy', url: safeDocUrl(trip.invoice_file_url || trip.invoice_file) },
      { label: 'E-Way Bill', url: safeDocUrl(trip.eway_bill_file_url || trip.eway_bill_file) },
    ].filter((d) => Boolean(d.url));

    const courierName = trip.pod_courier_name || '';
    const courierTracking = trip.pod_tracking_number || '';

    res.setHeader('Content-Security-Policy', "default-src 'self' https: data: blob:; script-src 'self' 'unsafe-inline'; script-src-attr 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data: blob:;");
    return res.status(200).send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Jai Bhavani Cargo — Bilty #${escHtml(lrNum)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background: #070b14; color: #e2e8f0; margin: 0; padding: 20px 14px; }
    .wrap { max-width: 720px; margin: 0 auto; background: #0d1424; border: 1px solid #1e293b; border-radius: 18px; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,0.45); }
    .hdr { padding: 22px 24px; background: linear-gradient(135deg, #0f172a, #172554); border-bottom: 1px solid #1e293b; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
    .brand { font-size: 22px; font-weight: 800; color: #ffffff; letter-spacing: 0.3px; }
    .sub { font-size: 12px; color: #93c5fd; margin-top: 2px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.8px; }
    .badge { display: inline-block; padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; border: 1px solid; }
    .badge-ok { background: rgba(16,185,129,0.15); color: #34d399; border-color: rgba(16,185,129,0.4); }
    .badge-pend { background: rgba(245,158,11,0.15); color: #fbbf24; border-color: rgba(245,158,11,0.4); }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; padding: 22px 24px; }
    .cell { background: #090e1a; border: 1px solid #1e293b; border-radius: 12px; padding: 12px 14px; }
    .lbl { font-size: 11px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.6px; }
    .val { font-size: 15px; font-weight: 700; color: #f8fafc; margin-top: 4px; word-break: break-word; }
    .sec { padding: 0 24px 22px; }
    .sec-title { font-size: 13px; font-weight: 700; color: #cbd5e1; margin-bottom: 10px; text-transform: uppercase; letter-spacing: 0.6px; }
    .docs { display: flex; flex-wrap: wrap; gap: 10px; }
    .doc-btn { display: inline-flex; align-items: center; gap: 8px; padding: 10px 14px; border-radius: 10px; background: #1d4ed8; color: #fff; text-decoration: none; font-size: 13px; font-weight: 600; }
    .doc-btn:hover { background: #2563eb; }
    .print-btn { padding: 9px 14px; border-radius: 10px; background: #1e293b; color: #e2e8f0; border: 1px solid #334155; font-size: 13px; font-weight: 600; cursor: pointer; }
    .ftr { padding: 14px 24px; border-top: 1px solid #1e293b; display: flex; align-items: center; justify-content: space-between; font-size: 12px; color: #64748b; }
    .jbc-plate { display: inline-flex; align-items: center; gap: 7px; background: linear-gradient(180deg, #ffd400 0%, #ffc107 100%); border: 2px solid #111827; border-radius: 5px; padding: 4px 10px 4px 6px; margin-top: 4px; box-shadow: inset 0 1px 0 rgba(255,255,255,0.45), 0 1px 3px rgba(0,0,0,0.28); -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    .jbc-plate-left { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; padding-right: 4px; }
    .jbc-plate-holo { width: 10px; height: 10px; border-radius: 2px; background: radial-gradient(circle, #334155 18%, #cbd5e1 42%, #f1f5f9 100%); border: 0.5px solid #94a3b8; }
    .jbc-plate-ind { font-size: 7px; font-weight: 900; color: #1e3a8a; letter-spacing: 0.4px; line-height: 1; }
    .jbc-plate-num { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 16px; font-weight: 900; color: #0f172a; letter-spacing: 1px; line-height: 1; white-space: nowrap; }
    @media print { body { background: #fff; color: #000; } .wrap { border: 1px solid #ccc; box-shadow: none; background: #fff; } .cell { background: #f8fafc; border-color: #cbd5e1; } .val, .brand { color: #000; } .print-btn { display: none; } .jbc-plate { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; } }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="hdr">
      <div>
        <div class="brand">Jai Bhavani Cargo</div>
        <div class="sub">Official Lorry Receipt / Bilty &amp; POD</div>
      </div>
      <span class="badge ${isVerified ? 'badge-ok' : 'badge-pend'}">POD: ${escHtml(podStatus)}</span>
    </div>

    <div class="grid">
      <div class="cell"><div class="lbl">LR / Bilty Number</div><div class="val">#${escHtml(lrNum)}</div></div>
      <div class="cell"><div class="lbl">Trip Reference</div><div class="val">${escHtml(trip.trip_id || trip.id)}</div></div>
      <div class="cell"><div class="lbl">Dispatch Date</div><div class="val">${formatDate(trip.date)}</div></div>
      <div class="cell"><div class="lbl">Client</div><div class="val">${escHtml(clientName)}</div></div>
      <div class="cell"><div class="lbl">Route</div><div class="val">${escHtml(route)}</div></div>
      <div class="cell"><div class="lbl">Vehicle Number</div><div class="jbc-plate"><span class="jbc-plate-left"><span class="jbc-plate-holo"></span><span class="jbc-plate-ind">IND</span></span><span class="jbc-plate-num">${escHtml(truck)}</span></div></div>
      <div class="cell"><div class="lbl">Driver</div><div class="val">${escHtml(driver)}</div></div>
      <div class="cell"><div class="lbl">Trip Status</div><div class="val">${escHtml(trip.trip_status || 'Completed')}</div></div>
      ${trip.consignor_name ? `<div class="cell"><div class="lbl">Consignor</div><div class="val">${escHtml(trip.consignor_name)}</div></div>` : ''}
      ${trip.consignee_name ? `<div class="cell"><div class="lbl">Consignee</div><div class="val">${escHtml(trip.consignee_name)}</div></div>` : ''}
      ${(courierName || courierTracking) ? `<div class="cell"><div class="lbl">Physical POD Courier</div><div class="val">${escHtml([courierName, courierTracking].filter(Boolean).join(' · '))}</div></div>` : ''}
    </div>

    <div class="sec">
      <div class="sec-title">Verified Documents</div>
      ${docs.length > 0
        ? `<div class="docs">${docs.map((d) => `<a class="doc-btn" href="${escHtml(d.url)}" target="_blank" rel="noopener noreferrer">${escHtml(d.label)}</a>`).join('')}</div>`
        : `<p style="font-size:13px;color:#94a3b8;margin:0;">Digital document files have not been attached yet.</p>`
      }
    </div>

    <div class="ftr">
      <span>Jai Bhavani Cargo</span>
      <button id="jbc-print-btn" type="button" class="print-btn" onclick="window.print()">Print / Save PDF</button>
    </div>
  </div>
  <script>
    (function(){
      var btn = document.getElementById('jbc-print-btn');
      if (btn) btn.addEventListener('click', function(){ window.print(); });
      if (window.location.search.indexOf('print=1') !== -1) {
        setTimeout(function(){ window.print(); }, 250);
      }
    })();
  </script>
</body>
</html>`);
  } catch (err) {
    logger.error('GET /api/public/bilty/:tripId error:', err);
    return res.status(500).send('Unable to load Bilty details.');
  }
});

export default router;
