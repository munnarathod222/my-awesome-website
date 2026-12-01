import express from 'express';
import logger from '../utils/logger.js';
import getWorkforceDb from '../services/supabaseWorkforceClient.js';
import {
  requireVerifiedWorkforceAuth,
  requireWorkforceRoles,
} from '../middleware/workforceAuth.js';
import {
  ASSET_CATEGORIES,
  listAssets,
  createAsset,
  assignAsset,
  returnAsset,
  updateAsset,
  getAssetHistory,
  getEmployeeAssets,
} from '../services/assetService.js';

const router = express.Router();
const ASSET_ROLES = ['superuser', 'super_admin', 'admin', 'manager', 'supervisor'];

function handleErr(res, err) {
  const status = err.status || 500;
  if (status >= 500) logger.error(`[AssetsAPI] ${err.code || 'ERROR'}: ${err.message}`);
  return res.status(status).json({
    success: false,
    code: err.code || 'ASSET_ERROR',
    error: err.message,
  });
}

router.use(requireVerifiedWorkforceAuth);

router.get('/health', async (req, res) => {
  try {
    const db = getWorkforceDb();
    if (!db.isConfigured()) {
      return res.json({ success: true, configured: false, schemaReady: false });
    }
    try {
      const rows = await db.select('company_assets', { select: 'id', limit: '5' });
      return res.json({ success: true, configured: true, schemaReady: true, sampleCount: (rows || []).length });
    } catch (e) {
      return res.json({ success: true, configured: true, schemaReady: false, message: e.message });
    }
  } catch (err) {
    return handleErr(res, err);
  }
});

router.get('/categories', (req, res) => {
  res.json({ success: true, categories: ASSET_CATEGORIES });
});

router.get('/history', requireWorkforceRoles(...ASSET_ROLES), async (req, res) => {
  try {
    const history = await getAssetHistory(req.query.assetId || null);
    res.json({ success: true, history });
  } catch (err) {
    handleErr(res, err);
  }
});

router.get('/employee/:employeeId', async (req, res) => {
  try {
    const assets = await getEmployeeAssets(req.params.employeeId);
    res.json({ success: true, assets });
  } catch (err) {
    handleErr(res, err);
  }
});

router.get('/', requireWorkforceRoles(...ASSET_ROLES), async (req, res) => {
  try {
    const result = await listAssets({
      category: req.query.category,
      status: req.query.status,
      employeeId: req.query.employeeId,
      search: req.query.search,
    });
    res.json({ success: true, ...result });
  } catch (err) {
    handleErr(res, err);
  }
});

router.post('/', requireWorkforceRoles(...ASSET_ROLES), async (req, res) => {
  try {
    const actor = { id: req.workforceAuth.userId, name: req.workforceAuth.name, email: req.workforceAuth.email, role: req.workforceAuth.role };
    const asset = await createAsset(req.body || {}, actor);
    res.status(201).json({ success: true, asset });
  } catch (err) {
    handleErr(res, err);
  }
});

router.patch('/:id', requireWorkforceRoles(...ASSET_ROLES), async (req, res) => {
  try {
    const asset = await updateAsset(req.params.id, req.body || {});
    res.json({ success: true, asset });
  } catch (err) {
    handleErr(res, err);
  }
});

router.post('/:id/assign', requireWorkforceRoles(...ASSET_ROLES), async (req, res) => {
  try {
    const actor = { id: req.workforceAuth.userId, name: req.workforceAuth.name, email: req.workforceAuth.email, role: req.workforceAuth.role };
    const asset = await assignAsset(req.params.id, req.body || {}, actor);
    res.json({ success: true, asset });
  } catch (err) {
    handleErr(res, err);
  }
});

router.post('/:id/return', requireWorkforceRoles(...ASSET_ROLES), async (req, res) => {
  try {
    const actor = { id: req.workforceAuth.userId, name: req.workforceAuth.name, email: req.workforceAuth.email, role: req.workforceAuth.role };
    const asset = await returnAsset(req.params.id, req.body || {}, actor);
    res.json({ success: true, asset });
  } catch (err) {
    handleErr(res, err);
  }
});

export default router;
