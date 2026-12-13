import express from 'express';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';

const router = express.Router();

function stripMarkers(desc = '') {
  return String(desc || '')
    .replace(/\[ARCHIVED\]\s*/gi, '')
    .replace(/\[PAIR:[^\]]+\]\s*/gi, '')
    .replace(/\[UNPAIRED\]\s*/gi, '')
    .trim();
}

function parseMetaDesc(desc = '') {
  const raw = String(desc || '').trim();
  if (raw.startsWith('{') && raw.endsWith('}')) {
    try {
      return { isJson: true, meta: JSON.parse(raw) };
    } catch (_) {}
  }
  return { isJson: false, text: raw };
}

// GET /api/routes/usage-counts — returns { counts: { [routeId]: number } }
router.get('/usage-counts', async (_req, res) => {
  try {
    const trips = await pb.collection('trip_logs').getFullList({
      fields: 'id,route_id',
      $autoCancel: false,
    }).catch(() => []);

    const counts = {};
    for (const t of trips) {
      if (t.route_id) {
        counts[t.route_id] = (counts[t.route_id] || 0) + 1;
      }
    }
    return res.json({ success: true, counts });
  } catch (err) {
    logger.error('GET /routes/usage-counts error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/routes/:id/archive
router.post('/:id/archive', async (req, res) => {
  try {
    const { id } = req.params;
    const rec = await pb.collection('routes').getOne(id, { $autoCancel: false });
    const parsed = parseMetaDesc(rec.description);
    let nextDesc;
    if (parsed.isJson) {
      nextDesc = JSON.stringify({ ...parsed.meta, is_archived: true });
    } else {
      const clean = stripMarkers(parsed.text);
      nextDesc = clean ? `[ARCHIVED] ${clean}` : '[ARCHIVED]';
    }
    const updated = await pb.collection('routes').update(id, { description: nextDesc }, { $autoCancel: false });
    return res.json({ success: true, data: updated });
  } catch (err) {
    logger.error('POST /routes/:id/archive error:', err);
    return res.status(err.status || 500).json({ success: false, error: err.message });
  }
});

// POST /api/routes/:id/unarchive
router.post('/:id/unarchive', async (req, res) => {
  try {
    const { id } = req.params;
    const rec = await pb.collection('routes').getOne(id, { $autoCancel: false });
    const parsed = parseMetaDesc(rec.description);
    let nextDesc;
    if (parsed.isJson) {
      const meta = { ...parsed.meta };
      delete meta.is_archived;
      nextDesc = JSON.stringify(meta);
    } else {
      nextDesc = stripMarkers(parsed.text);
    }
    const updated = await pb.collection('routes').update(id, { description: nextDesc }, { $autoCancel: false });
    return res.json({ success: true, data: updated });
  } catch (err) {
    logger.error('POST /routes/:id/unarchive error:', err);
    return res.status(err.status || 500).json({ success: false, error: err.message });
  }
});

// POST /api/routes/:id/pair — explicitly pair this route (Up) with partnerId (Down)
router.post('/:id/pair', async (req, res) => {
  try {
    const { id } = req.params;
    const { partnerId } = req.body || {};
    if (!partnerId || partnerId === id) {
      return res.status(400).json({ success: false, error: 'Valid partnerId is required' });
    }
    const [upRec, downRec] = await Promise.all([
      pb.collection('routes').getOne(id, { $autoCancel: false }),
      pb.collection('routes').getOne(partnerId, { $autoCancel: false }),
    ]);

    const upClean = stripMarkers(upRec.description);
    const downClean = stripMarkers(downRec.description);
    const upArch = /\[ARCHIVED\]/i.test(upRec.description || '') ? '[ARCHIVED] ' : '';
    const downArch = /\[ARCHIVED\]/i.test(downRec.description || '') ? '[ARCHIVED] ' : '';

    await Promise.all([
      pb.collection('routes').update(id, {
        description: `${upArch}[PAIR:${downRec.id}] ${upClean}`.trim(),
        down_route_code: downRec.route_code || '',
      }, { $autoCancel: false }),
      pb.collection('routes').update(partnerId, {
        description: `${downArch}[PAIR:${upRec.id}] ${downClean}`.trim(),
      }, { $autoCancel: false }),
    ]);

    return res.json({ success: true, upId: id, downId: partnerId });
  } catch (err) {
    logger.error('POST /routes/:id/pair error:', err);
    return res.status(err.status || 500).json({ success: false, error: err.message });
  }
});

// POST /api/routes/:id/unpair — detach Up/Down pairing cleanly without deleting routes
router.post('/:id/unpair', async (req, res) => {
  try {
    const { id } = req.params;
    const { partnerId } = req.body || {};
    const ids = [id, partnerId].filter(Boolean);

    for (const rid of ids) {
      const rec = await pb.collection('routes').getOne(rid, { $autoCancel: false }).catch(() => null);
      if (!rec) continue;
      const isArch = /\[ARCHIVED\]/i.test(rec.description || '');
      let clean = stripMarkers(rec.description)
        .replace(/Combined Round-Trip Corridor\s*\(Down Leg\)/gi, '')
        .replace(/Combined Round-Trip Corridor/gi, '')
        .replace(/Down Leg of Round-Trip/gi, '')
        .replace(/\((Up|Down) Leg\)/gi, '')
        .trim();
      const nextDesc = `${isArch ? '[ARCHIVED] ' : ''}[UNPAIRED] ${clean}`.trim();
      await pb.collection('routes').update(rid, {
        description: nextDesc,
        down_route_code: '',
        is_round_trip_rate: false,
      }, { $autoCancel: false }).catch(() => {});
    }

    return res.json({ success: true, unpairedIds: ids });
  } catch (err) {
    logger.error('POST /routes/:id/unpair error:', err);
    return res.status(err.status || 500).json({ success: false, error: err.message });
  }
});

// DELETE /api/routes/:id/safe — snapshot route details onto linked trip_logs, detach route_id, then delete route
router.delete('/:id/safe', async (req, res) => {
  try {
    const { id } = req.params;
    const routeRec = await pb.collection('routes').getOne(id, { $autoCancel: false });

    const linkedTrips = await pb.collection('trip_logs').getFullList({
      filter: pb.filter('route_id = {:rid}', { rid: id }),
      $autoCancel: false,
    }).catch(() => []);

    const fallbackRouteLabel =
      routeRec.route_name ||
      routeRec.route_code ||
      [routeRec.start_location, routeRec.end_location].filter(Boolean).join(' -> ') ||
      'Route';

    let preservedTrips = 0;
    for (const trip of linkedTrips) {
      const patch = { route_id: '' };
      if (!trip.route) patch.route = fallbackRouteLabel;
      if (!trip.origin && routeRec.start_location) patch.origin = routeRec.start_location;
      if (!trip.destination && routeRec.end_location) patch.destination = routeRec.end_location;
      if ((!trip.kms || Number(trip.kms) === 0) && routeRec.distance_km) {
        patch.kms = Number(routeRec.distance_km) || 0;
      }
      if (
        (!trip.route_waypoints || (Array.isArray(trip.route_waypoints) && trip.route_waypoints.length === 0)) &&
        routeRec.stops
      ) {
        patch.route_waypoints = routeRec.stops;
      }
      await pb.collection('trip_logs').update(trip.id, patch, { $autoCancel: false });
      preservedTrips++;
    }

    await pb.collection('routes').delete(id, { $autoCancel: false });
    return res.json({ success: true, deletedId: id, preservedTrips });
  } catch (err) {
    logger.error('DELETE /routes/:id/safe error:', err);
    return res.status(err.status || 500).json({ success: false, error: err.message });
  }
});

export default router;
