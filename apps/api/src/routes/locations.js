import express from 'express';
import {
  listLocations,
  searchLocations,
  createLocation,
  updateLocation,
  deleteLocation,
  getRouteHeatmap,
  autocompletePlaces,
  getDrivingDirections,
  syncLocationsFromRoutes,
  getVendorHistory,
} from '../services/locationsService.js';
import { requireVerifiedWorkforceAuth } from '../middleware/workforceAuth.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const data = await listLocations({
      category: req.query.category || '',
      parent_category: req.query.parent_category || '',
      client_id: req.query.client_id || '',
      q: req.query.q || '',
    });
    return res.json({ success: true, data });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ success: false, error: err.message });
  }
});

router.post('/sync-from-routes', async (req, res) => {
  try {
    const data = await syncLocationsFromRoutes();
    return res.json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/search', async (req, res) => {
  try {
    const q = String(req.query.q || '');
    const limit = Math.min(20, Math.max(1, parseInt(req.query.limit, 10) || 6));
    const parentCategory = String(req.query.parent_category || '');
    const data = await searchLocations(q, limit, parentCategory);
    return res.json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/heatmap', async (req, res) => {
  try {
    const days = Math.max(0, parseInt(req.query.days, 10) || 0);
    const truckId = String(req.query.truckId || '').trim();
    const data = await getRouteHeatmap({ days, truckId });
    return res.json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/autocomplete', async (req, res) => {
  try {
    const q = String(req.query.q || '');
    const limit = Math.min(10, Math.max(1, parseInt(req.query.limit, 10) || 6));
    const data = await autocompletePlaces(q, limit);
    return res.json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/directions', async (req, res) => {
  try {
    const data = await getDrivingDirections(req.body?.waypoints || []);
    return res.json({ success: true, data });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const created = await createLocation(req.body || {});
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const updated = await updateLocation(req.params.id, req.body || {});
    return res.json({ success: true, data: updated });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

router.get('/:id/vendor-history', async (req, res) => {
  try {
    const data = await getVendorHistory(req.params.id);
    return res.json({ success: true, data });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ success: false, error: err.message });
  }
});

router.delete('/:id', requireVerifiedWorkforceAuth, async (req, res) => {
  try {
    const out = await deleteLocation(req.params.id);
    return res.json({ success: true, ...out });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

export default router;
