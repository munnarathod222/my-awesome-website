import express from 'express';
import multer from 'multer';
import { requireVerifiedWorkforceAuth } from '../middleware/workforceAuth.js';
import {
  listVaultDocuments,
  createVaultDocument,
  updateVaultDocument,
  getSignedUrlForDocument,
  verifyFileAccessToken,
  readPrivateFileStreamInfo,
  createShareLink,
  resolveShareLink,
  listVaultAccessLogs,
} from '../services/vaultService.js';

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

// ── Public Signed File Stream (HMAC + expiry verified) ────────────────────────
router.get('/files/:id', async (req, res) => {
  try {
    const { exp, sig, side = 'front', share = '' } = req.query;
    const valid = verifyFileAccessToken(req.params.id, { exp, sig, side, share });
    if (!valid) {
      return res.status(403).json({ success: false, error: 'Signed URL expired or invalid' });
    }
    const info = await readPrivateFileStreamInfo(req.params.id, String(side));
    if (!info) {
      return res.status(404).json({ success: false, error: 'Private vault file not found' });
    }
    res.setHeader('Content-Type', info.mimeType || 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${info.fileName.replace(/"/g, '')}"`);
    res.setHeader('Cache-Control', 'private, no-store, max-age=0');
    return res.sendFile(info.localPath);
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ── Public Trackable Share Dossier Endpoint ───────────────────────────────────
router.get('/shares/:token', async (req, res) => {
  try {
    const data = await resolveShareLink(req.params.token, req);
    return res.json({ success: true, ...data });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ success: false, error: err.message });
  }
});

// ── Protected Workforce Endpoints ─────────────────────────────────────────────
router.use(requireVerifiedWorkforceAuth);

router.get('/documents', async (req, res) => {
  try {
    const docs = await listVaultDocuments({
      category: req.query.category || 'ALL',
      financial_year: req.query.financial_year || 'ALL',
      return_type: req.query.return_type || 'ALL',
    });
    return res.json({ success: true, data: docs });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post(
  '/documents',
  upload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'back_file', maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const doc = await createVaultDocument(req.body || {}, req.files || {}, req.workforceUser || {}, req);
      return res.status(201).json({ success: true, data: doc });
    } catch (err) {
      return res.status(err.statusCode || 400).json({ success: false, error: err.message });
    }
  }
);

router.patch('/documents/:id', async (req, res) => {
  try {
    const doc = await updateVaultDocument(req.params.id, req.body || {}, req.workforceUser || {}, req);
    return res.json({ success: true, data: doc });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

router.get('/documents/:id/signed-url', async (req, res) => {
  try {
    const side = req.query.side === 'back' ? 'back' : 'front';
    const ttl = Math.max(60, Math.min(3600, Number(req.query.ttl) || 600));
    const data = await getSignedUrlForDocument(req.params.id, {
      side,
      ttlSeconds: ttl,
      actor: req.workforceUser || {},
      req,
    });
    return res.json({ success: true, ...data });
  } catch (err) {
    return res.status(err.statusCode || 404).json({ success: false, error: err.message });
  }
});

router.post('/shares', async (req, res) => {
  try {
    const share = await createShareLink(req.body || {}, req.workforceUser || {}, req);
    return res.status(201).json({
      success: true,
      data: share,
      shareUrl: `https://www.jaibhavanicargo.com/vault/share/${share.token}`,
    });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

router.get('/access-logs', async (req, res) => {
  try {
    const logs = await listVaultAccessLogs(Number(req.query.limit) || 50);
    return res.json({ success: true, data: logs });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
