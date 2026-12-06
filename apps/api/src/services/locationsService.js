import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getWorkforceDb } from './supabaseWorkforceClient.js';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../../../data');
const LOCATIONS_FILE = path.join(DATA_DIR, 'custom_locations.json');

export const VALID_CATEGORIES = new Set([
  'WAREHOUSE',
  'INDUSTRY',
  'HUB',
  'FUEL_PUMP',
  'SERVICE_CENTER',
  'CLIENT_SITE',
]);

export const DEFAULT_OPERATING_HOURS = {
  mon: { open: '09:00', close: '19:00', closed: false },
  tue: { open: '09:00', close: '19:00', closed: false },
  wed: { open: '09:00', close: '19:00', closed: false },
  thu: { open: '09:00', close: '19:00', closed: false },
  fri: { open: '09:00', close: '19:00', closed: false },
  sat: { open: '09:00', close: '17:00', closed: false },
  sun: { open: '09:00', close: '17:00', closed: true },
};

function readLocal() {
  try {
    if (fs.existsSync(LOCATIONS_FILE)) {
      const list = JSON.parse(fs.readFileSync(LOCATIONS_FILE, 'utf8'));
      if (Array.isArray(list)) return list;
    }
  } catch (err) {
    logger.warn('[LocationsService] Local read error:', err.message);
  }
  return [];
}

function writeLocal(list) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(LOCATIONS_FILE, JSON.stringify(list, null, 2), 'utf8');
  } catch (err) {
    logger.warn('[LocationsService] Local write error:', err.message);
  }
}

