import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import pb from '../utils/pocketbaseClient.js';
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

function normLocLabel(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function matchLocationPin(locs, label) {
  const q = normLocLabel(label);
  if (!q || !Array.isArray(locs)) return null;
  return locs.find(l => normLocLabel(l.name) === q)
    || locs.find(l => normLocLabel(`${l.name} ${l.city || ''}`) === q)
    || locs.find(l => q.length >= 4 && normLocLabel(l.name).includes(q))
    || locs.find(l => normLocLabel(l.name).length >= 4 && q.includes(normLocLabel(l.name)))
    || null;
}

async function findTripInPb(ref) {
  const safe = String(ref || '').trim().replace(/"/g, '\\"');
  if (!safe) return null;
  const filter = `id="${safe}" || trip_id="${safe}" || lr_number="${safe}"`;
  try {
    return await pb.collection('trip_logs').getFirstListItem(filter, { $autoCancel: false });
  } catch {
    try {
      const r = await fetch(`http://127.0.0.1:8090/api/collections/trip_logs/records?perPage=1&filter=${encodeURIComponent(filter)}`);
      const j = await r.json();
      return Array.isArray(j?.items) && j.items[0] ? j.items[0] : null;
    } catch {
      return null;
    }
  }
}

router.get('/trip-pins/:tripRef', async (req, res) => {
  try {
    const ref = String(req.params.tripRef || '').trim();
    if (!ref) return res.json({ success: true, data: null });
    const map = readTripPinsMap();
    const row = map[ref] || Object.values(map).find(r => r && (r.trip_key === ref || r.trip_id === ref || r.lr_number === ref)) || null;
    const trip = await findTripInPb(ref);
    if (!row && !trip) return res.json({ success: true, data: null });

    const locs = await listLocations({});
    let originId = row?.origin_location_id || trip?.origin_location_id || '';
    let destId = row?.destination_location_id || trip?.destination_location_id || '';
    let originPin = (originId ? locs.find(l => l.id === originId) : null) || row?.originPin || null;
    let destinationPin = (destId ? locs.find(l => l.id === destId) : null) || row?.destinationPin || null;

    if (trip) {
      const parts = String(trip.route || '').split(/->|➔|→/).map(x => x.trim()).filter(Boolean);
      if (!originPin) {
        originPin = matchLocationPin(locs, trip.origin_location_name || trip.origin || trip.start_location || parts[0] || '');
        if (originPin) originId = originPin.id;
      }
      if (!destinationPin) {
        destinationPin = matchLocationPin(locs, trip.destination_location_name || trip.destination || trip.end_location || parts[1] || '');
        if (destinationPin) destId = destinationPin.id;
      }
      if ((originPin && !trip.origin_location_id) || (destinationPin && !trip.destination_location_id)) {
        const patch = {};
        if (originPin && !trip.origin_location_id) {
          patch.origin_location_id = originPin.id;
          patch.origin_location_name = originPin.name;
          if (originPin.lat != null) patch.origin_lat = Number(originPin.lat);
          if (originPin.lng != null) patch.origin_lng = Number(originPin.lng);
          if (originPin.lat != null && originPin.lng != null) patch.start_location_map_link = `https://maps.google.com/?q=${originPin.lat},${originPin.lng}`;
        }
        if (destinationPin && !trip.destination_location_id) {
          patch.destination_location_id = destinationPin.id;
          patch.destination_location_name = destinationPin.name;
          if (destinationPin.lat != null) patch.destination_lat = Number(destinationPin.lat);
          if (destinationPin.lng != null) patch.destination_lng = Number(destinationPin.lng);
          if (destinationPin.lat != null && destinationPin.lng != null) patch.end_location_map_link = `https://www.google.com/maps/dir/?api=1&destination=${destinationPin.lat},${destinationPin.lng}`;
        }
        if (Object.keys(patch).length > 0) {
          pb.collection('trip_logs').update(trip.id, patch, { $autoCancel: false }).catch(() => {});
        }
      }
    }

    if (!originId && !destId && !originPin && !destinationPin) {
      return res.json({ success: true, data: null });
    }
    return res.json({
      success: true,
      data: {
        trip_key: trip?.id || row?.trip_key || ref,
        trip_id: trip?.trip_id || row?.trip_id || '',
        lr_number: trip?.lr_number || row?.lr_number || '',
        origin_location_id: originPin?.id || originId || '',
        destination_location_id: destinationPin?.id || destId || '',
        originPin,
        destinationPin,
        updated_at: row?.updated_at || trip?.updated || new Date().toISOString(),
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
    const originId = String(body.origin_location_id || '');
    const destId = String(body.destination_location_id || '');
    map[ref] = {
      trip_key: ref,
      trip_id: String(body.trip_id || prev.trip_id || ''),
      lr_number: String(body.lr_number || prev.lr_number || ''),
      origin_location_id: originId,
      destination_location_id: destId,
      originPin: body.originPin || null,
      destinationPin: body.destinationPin || null,
      updated_at: new Date().toISOString(),
    };
    writeTripPinsMap(map);

    const trip = await findTripInPb(ref);
    if (trip) {
      const oPin = body.originPin || null;
      const dPin = body.destinationPin || null;
      const oLat = oPin?.lat ?? oPin?.latitude ?? null;
      const oLng = oPin?.lng ?? oPin?.longitude ?? null;
      const dLat = dPin?.lat ?? dPin?.latitude ?? null;
      const dLng = dPin?.lng ?? dPin?.longitude ?? null;
      const patch = {
        origin_location_id: originId,
        destination_location_id: destId,
        origin_location_name: oPin?.name || '',
        destination_location_name: dPin?.name || '',
        origin_lat: oLat != null ? Number(oLat) : null,
        origin_lng: oLng != null ? Number(oLng) : null,
        destination_lat: dLat != null ? Number(dLat) : null,
        destination_lng: dLng != null ? Number(dLng) : null,
        start_location_map_link: oLat != null && oLng != null ? `https://maps.google.com/?q=${oLat},${oLng}` : '',
        end_location_map_link: dLat != null && dLng != null ? `https://www.google.com/maps/dir/?api=1&destination=${dLat},${dLng}` : '',
      };
      await pb.collection('trip_logs').update(trip.id, patch, { $autoCancel: false }).catch(() => {});
    }
    return res.json({ success: true, trip_key: ref });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/backfill-trip-pins', async (req, res) => {
  try {
    let trips = [];
    try {
      trips = await pb.collection('trip_logs').getFullList({ $autoCancel: false });
    } catch {
      try {
        const r = await fetch('http://127.0.0.1:8090/api/collections/trip_logs/records?perPage=500');
        const j = await r.json();
        if (Array.isArray(j?.items)) trips = j.items;
      } catch {}
    }
    const locs = await listLocations({});
    const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const findLoc = (label) => {
      const q = norm(label);
      if (!q) return null;
      return locs.find(l => norm(l.name) === q)
        || locs.find(l => norm(`${l.name} ${l.city || ''}`) === q)
        || locs.find(l => q.length >= 4 && norm(l.name).includes(q))
        || locs.find(l => norm(l.name).length >= 4 && q.includes(norm(l.name)))
        || null;
    };
    const map = readTripPinsMap();
    let updated = 0;
    for (const t of trips) {
      const parts = String(t.route || '').split(/->|➔|→/).map(x => x.trim()).filter(Boolean);
      const oText = t.origin_location_name || t.origin || t.start_location || parts[0] || '';
      const dText = t.destination_location_name || t.destination || t.end_location || parts[1] || '';
      const existing = map[t.id] || Object.values(map).find(r => r && (r.trip_key === t.id || (t.trip_id && r.trip_id === t.trip_id) || (t.lr_number && r.lr_number === t.lr_number)));
      if (existing && existing.origin_location_id && existing.destination_location_id) continue;
      const oPin = (existing?.origin_location_id ? locs.find(l => l.id === existing.origin_location_id) : null) || findLoc(oText);
      const dPin = (existing?.destination_location_id ? locs.find(l => l.id === existing.destination_location_id) : null) || findLoc(dText);
      if (!oPin && !dPin) continue;
      map[t.id] = {
        trip_key: t.id,
        trip_id: String(t.trip_id || existing?.trip_id || ''),
        lr_number: String(t.lr_number || existing?.lr_number || ''),
        origin_location_id: oPin ? oPin.id : (existing?.origin_location_id || ''),
        destination_location_id: dPin ? dPin.id : (existing?.destination_location_id || ''),
        originPin: oPin || existing?.originPin || null,
        destinationPin: dPin || existing?.destinationPin || null,
        updated_at: new Date().toISOString(),
      };
      updated++;
    }
    writeTripPinsMap(map);
    return res.json({ success: true, totalTrips: trips.length, totalLocations: locs.length, updated });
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

router.get('/:id/contacts', async (req, res) => {
  try {
    const safeId = String(req.params.id || '').replace(/"/g, '\\"');
    const items = await pb.collection('contacts').getFullList({
      filter: `location_id = "${safeId}"`,
      sort: '-is_primary_for_location,company_name',
      $autoCancel: false,
    }).catch(() => []);
    return res.json({ success: true, data: items });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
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
