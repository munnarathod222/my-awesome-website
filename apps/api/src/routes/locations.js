import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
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
import {
  listNoEntryZones,
  createNoEntryZone,
  updateNoEntryZone,
  deleteNoEntryZone,
} from '../services/noEntryZonesService.js';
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

function getTripPinsFile() {
  const pbDir = global.dbFilePath ? path.dirname(global.dbFilePath) : path.resolve(process.cwd(), 'apps/pocketbase/pb_data');
  const baseDir = fs.existsSync(pbDir) ? pbDir : path.resolve(process.cwd(), 'data');
  try { fs.mkdirSync(baseDir, { recursive: true }); } catch {}
  return path.join(baseDir, 'trip_location_pins.json');
}

function readTripPinsMap() {
  try {
    const fp = getTripPinsFile();
    if (!fs.existsSync(fp)) return {};
    return JSON.parse(fs.readFileSync(fp, 'utf8') || '{}') || {};
  } catch { return {}; }
}

function writeTripPinsMap(map) {
  const fp = getTripPinsFile();
  fs.writeFileSync(fp, JSON.stringify(map, null, 2), 'utf8');
}

router.get('/trip-pins/:tripRef', async (req, res) => {
  try {
    const ref = String(req.params.tripRef || '').trim();
    if (!ref) return res.json({ success: true, data: null });
    const map = readTripPinsMap();
    const row = map[ref] || Object.values(map).find(r => r && (r.trip_key === ref || r.trip_id === ref || r.lr_number === ref));
    if (!row) return res.json({ success: true, data: null });
    let originPin = row.originPin || null;
    let destinationPin = row.destinationPin || null;
    try {
      const locs = await listLocations({});
      if (row.origin_location_id) {
        const foundO = locs.find(l => l.id === row.origin_location_id);
        if (foundO) originPin = foundO;
      }
      if (row.destination_location_id) {
        const foundD = locs.find(l => l.id === row.destination_location_id);
        if (foundD) destinationPin = foundD;
      }
    } catch {}
    return res.json({
      success: true,
      data: {
        trip_key: row.trip_key,
        trip_id: row.trip_id || '',
        lr_number: row.lr_number || '',
        origin_location_id: row.origin_location_id || '',
        destination_location_id: row.destination_location_id || '',
        originPin,
        destinationPin,
        updated_at: row.updated_at,
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/trip-pins/:tripRef', async (req, res) => {
  try {
    const ref = String(req.params.tripRef || '').trim();
    if (!ref) return res.status(400).json({ success: false, error: 'Missing tripRef' });
    const body = req.body || {};
    const map = readTripPinsMap();
    const prev = map[ref] || {};
    map[ref] = {
      trip_key: ref,
      trip_id: String(body.trip_id || prev.trip_id || ''),
      lr_number: String(body.lr_number || prev.lr_number || ''),
      origin_location_id: String(body.origin_location_id || ''),
      destination_location_id: String(body.destination_location_id || ''),
      originPin: body.originPin || null,
      destinationPin: body.destinationPin || null,
      updated_at: new Date().toISOString(),
    };
    writeTripPinsMap(map);
    return res.json({ success: true, trip_key: ref });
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

router.get('/no-entry-zones', async (req, res) => {
  try {
    const data = await listNoEntryZones({ vehicleType: req.query.vehicleType || '' });
    return res.json({ success: true, data });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ success: false, error: err.message });
  }
});

router.post('/no-entry-zones', async (req, res) => {
  try {
    const created = await createNoEntryZone(req.body || {});
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

router.patch('/no-entry-zones/:id', async (req, res) => {
  try {
    const updated = await updateNoEntryZone(req.params.id, req.body || {});
    return res.json({ success: true, data: updated });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

router.delete('/no-entry-zones/:id', async (req, res) => {
  try {
    const out = await deleteNoEntryZone(req.params.id);
    return res.json({ success: true, ...out });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

router.post('/directions', async (req, res) => {
  try {
    const data = await getDrivingDirections(req.body?.waypoints || [], {
      vehicleType: req.body?.vehicleType || '32ft SXL',
    });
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
