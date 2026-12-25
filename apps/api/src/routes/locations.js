import express from 'express';
import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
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

function openTripPinsDb() {
  const candidates = [
    global.dbFilePath,
    path.resolve(process.cwd(), 'apps/pocketbase/pb_data/data.db'),
    path.resolve(process.cwd(), 'pocketbase/pb_data/data.db'),
  ].filter(Boolean);
  const dbPath = candidates.find(p => fs.existsSync(p)) || candidates[0];
  const db = new DatabaseSync(dbPath);
  db.exec(`CREATE TABLE IF NOT EXISTS trip_location_pins (
    trip_key TEXT PRIMARY KEY,
    trip_id TEXT,
    lr_number TEXT,
    origin_location_id TEXT,
    destination_location_id TEXT,
    origin_pin_json TEXT,
    destination_pin_json TEXT,
    updated_at TEXT
  )`);
  return db;
}

router.get('/trip-pins/:tripRef', async (req, res) => {
  let db = null;
  try {
    const ref = String(req.params.tripRef || '').trim();
    if (!ref) return res.json({ success: true, data: null });
    db = openTripPinsDb();
    const row = db.prepare('SELECT * FROM trip_location_pins WHERE trip_key = ? OR trip_id = ? OR lr_number = ? ORDER BY updated_at DESC LIMIT 1').get(ref, ref, ref);
    if (!row) return res.json({ success: true, data: null });
    let originPin = null, destinationPin = null;
    try { if (row.origin_pin_json) originPin = JSON.parse(row.origin_pin_json); } catch {}
    try { if (row.destination_pin_json) destinationPin = JSON.parse(row.destination_pin_json); } catch {}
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
  } finally {
    try { db?.close(); } catch {}
  }
});

router.post('/trip-pins/:tripRef', async (req, res) => {
  let db = null;
  try {
    const ref = String(req.params.tripRef || '').trim();
    if (!ref) return res.status(400).json({ success: false, error: 'Missing tripRef' });
    const body = req.body || {};
    db = openTripPinsDb();
    const now = new Date().toISOString();
    db.prepare(`INSERT INTO trip_location_pins (trip_key, trip_id, lr_number, origin_location_id, destination_location_id, origin_pin_json, destination_pin_json, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(trip_key) DO UPDATE SET
        trip_id = COALESCE(NULLIF(excluded.trip_id, ''), trip_location_pins.trip_id),
        lr_number = COALESCE(NULLIF(excluded.lr_number, ''), trip_location_pins.lr_number),
        origin_location_id = excluded.origin_location_id,
        destination_location_id = excluded.destination_location_id,
        origin_pin_json = excluded.origin_pin_json,
        destination_pin_json = excluded.destination_pin_json,
        updated_at = excluded.updated_at`).run(
      ref,
      String(body.trip_id || ''),
      String(body.lr_number || ''),
      String(body.origin_location_id || ''),
      String(body.destination_location_id || ''),
      body.originPin ? JSON.stringify(body.originPin) : '',
      body.destinationPin ? JSON.stringify(body.destinationPin) : '',
      now
    );
    return res.json({ success: true, trip_key: ref });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  } finally {
    try { db?.close(); } catch {}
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
