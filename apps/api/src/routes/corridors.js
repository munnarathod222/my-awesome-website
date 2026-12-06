import express from 'express';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';

const router = express.Router();
const DUMMY_CORRIDOR_IDS = new Set([
  'corr_hyd_blr',
  'corr_hyd_maa',
  'corr_hyd_bom',
  'corr_blr_maa',
  'corr_hyd_vga',
  'corr_blr_hyd',
  'corr_hyd_pun',
  'corr_maa_hyd',
]);

function mapRouteToCorridor(r) {
  let meta = {};
  try {
    if (r.description && String(r.description).trim().startsWith('{')) {
      meta = JSON.parse(r.description);
    }
  } catch (_) {}
  return {
    id: r.id,
    corridorCode: r.route_code || meta.corridorCode || 'CORR',
    corridorName: r.route_name || meta.corridorName || `${r.start_location || ''} - ${r.end_location || ''}`,
    originCity: r.start_location || meta.originCity || '',
    destinationCity: r.end_location || meta.destinationCity || '',
    typicalDistanceKm: Number(r.distance_km || meta.typicalDistanceKm || 0),
    typicalDurationHours: Number(meta.typicalDurationHours || 8),
    typicalToll: Number(r.fastag_charge || meta.typicalToll || 0),
    typicalFuelLitres: Number(meta.typicalFuelLitres || 30),
    typicalFuelRate: Number(meta.typicalFuelRate || 92.5),
    driverBata: Number(meta.driverBata || 1000),
    maintenanceReserve: Number(meta.maintenanceReserve || 600),
    recommendedQuote: Number(r.amount_per_trip || meta.recommendedQuote || 0),
    customerDemand: meta.customerDemand || 'Medium',
    returnLoadAvailability: meta.returnLoadAvailability || 'Good',
    returnLoadProbability: Number(meta.returnLoadProbability || 75),
    delayHistory: meta.delayHistory || 'Standard highway transit.',
    notes: meta.notes || (typeof r.description === 'string' && !r.description.trim().startsWith('{') ? r.description : ''),
    originPoint: meta.originPoint || null,
    destinationPoint: meta.destinationPoint || null,
    viaPoints: Array.isArray(meta.viaPoints) ? meta.viaPoints : [],
    overviewPolyline: meta.overviewPolyline || ''
  };
}

router.get('/', async (req, res) => {
  try {
    const [records, trips] = await Promise.all([
      pb.collection('routes').getFullList({ sort: '-created', $autoCancel: false }).catch(() => []),
      pb.collection('trip_logs').getFullList({ sort: '-date', $autoCancel: false }).catch(() => []),
    ]);

    const data = records
      .filter((r) => !DUMMY_CORRIDOR_IDS.has(String(r.id)))
      .map((r) => {
      const c = mapRouteToCorridor(r);
      const matchingTrips = (trips || []).filter((t) =>
        t.route_id === r.id
        || (c.originCity && c.destinationCity && String(t.route || '').toLowerCase().includes(c.originCity.toLowerCase()) && String(t.route || '').toLowerCase().includes(c.destinationCity.toLowerCase()))
      );
      const tripCount = matchingTrips.length;
      const avgRev = tripCount > 0
        ? Math.round(matchingTrips.reduce((s, t) => s + Number(t.revenue || 0), 0) / tripCount)
        : Number(c.recommendedQuote || 0);
      const fuelCost = Math.round(Number(c.typicalFuelLitres || 0) * Number(c.typicalFuelRate || 92.5));
      const typicalCost = Math.round(fuelCost + Number(c.typicalToll || 0) + Number(c.driverBata || 0) + Number(c.maintenanceReserve || 0));
      const marginPct = avgRev > 0 && typicalCost > 0
        ? Math.round(((avgRev - typicalCost) / avgRev) * 1000) / 10
        : 0;
      return {
        ...c,
        typicalFuelCost: fuelCost,
        typicalCost,
        historicalTripCount: tripCount,
        historicalAvgRevenue: avgRev,
        historicalMarginPct: marginPct,
      };
    });
    return res.json({ success: true, data });
  } catch (err) {
    logger.error('GET /corridors error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const b = req.body || {};
    const meta = {
      corridorCode: b.corridorCode || '',
      corridorName: b.corridorName || `${b.originCity || ''} - ${b.destinationCity || ''}`,
      originCity: b.originCity || '',
      destinationCity: b.destinationCity || '',
      typicalDistanceKm: Number(b.typicalDistanceKm) || 0,
      typicalDurationHours: Number(b.typicalDurationHours) || 8,
      typicalToll: Number(b.typicalToll) || 0,
      typicalFuelLitres: Number(b.typicalFuelLitres) || 30,
      typicalFuelRate: Number(b.typicalFuelRate) || 92.5,
      driverBata: Number(b.driverBata) || 1000,
      maintenanceReserve: Number(b.maintenanceReserve) || 600,
      recommendedQuote: Number(b.recommendedQuote) || 0,
      customerDemand: b.customerDemand || 'Medium',
      returnLoadAvailability: b.returnLoadAvailability || 'Good',
      returnLoadProbability: Number(b.returnLoadProbability) || 75,
      delayHistory: b.delayHistory || 'Standard highway transit.',
      notes: b.notes || '',
      originPoint: b.originPoint || null,
      destinationPoint: b.destinationPoint || null,
      viaPoints: Array.isArray(b.viaPoints) ? b.viaPoints : [],
      overviewPolyline: b.overviewPolyline || ''
    };
    const pbPayload = {
      route_code: meta.corridorCode,
      route_name: meta.corridorName,
      start_location: meta.originCity,
      end_location: meta.destinationCity,
      distance_km: meta.typicalDistanceKm,
      fastag_charge: meta.typicalToll,
      amount_per_trip: meta.recommendedQuote,
      description: JSON.stringify(meta)
    };

    let saved;
    if (b.id && !String(b.id).startsWith('corr_')) {
      saved = await pb.collection('routes').update(b.id, pbPayload, { $autoCancel: false }).catch(() => null);
    }
    if (!saved) {
      saved = await pb.collection('routes').create(pbPayload, { $autoCancel: false });
    }
    if (global.dbFilePath && global.uploadDatabaseToSupabase) {
      await global.uploadDatabaseToSupabase(global.dbFilePath).catch(() => {});
    }
    return res.status(201).json({ success: true, data: mapRouteToCorridor(saved) });
  } catch (err) {
    logger.error('POST /corridors error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (id) {
      await pb.collection('routes').delete(id, { $autoCancel: false }).catch(() => {});
      global.preventSupabaseOverwriting = true;
      if (global.dbFilePath && global.uploadDatabaseToSupabase) {
        await global.uploadDatabaseToSupabase(global.dbFilePath).catch(() => {});
      }
    }
    return res.json({ success: true, deletedId: id });
  } catch (err) {
    logger.error('DELETE /corridors error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