function normalizeRecord(payload, existing = null) {
  const cat = String(payload.category || existing?.category || 'WAREHOUSE').toUpperCase();
  if (!VALID_CATEGORIES.has(cat)) {
    const err = new Error(`Invalid category "${cat}".`);
    err.statusCode = 400;
    throw err;
  }
  const name = String(payload.name ?? existing?.name ?? '').trim();
  const lat = Number(payload.lat ?? existing?.lat);
  const lng = Number(payload.lng ?? existing?.lng);
  if (!name) {
    const err = new Error('Facility name is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
    const err = new Error('Valid latitude and longitude are required.');
    err.statusCode = 400;
    throw err;
  }
  const ratingRaw = Number(payload.internal_rating ?? existing?.internal_rating ?? 4.5);
  const internal_rating = Math.min(5.0, Math.max(1.0, Math.round((Number.isFinite(ratingRaw) ? ratingRaw : 4.5) * 10) / 10));
  const avg_halting_mins = Math.max(0, Math.round(Number(payload.avg_halting_mins ?? existing?.avg_halting_mins ?? 60) || 0));

  let operating_hours = payload.operating_hours ?? existing?.operating_hours ?? DEFAULT_OPERATING_HOURS;
  if (typeof operating_hours === 'string') {
    try { operating_hours = JSON.parse(operating_hours); } catch { operating_hours = DEFAULT_OPERATING_HOURS; }
  }

  return {
    id: existing?.id || payload.id || crypto.randomUUID(),
    google_place_id: payload.google_place_id !== undefined ? (payload.google_place_id || null) : (existing?.google_place_id || null),
    name,
    category: cat,
    lat,
    lng,
    address: String(payload.address ?? existing?.address ?? '').trim(),
    city: String(payload.city ?? existing?.city ?? '').trim(),
    state: String(payload.state ?? existing?.state ?? '').trim(),
    pincode: String(payload.pincode ?? existing?.pincode ?? '').trim(),
    contact_name: String(payload.contact_name ?? existing?.contact_name ?? '').trim(),
    contact_phone: String(payload.contact_phone ?? existing?.contact_phone ?? '').trim(),
    supervisor_name: String(payload.supervisor_name ?? existing?.supervisor_name ?? '').trim(),
    supervisor_phone: String(payload.supervisor_phone ?? existing?.supervisor_phone ?? '').trim(),
    operating_hours,
    avg_halting_mins,
    internal_rating,
    gate_notes: String(payload.gate_notes ?? existing?.gate_notes ?? '').trim(),
    linked_client_id: payload.linked_client_id !== undefined ? (payload.linked_client_id || null) : (existing?.linked_client_id || null),
    created_at: existing?.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

let pbCollectionReady = false;
async function ensurePbLocationsCollection() {
  if (pbCollectionReady) return true;
  try {
    await pb.collections.getOne('custom_locations', { $autoCancel: false });
    pbCollectionReady = true;
    return true;
  } catch (err) {
    try {
      await pb.collections.create({
        name: 'custom_locations',
        type: 'base',
        fields: [
          { name: 'loc_id', type: 'text', required: true },
          { name: 'name', type: 'text', required: false },
          { name: 'category', type: 'text', required: false },
          { name: 'payload', type: 'json', required: false },
        ],
      }, { $autoCancel: false });
      pbCollectionReady = true;
      return true;
    } catch (createErr) {
      logger.warn('[LocationsService] PocketBase collection init failed:', createErr.message);
      return false;
    }
  }
}

async function listFromPb() {
  try {
    const ok = await ensurePbLocationsCollection();
    if (!ok) return null;
    const recs = await pb.collection('custom_locations').getFullList({ sort: '-updated', $autoCancel: false });
    return (recs || []).map((r) => {
      const p = typeof r.payload === 'string' ? JSON.parse(r.payload) : (r.payload || {});
      return { ...p, id: p.id || r.loc_id || r.id };
    });
  } catch (err) {
    logger.warn('[LocationsService] PocketBase list failed:', err.message);
    return null;
  }
}

async function upsertToPb(row) {
  try {
    const ok = await ensurePbLocationsCollection();
    if (!ok) return false;
    const existing = await pb.collection('custom_locations').getList(1, 1, {
      filter: `loc_id="${String(row.id).replace(/"/g, '')}"`,
      $autoCancel: false,
    }).catch(() => null);
    const body = { loc_id: row.id, name: row.name, category: row.category, payload: row };
    if (existing?.items?.length) {
      await pb.collection('custom_locations').update(existing.items[0].id, body, { $autoCancel: false });
    } else {
      await pb.collection('custom_locations').create(body, { $autoCancel: false });
    }
    return true;
  } catch (err) {
    logger.warn('[LocationsService] PocketBase upsert failed:', err.message);
    return false;
  }
}

async function deleteFromPb(id) {
  try {
    const ok = await ensurePbLocationsCollection();
    if (!ok) return false;
    const existing = await pb.collection('custom_locations').getList(1, 10, {
      filter: `loc_id="${String(id).replace(/"/g, '')}"`,
      $autoCancel: false,
    }).catch(() => null);
    for (const item of existing?.items || []) {
      await pb.collection('custom_locations').delete(item.id, { $autoCancel: false }).catch(() => {});
    }
    return true;
  } catch (err) {
    logger.warn('[LocationsService] PocketBase delete failed:', err.message);
    return false;
  }
}

export async function listLocations({ category = '', q = '' } = {}) {
  let rows = null;
  try {
    const db = getWorkforceDb();
    if (db) {
      const res = await db.select('custom_locations', { select: '*', order: 'updated_at.desc', limit: '500' });
      if (Array.isArray(res) && res.length > 0) rows = res;
    }
  } catch (_) {
    /* fallback to PocketBase / local JSON ledger */
  }
  if (!rows) {
    const pbRows = await listFromPb();
    if (Array.isArray(pbRows) && pbRows.length > 0) rows = pbRows;
  }
  if (!rows) rows = readLocal();

  const catFilter = String(category || '').trim().toUpperCase();
  const qNorm = String(q || '').trim().toLowerCase();

  return rows.filter((r) => {
    if (catFilter && catFilter !== 'ALL' && String(r.category).toUpperCase() !== catFilter) return false;
    if (qNorm) {
      const hay = `${r.name || ''} ${r.city || ''} ${r.address || ''} ${r.state || ''} ${r.pincode || ''} ${r.category || ''}`.toLowerCase();
      if (!hay.includes(qNorm)) return false;
    }
    return true;
  });
}

export async function searchLocations(q = '', limit = 6) {
  const trimmed = String(q || '').trim();
  if (trimmed.length < 2) return [];
  const all = await listLocations({ q: trimmed });
  return all.slice(0, limit);
}

export async function createLocation(payload) {
  const row = normalizeRecord(payload);
  let saved = null;
  try {
    const db = getWorkforceDb();
    if (db) {
      const inserted = await db.insert('custom_locations', row);
      if (Array.isArray(inserted) && inserted[0]) saved = inserted[0];
    }
  } catch (err) {
    logger.warn('[LocationsService] Supabase insert fallback to PocketBase/local:', err.message);
  }
  await upsertToPb(saved || row);
  const list = readLocal();
  list.unshift(saved || row);
  writeLocal(list);
  return saved || row;
}

export async function updateLocation(id, payload) {
  let existing = null;
  try {
    const db = getWorkforceDb();
    if (db) {
      const found = await db.select('custom_locations', { select: '*', id: `eq.${id}`, limit: '1' });
      if (Array.isArray(found) && found[0]) existing = found[0];
    }
  } catch (_) {}

  if (!existing) {
    const pbRows = await listFromPb();
    existing = (pbRows || []).find((r) => r.id === id) || null;
  }
  if (!existing) {
    const list = readLocal();
    existing = list.find((r) => r.id === id);
  }
  if (!existing) {
    const err = new Error('Location not found.');
    err.statusCode = 404;
    throw err;
  }

  const updated = normalizeRecord(payload, existing);
  let saved = null;
  try {
    const db = getWorkforceDb();
    if (db) {
      const res = await db.update('custom_locations', { id: `eq.${id}` }, updated);
      if (Array.isArray(res) && res[0]) saved = res[0];
    }
  } catch (err) {
    logger.warn('[LocationsService] Supabase update fallback to PocketBase/local:', err.message);
  }

  await upsertToPb(saved || updated);
  const list = readLocal();
  const idx = list.findIndex((r) => r.id === id);
  if (idx >= 0) list[idx] = saved || updated;
  else list.unshift(saved || updated);
  writeLocal(list);
  return saved || updated;
}

export async function deleteLocation(id) {
  try {
    const db = getWorkforceDb();
    if (db) {
      await db.remove('custom_locations', { id: `eq.${id}` });
    }
  } catch (err) {
    logger.warn('[LocationsService] Supabase delete fallback:', err.message);
  }
  await deleteFromPb(id);
  const list = readLocal();
  const next = list.filter((r) => r.id !== id);
  writeLocal(next);
  return { deletedId: id };
}

const INDIA_HUB_COORDS = {
  hyderabad: [17.385, 78.4867],
  jeedipally: [17.6489, 78.4633],
  jeedimetla: [17.515, 78.457],
  kothur: [17.1525, 78.2889],
  shamshabad: [17.2403, 78.4294],
  patancheru: [17.5287, 78.2667],
  medchal: [17.6297, 78.4814],
  secunderabad: [17.4399, 78.4983],
  malur: [13.0036, 77.9383],
  bengaluru: [12.9716, 77.5946],
  bangalore: [12.9716, 77.5946],
  kalaburagi: [17.3297, 76.8343],
  gulbarga: [17.3297, 76.8343],
  vijayawada: [16.5062, 80.648],
  visakhapatnam: [17.6868, 83.2185],
  vizag: [17.6868, 83.2185],
  chennai: [13.0827, 80.2707],
  pune: [18.5204, 73.8567],
  mumbai: [19.076, 72.8777],
  bhiwandi: [19.2813, 73.0483],
  nagpur: [21.1458, 79.0882],
  delhi: [28.7041, 77.1025],
  gurugram: [28.4595, 77.0266],
  ahmedabad: [23.0225, 72.5714],
  surat: [21.1702, 72.8311],
  jaipur: [26.9124, 75.7873],
  indore: [22.7196, 75.8577],
  bhopal: [23.2599, 77.4126],
  raipur: [21.2514, 81.6296],
  coimbatore: [11.0168, 76.9558],
  hosur: [12.7409, 77.8253],
  hubballi: [15.3647, 75.124],
  hubli: [15.3647, 75.124],
  belagavi: [15.8497, 74.4977],
  belgaum: [15.8497, 74.4977],
  solapur: [17.6599, 75.9064],
  kolhapur: [16.705, 74.2433],
  tirupati: [13.6288, 79.4192],
  nellore: [14.4426, 79.9865],
  guntur: [16.3067, 80.4365],
  warangal: [17.9689, 79.5941],
  karimnagar: [18.4386, 79.1288],
  nizamabad: [18.6725, 78.0941],
  khammam: [17.2473, 80.1514],
  bidar: [17.9104, 77.5199],
  raichur: [16.212, 77.3439],
  kolar: [13.1362, 78.1291],
  mysuru: [12.2958, 76.6394],
  salem: [11.6643, 78.146],
  madurai: [9.9252, 78.1198],
  kochi: [9.9312, 76.2673],
};

function resolveCityCoord(label, savedLocations = []) {
  const clean = String(label || '').trim().toLowerCase();
  if (!clean) return null;
  for (const loc of savedLocations) {
    const nm = String(loc.name || '').toLowerCase();
    const ct = String(loc.city || '').toLowerCase();
    if ((nm && clean.includes(nm)) || (ct && clean.includes(ct)) || (nm && nm.includes(clean))) {
      if (Number.isFinite(Number(loc.lat)) && Number.isFinite(Number(loc.lng))) {
        return [Number(loc.lat), Number(loc.lng)];
      }
    }
  }
  for (const [key, coord] of Object.entries(INDIA_HUB_COORDS)) {
    if (clean.includes(key)) return coord;
  }
  return null;
}

function decodePolylinePoints(encoded) {
  if (!encoded || typeof encoded !== 'string') return [];
  const pts = [];
  let index = 0, lat = 0, lng = 0;
  while (index < encoded.length) {
    let b, shift = 0, result = 0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lat += (result & 1) ? ~(result >> 1) : (result >> 1);
    shift = 0; result = 0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lng += (result & 1) ? ~(result >> 1) : (result >> 1);
    pts.push([lat / 1e5, lng / 1e5]);
  }
  return pts;
}

export async function getRouteHeatmap({ days = 0, truckId = '' } = {}) {
  const [routes, trips, savedLocations] = await Promise.all([
    pb.collection('routes').getFullList({ sort: '-created', $autoCancel: false }).catch(() => []),
    pb.collection('trip_logs').getFullList({ sort: '-date', $autoCancel: false }).catch(() => []),
    listLocations().catch(() => []),
  ]);

  const cutoffMs = days > 0 ? Date.now() - days * 86400000 : 0;
  const routeMap = new Map();
  for (const r of routes || []) {
    let meta = {};
    try { if (r.description && String(r.description).trim().startsWith('{')) meta = JSON.parse(r.description); } catch (_) {}
    routeMap.set(r.id, {
      id: r.id,
      name: r.route_name || meta.corridorName || `${r.start_location || ''} - ${r.end_location || ''}`,
      origin: r.start_location || meta.originCity || '',
      destination: r.end_location || meta.destinationCity || '',
      originPoint: meta.originPoint || null,
      destinationPoint: meta.destinationPoint || null,
      viaPoints: Array.isArray(meta.viaPoints) ? meta.viaPoints : [],
      overviewPolyline: meta.overviewPolyline || '',
    });
  }

  const corridorsAgg = new Map();
  let totalTrips = 0;
  let totalKm = 0;

  for (const t of trips || []) {
    if (cutoffMs > 0 && t.date) {
      const ms = Date.parse(t.date);
      if (Number.isFinite(ms) && ms < cutoffMs) continue;
    }
    if (truckId && String(t.truck_id || t.truck || '') !== String(truckId)) continue;

    const matchedRoute = t.route_id ? routeMap.get(t.route_id) : null;
    let originLabel = matchedRoute?.origin || t.origin || '';
    let destLabel = matchedRoute?.destination || t.destination || '';
    if ((!originLabel || !destLabel) && t.route) {
      const parts = String(t.route).split(/\s*(?:->|→|–|-|to)\s*/i).filter(Boolean);
      if (parts.length >= 2) {
        originLabel = originLabel || parts[0];
        destLabel = destLabel || parts[parts.length - 1];
      }
    }

    const originCoord = matchedRoute?.originPoint?.lat && matchedRoute?.originPoint?.lng
      ? [Number(matchedRoute.originPoint.lat), Number(matchedRoute.originPoint.lng)]
      : resolveCityCoord(originLabel, savedLocations);
    const destCoord = matchedRoute?.destinationPoint?.lat && matchedRoute?.destinationPoint?.lng
      ? [Number(matchedRoute.destinationPoint.lat), Number(matchedRoute.destinationPoint.lng)]
      : resolveCityCoord(destLabel, savedLocations);

    if (!originCoord || !destCoord) continue;
    totalTrips += 1;
    const km = Number(t.distance_km || t.distance || 0) || 0;
    totalKm += km;

    const key = `${originLabel.trim().toLowerCase()}|${destLabel.trim().toLowerCase()}`;
    if (!corridorsAgg.has(key)) {
      const poly = matchedRoute?.overviewPolyline ? decodePolylinePoints(matchedRoute.overviewPolyline) : [];
      const via = (matchedRoute?.viaPoints || [])
        .filter((v) => Number.isFinite(Number(v?.lat)) && Number.isFinite(Number(v?.lng)))
        .map((v) => [Number(v.lat), Number(v.lng)]);
      const pathPts = poly.length >= 2 ? poly : [originCoord, ...via, destCoord];
      corridorsAgg.set(key, {
        key,
        corridorName: matchedRoute?.name || `${originLabel} → ${destLabel}`,
        origin: originLabel,
        destination: destLabel,
        originCoord,
        destCoord,
        path: pathPts,
        tripCount: 0,
        totalKm: 0,
        totalRevenue: 0,
        trucks: new Set(),
      });
    }
    const entry = corridorsAgg.get(key);
    entry.tripCount += 1;
    entry.totalKm += km;
    entry.totalRevenue += Number(t.revenue || 0) || 0;
    if (t.truck_number || t.truck) entry.trucks.add(String(t.truck_number || t.truck));
  }

  // Also include defined corridors with 0 trips if no trips exist yet, or keep active ones sorted
  const corridors = Array.from(corridorsAgg.values())
    .map((c) => ({ ...c, trucks: Array.from(c.trucks) }))
    .sort((a, b) => b.tripCount - a.tripCount);

  const maxTrips = corridors[0]?.tripCount || 1;
  const heatPoints = [];
  for (const c of corridors) {
    const weight = Math.max(0.25, c.tripCount / maxTrips);
    const pts = c.path;
    const steps = Math.min(16, Math.max(6, pts.length));
    for (let i = 0; i < steps; i++) {
      const idx = Math.min(pts.length - 1, Math.floor((i / (steps - 1)) * (pts.length - 1)));
      heatPoints.push([pts[idx][0], pts[idx][1], weight]);
    }
    // Interpolate midpoints if path only has 2 endpoints
    if (pts.length === 2) {
      for (let s = 1; s < 6; s++) {
        const f = s / 6;
        heatPoints.push([
          pts[0][0] + (pts[1][0] - pts[0][0]) * f,
          pts[0][1] + (pts[1][1] - pts[0][1]) * f,
          weight,
        ]);
      }
    }
  }

  return {
    corridors,
    heatPoints,
    summary: {
      totalTrips,
      totalCorridors: corridors.length,
      totalKm: Math.round(totalKm),
      hottestCorridor: corridors[0] ? {
        name: corridors[0].corridorName,
        tripCount: corridors[0].tripCount,
        totalKm: Math.round(corridors[0].totalKm),
      } : null,
    },
  };
}
