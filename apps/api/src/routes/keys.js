import express from 'express';
import {
  getKeyTrackerDashboard,
  configureKeySet,
  handoverKey,
  returnKey,
  getKeyHistory,
} from '../services/keyTrackerService.js';
import logger from '../utils/logger.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const data = await getKeyTrackerDashboard();
    return res.json({ success: true, ...data });
  } catch (err) {
    logger.error('[KeysAPI] Dashboard error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/configure', async (req, res) => {
  try {
    const saved = await configureKeySet(req.body || {});
    return res.status(201).json({ success: true, keys: saved });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

router.post('/:id/handover', async (req, res) => {
  try {
    const out = await handoverKey(req.params.id, req.body || {});
    return res.json({ success: true, ...out });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

router.post('/:id/return', async (req, res) => {
  try {
    const out = await returnKey(req.params.id, req.body || {});
    return res.json({ success: true, ...out });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

router.get('/:id/history', async (req, res) => {
  try {
    const logs = await getKeyHistory(req.params.id);
    return res.json({ success: true, logs });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
