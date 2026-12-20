import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getWorkforceDb } from './supabaseWorkforceClient.js';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import { withTtlCache, invalidateTtlPrefix } from '../utils/ttlCache.js';
import { listNoEntryZones } from './noEntryZonesService.js';
import { decodePolyline, findHitZones } from '../utils/routeZoneGeometry.js';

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

export const SUBCATEGORY_TO_PARENT = {
  'Warehouse': 'FREIGHT_SITE',
  'Industry': 'FREIGHT_SITE',
  'Transport Hub': 'FREIGHT_SITE',
  'Fuel Station': 'FUEL_PARKING',
  'Parking Yard': 'FUEL_PARKING',
  'Weighbridge': 'FUEL_PARKING',
  'Washing Bay': 'FUEL_PARKING',
  'Diesel Mechanic': 'REPAIR_SERVICE',
  'Auto Electrician': 'REPAIR_SERVICE',
  'Tyre Shop': 'REPAIR_SERVICE',
  'Puncture Shop': 'REPAIR_SERVICE',
  'Truck Body Builder': 'REPAIR_SERVICE',
  'Mechanical Spares': 'SPARES_NETWORK',
  'Battery Shop': 'SPARES_NETWORK',
  'Lubricants Shop': 'SPARES_NETWORK',
  'Broker / Transport Office': 'SPARES_NETWORK',
};

export const LEGACY_TO_SUBCATEGORY = {
  WAREHOUSE: 'Warehouse',
  INDUSTRY: 'Industry',
  HUB: 'Transport Hub',
  CLIENT_SITE: 'Warehouse',
  FUEL_PUMP: 'Fuel Station',
  SERVICE_CENTER: 'Diesel Mechanic',
};

export const SUBCATEGORY_TO_LEGACY = {
  'Warehouse': 'WAREHOUSE',
  'Industry': 'INDUSTRY',
  'Transport Hub': 'HUB',
  'Fuel Station': 'FUEL_PUMP',
  'Parking Yard': 'FUEL_PUMP',
  'Weighbridge': 'FUEL_PUMP',
  'Washing Bay': 'FUEL_PUMP',
  'Diesel Mechanic': 'SERVICE_CENTER',
  'Auto Electrician': 'SERVICE_CENTER',
  'Tyre Shop': 'SERVICE_CENTER',
  'Puncture Shop': 'SERVICE_CENTER',
  'Truck Body Builder': 'SERVICE_CENTER',
  'Mechanical Spares': 'SERVICE_CENTER',
  'Battery Shop': 'SERVICE_CENTER',
  'Lubricants Shop': 'SERVICE_CENTER',
  'Broker / Transport Office': 'HUB',
};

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
  const rawSub = String(payload.sub_category ?? existing?.sub_category ?? '').trim();
  const rawParent = String(payload.parent_category ?? existing?.parent_category ?? '').trim().toUpperCase();
  const rawCat = String(payload.category || existing?.category || SUBCATEGORY_TO_LEGACY[rawSub] || 'WAREHOUSE').toUpperCase();
  const cat = VALID_CATEGORIES.has(rawCat) ? rawCat : (SUBCATEGORY_TO_LEGACY[rawSub] || 'WAREHOUSE');
  const sub_category = SUBCATEGORY_TO_PARENT[rawSub] ? rawSub : (LEGACY_TO_SUBCATEGORY[cat] || 'Warehouse');
  const parent_category = SUBCATEGORY_TO_PARENT[sub_category] || (['FREIGHT_SITE', 'FUEL_PARKING', 'REPAIR_SERVICE', 'SPARES_NETWORK'].includes(rawParent) ? rawParent : 'FREIGHT_SITE');
  const truck_access_32ft = String(payload.truck_access_32ft ?? existing?.truck_access_32ft ?? 'Full Bay').trim() || 'Full Bay';
  const is_24x7 = payload.is_24x7 !== undefined ? Boolean(payload.is_24x7) : Boolean(existing?.is_24x7);
  const rawTags = payload.specialty_tags !== undefined ? payload.specialty_tags : (existing?.specialty_tags ?? []);
  const specialty_tags = Array.isArray(rawTags)
    ? rawTags.map((t) => String(t || '').trim()).filter(Boolean)
    : String(rawTags || '').split(',').map((t) => t.trim()).filter(Boolean);
  const name = String(payload.name ?? existing?.name ?? '').trim();
  let lat = Number(payload.lat ?? existing?.lat);
  let lng = Number(payload.lng ?? existing?.lng);
  if ((!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) && (payload.google_maps_url || payload.map_url || payload.location_url)) {
    const parsed = parseLatLngFromMapUrl(payload.google_maps_url || payload.map_url || payload.location_url);
    if (parsed) {
      lat = parsed[0];
      lng = parsed[1];
    }
  }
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

  let linked_clients = [];
  if (Array.isArray(payload.linked_clients)) {
    linked_clients = payload.linked_clients
      .map((c) => ({
        id: String(c?.id || '').trim(),
        name: String(c?.name || '').trim(),
        phone: String(c?.phone || '').trim(),
        contact_person: String(c?.contact_person || '').trim(),
      }))
      .filter((c) => c.id);
  } else if (payload.linked_client_id) {
    linked_clients = [{
      id: String(payload.linked_client_id).trim(),
      name: String(payload.linked_client_name || '').trim(),
      phone: '',
      contact_person: '',
    }];
  } else if (Array.isArray(existing?.linked_clients) && existing.linked_clients.length > 0) {
    linked_clients = existing.linked_clients;
  } else if (existing?.linked_client_id) {
    linked_clients = [{
      id: String(existing.linked_client_id).trim(),
      name: String(existing.linked_client_name || '').trim(),
      phone: '',
      contact_person: '',
    }];
  }
  const linked_client_ids = linked_clients.map((c) => c.id);
  const primaryClient = linked_clients[0] || null;

  return {
    id: existing?.id || payload.id || crypto.randomUUID(),
    google_place_id: payload.google_place_id !== undefined ? (payload.google_place_id || null) : (existing?.google_place_id || null),
    name,
    category: cat,
    parent_category,
    sub_category,
    truck_access_32ft,
    is_24x7,
    specialty_tags,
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
    linked_client_id: primaryClient ? primaryClient.id : (payload.linked_client_id !== undefined ? (payload.linked_client_id || null) : (existing?.linked_client_id || null)),
    linked_client_name: primaryClient ? primaryClient.name : (payload.linked_client_name !== undefined ? String(payload.linked_client_name || '').trim() : String(existing?.linked_client_name || '').trim()),
    linked_clients,
    linked_client_ids,
    linked_contact_id: payload.linked_contact_id !== undefined ? (payload.linked_contact_id || null) : (existing?.linked_contact_id || null),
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
    const fieldDefs = [
      { name: 'loc_id', type: 'text', required: true },
      { name: 'name', type: 'text', required: false },
      { name: 'category', type: 'text', required: false },
      { name: 'payload', type: 'json', required: false },
    ];
    try {
      await pb.collections.create({
        name: 'custom_locations',
        type: 'base',
        fields: fieldDefs,
      }, { $autoCancel: false });
      pbCollectionReady = true;
      return true;
    } catch (fieldsErr) {
      try {
        await pb.collections.create({
          name: 'custom_locations',
          type: 'base',
          schema: fieldDefs,
        }, { $autoCancel: false });
        pbCollectionReady = true;
        return true;
      } catch (createErr) {
        logger.warn('[LocationsService] PocketBase collection init failed:', createErr.message);
        return false;
      }
    }
  }
}

const SUPABASE_URL = (process.env.SUPABASE_URL || 'https://bwyashgnriarmuhosqov.supabase.co').trim().replace(/\/+$/, '');
const getSupabaseStorageKey = () => (
  process.env.SUPABASE_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET ||
  ''
).trim();

async function readFromSupabaseStorage() {
  const key = getSupabaseStorageKey();
  if (!key) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/backups/custom_locations_store_v2.json`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data) ? data : null;
  } catch (err) {
    logger.warn('[LocationsService] Supabase Storage read failed:', err.message);
    return null;
  }
}

async function writeToSupabaseStorage(list) {
  const key = getSupabaseStorageKey();
  if (!key) return false;
  try {
    const body = JSON.stringify(list || [], null, 2);
    let res = await fetch(`${SUPABASE_URL}/storage/v1/object/backups/custom_locations_store_v2.json`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'x-upsert': 'true',
      },
      body,
    });
    if (!res.ok) {
      res = await fetch(`${SUPABASE_URL}/storage/v1/object/backups/custom_locations_store_v2.json`, {
        method: 'PUT',
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body,
      });
    }
    if (!res.ok) {
      logger.warn(`[LocationsService] Supabase Storage write HTTP ${res.status}`);
      return false;
    }
    return true;
  } catch (err) {
    logger.warn('[LocationsService] Supabase Storage write failed:', err.message);
    return false;
  }
}

const SETTINGS_LEDGER_KEY = 'jbc_custom_locations_v2';

async function readLocationsFromSettingsLedger() {
  try {
    const rec = await pb.collection('company_settings').getFirstListItem(`key="${SETTINGS_LEDGER_KEY}"`, { $autoCancel: false }).catch(() => null);
    if (!rec) return null;
    const raw = rec.value || rec.setting_value || '';
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return Array.isArray(parsed) ? parsed : null;
  } catch (err) {
    logger.warn('[LocationsService] Settings ledger read failed:', err.message);
    return null;
  }
}

async function writeLocationsToSettingsLedger(list) {
  try {
    const jsonVal = JSON.stringify(list || []);
    const existing = await pb.collection('company_settings').getFirstListItem(`key="${SETTINGS_LEDGER_KEY}"`, { $autoCancel: false }).catch(() => null);
    if (existing) {
      await pb.collection('company_settings').update(existing.id, { value: jsonVal }, { $autoCancel: false });
    } else {
      await pb.collection('company_settings').create({ key: SETTINGS_LEDGER_KEY, value: jsonVal }, { $autoCancel: false });
    }
    return true;
  } catch (err) {
    logger.warn('[LocationsService] Settings ledger write failed:', err.message);
    return false;
  }
}

async function listFromPb() {
  try {
    const ok = await ensurePbLocationsCollection();
    if (!ok) return null;
    const recs = await pb.collection('custom_locations').getFullList({ sort: '-updated', $autoCancel: false });
    const AUTO_SEEDED_IDS = new Set([
      '491c9882-1816-4d37-ad59-ffe7f4f02084',
      '415f916e-3ead-41a3-a5a8-ed7261d83652',
      '59fc6bbf-d7ec-4a30-99b4-ec1c6c7cdd24',
      '72ea2899-b892-4fa7-b4ae-44390695a3a8',
      '223d61bb-bfb9-4426-ae41-6d20aed328db',
    ]);
    return (recs || []).map((r) => {
      const p = typeof r.payload === 'string' ? JSON.parse(r.payload) : (r.payload || {});
      return { ...p, id: p.id || r.loc_id || r.id };
    }).filter((r) => !AUTO_SEEDED_IDS.has(r.id));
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

export async function listLocations({ category = '', parent_category = '', client_id = '', q = '' } = {}) {
  const rows = await withTtlCache('locations:all', 60_000, async () => {
    let list = await readFromSupabaseStorage();
    if (!list || list.length === 0) {
      try {
        const db = getWorkforceDb();
        if (db) {
          const res = await db.select('custom_locations', { select: '*', order: 'updated_at.desc', limit: '500' });
          if (Array.isArray(res) && res.length > 0) list = res;
        }
      } catch (_) {
        /* fallback to PocketBase / local JSON ledger */
      }
    }
    if (!list || list.length === 0) {
      const pbRows = await listFromPb();
      if (Array.isArray(pbRows) && pbRows.length > 0) list = pbRows;
    }
    if (!list || list.length === 0) {
      const ledgerRows = await readLocationsFromSettingsLedger();
      if (Array.isArray(ledgerRows) && ledgerRows.length > 0) list = ledgerRows;
    }
    if (!list || list.length === 0) list = readLocal();
    return Array.isArray(list) ? list : [];
  });

  const catFilter = String(category || '').trim().toUpperCase();
  const parentFilter = String(parent_category || '').trim().toUpperCase();
  const clientFilter = String(client_id || '').trim();
  const qNorm = String(q || '').trim().toLowerCase();

  return rows.filter((r) => {
    if (catFilter && catFilter !== 'ALL' && String(r.category).toUpperCase() !== catFilter) return false;
    if (clientFilter) {
      const ids = Array.isArray(r.linked_client_ids) ? r.linked_client_ids : [];
      if (!ids.includes(clientFilter) && String(r.linked_client_id || '') !== clientFilter) return false;
    }
    if (parentFilter && parentFilter !== 'ALL') {
      const sub = r.sub_category || LEGACY_TO_SUBCATEGORY[String(r.category || '').toUpperCase()] || '';
      const resolvedParent = String(r.parent_category || SUBCATEGORY_TO_PARENT[sub] || '').toUpperCase();
      if (resolvedParent !== parentFilter) return false;
    }
    if (qNorm) {
      const hay = `${r.name || ''} ${r.city || ''} ${r.address || ''} ${r.state || ''} ${r.pincode || ''} ${r.category || ''} ${r.sub_category || ''}`.toLowerCase();
      if (!hay.includes(qNorm)) return false;
    }
    return true;
  });
}

export async function searchLocations(q = '', limit = 6, parent_category = '') {
  const trimmed = String(q || '').trim();
  if (trimmed.length < 2) return [];
  const all = await listLocations({ q: trimmed, parent_category });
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
  const existingList = (await readFromSupabaseStorage()) || (await readLocationsFromSettingsLedger()) || readLocal();
  const nextList = [saved || row, ...existingList.filter((r) => r.id !== (saved || row).id)];
  await writeToSupabaseStorage(nextList);
  await writeLocationsToSettingsLedger(nextList);
  writeLocal(nextList);
  invalidateTtlPrefix('locations:');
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
    const supaRows = await readFromSupabaseStorage();
    existing = (supaRows || []).find((r) => r.id === id) || null;
  }
  if (!existing) {
    const pbRows = await listFromPb();
    existing = (pbRows || []).find((r) => r.id === id) || null;
  }
  if (!existing) {
    const ledgerRows = await readLocationsFromSettingsLedger();
    existing = (ledgerRows || []).find((r) => r.id === id) || null;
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
  const list = (await readFromSupabaseStorage()) || (await readLocationsFromSettingsLedger()) || readLocal();
  const idx = list.findIndex((r) => r.id === id);
  if (idx >= 0) list[idx] = saved || updated;
  else list.unshift(saved || updated);
  await writeToSupabaseStorage(list);
  await writeLocationsToSettingsLedger(list);
  writeLocal(list);
  invalidateTtlPrefix('locations:');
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
  const list = (await readFromSupabaseStorage()) || (await readLocationsFromSettingsLedger()) || readLocal();
  const next = list.filter((r) => r.id !== id);
  await writeToSupabaseStorage(next);
  await writeLocationsToSettingsLedger(next);
  writeLocal(next);
  invalidateTtlPrefix('locations:');
  return { deletedId: id };
}

function parseLatLngFromMapUrl(url) {
  if (!url) return null;
  const s = String(url);
  const m = s.match(/(?:query=|q=|@)(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
  if (m) {
    const lat = Number(m[1]), lng = Number(m[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) return [lat, lng];
  }
  return null;
}

export async function syncLocationsFromRoutes() {
  const existing = (await readFromSupabaseStorage()) || (await listFromPb()) || (await readLocationsFromSettingsLedger()) || readLocal() || [];
  const existingNames = new Set(existing.map((r) => String(r.name || '').trim().toLowerCase()));
  const routes = await pb.collection('routes').getFullList({ $autoCancel: false }).catch(() => []);
  const added = [];

  const tryAdd = (rawName, mapUrl, phone, category = 'HUB') => {
    const name = String(rawName || '').trim();
    if (!name || existingNames.has(name.toLowerCase())) return;
    let coords = parseLatLngFromMapUrl(mapUrl);
    if (!coords) {
      const low = name.toLowerCase();
      for (const [k, v] of Object.entries(INDIA_HUB_COORDS)) {
        if (low.includes(k) || k.includes(low)) { coords = v; break; }
      }
    }
    if (!coords) return;
    existingNames.add(name.toLowerCase());
    const rec = normalizeRecord({
      name,
      category,
      lat: coords[0],
      lng: coords[1],
      city: name,
      contact_phone: String(phone || '').trim(),
    });
    added.push(rec);
  };

  for (const r of routes) {
    tryAdd(r.start_location || r.origin_village, r.start_location_map_link || r.google_map_link, r.loading_supervisor_phone, 'HUB');
    tryAdd(r.end_location || r.destination_village, r.end_location_map_link, r.unloading_supervisor_phone, 'WAREHOUSE');
    let stops = r.stops;
    if (typeof stops === 'string') {
      try { stops = JSON.parse(stops); } catch { stops = []; }
    }
    if (Array.isArray(stops)) {
      for (const st of stops) {
        tryAdd(st.village_name || st.stop_name, st.map_link, st.contact_phone, st.type === 'loading_dock' ? 'HUB' : 'WAREHOUSE');
      }
    }
  }

  if (added.length > 0) {
    const merged = [...added, ...existing];
    await writeToSupabaseStorage(merged);
    await writeLocationsToSettingsLedger(merged);
    writeLocal(merged);
    for (const item of added) {
      await upsertToPb(item);
    }
    return merged;
  }
  return existing;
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
  // Snap 2-point straight corridors to real OSRM highway geometry (cached in memory)
  await Promise.all(
    corridors.slice(0, 12).map(async (c) => {
      if (Array.isArray(c.path) && c.path.length === 2) {
        const snapped = await getSnappedRoadPath(c.path[0], c.path[1]);
        if (snapped && snapped.length >= 3) c.path = snapped;
      }
    })
  );

  const heatPoints = [];
  for (const c of corridors) {
    const weight = Math.max(0.25, c.tripCount / maxTrips);
    const pts = c.path;
    const steps = Math.min(28, Math.max(8, pts.length));
    for (let i = 0; i < steps; i++) {
      const idx = Math.min(pts.length - 1, Math.floor((i / (steps - 1)) * (pts.length - 1)));
      heatPoints.push([pts[idx][0], pts[idx][1], weight]);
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

const roadPathCache = new Map();
async function getSnappedRoadPath(originCoord, destCoord) {
  const key = `${originCoord[0].toFixed(3)},${originCoord[1].toFixed(3)}|${destCoord[0].toFixed(3)},${destCoord[1].toFixed(3)}`;
  if (roadPathCache.has(key)) return roadPathCache.get(key);
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${originCoord[1]},${originCoord[0]};${destCoord[1]},${destCoord[0]}?overview=simplified&geometries=geojson`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (res.ok) {
      const data = await res.json();
      const coords = data?.routes?.[0]?.geometry?.coordinates;
      if (Array.isArray(coords) && coords.length >= 2) {
        const pts = coords.map(([lng, lat]) => [lat, lng]);
        roadPathCache.set(key, pts);
        return pts;
      }
    }
  } catch (_) {}
  return null;
}

export async function autocompletePlaces(q = '', limit = 6) {
  const trimmed = String(q || '').trim();
  if (trimmed.length < 2) return { saved: [], places: [] };

  const saved = await searchLocations(trimmed, 4).catch(() => []);
  let places = [];

  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&lat=17.385&lon=78.4867&limit=${Math.min(10, limit + 2)}&lang=en`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (res.ok) {
      const data = await res.json();
      const features = Array.isArray(data?.features) ? data.features : [];
      places = features
        .filter((f) => f?.geometry?.coordinates?.length === 2)
        .filter((f) => {
          const cc = String(f.properties?.countrycode || '').toUpperCase();
          return !cc || cc === 'IN';
        })
        .slice(0, limit)
        .map((f, idx) => {
          const p = f.properties || {};
          const [lng, lat] = f.geometry.coordinates;
          const name = p.name || p.city || p.state || trimmed;
          const subtitle = [p.street, p.locality || p.district || p.city, p.state, p.postcode].filter(Boolean).join(', ');
          return {
            id: `photon_${p.osm_id || idx}_${lat.toFixed(4)}`,
            source: 'map',
            name,
            subtitle: subtitle || p.country || 'India',
            city: p.city || p.county || p.district || '',
            state: p.state || '',
            pincode: p.postcode || '',
            address: [name, subtitle].filter(Boolean).join(', '),
            lat: Number(lat),
            lng: Number(lng),
          };
        });
    }
  } catch (_) {}

  if (places.length === 0) {
    try {
      const nomUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&addressdetails=1&limit=${limit}&q=${encodeURIComponent(trimmed)}`;
      const res = await fetch(nomUrl, {
        headers: { 'User-Agent': 'JaiBhavaniCargoERP/1.0' },
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const list = await res.json();
        places = (Array.isArray(list) ? list : []).map((item, idx) => {
          const addr = item.address || {};
          const name = item.name || String(item.display_name || '').split(',')[0] || trimmed;
          const city = addr.city || addr.town || addr.village || addr.county || '';
          const state = addr.state || '';
          return {
            id: `nom_${item.place_id || idx}`,
            source: 'map',
            name,
            subtitle: [city, state, addr.postcode].filter(Boolean).join(', ') || item.display_name,
            city,
            state,
            pincode: addr.postcode || '',
            address: item.display_name || name,
            lat: Number(item.lat),
            lng: Number(item.lon),
          };
        });
      }
    } catch (_) {}
  }

  return { saved, places };
}

function haversineKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s1 = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(s1), Math.sqrt(1 - s1));
}

async function fetchCandidateRoutes(waypoints = [], { allowAlternatives = true } = {}) {
  const googleKey = String(process.env.GOOGLE_MAPS_API_KEY || '').trim();
  if (googleKey && waypoints.length >= 2) {
    try {
      const origin = { location: { latLng: { latitude: waypoints[0].lat, longitude: waypoints[0].lng } } };
      const destination = { location: { latLng: { latitude: waypoints[waypoints.length - 1].lat, longitude: waypoints[waypoints.length - 1].lng } } };
      const intermediates = waypoints.slice(1, -1).map((w) => ({
        location: { latLng: { latitude: w.lat, longitude: w.lng } },
        via: true,
      }));
      const resp = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': googleKey,
          'X-Goog-FieldMask': 'routes.description,routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.legs.distanceMeters,routes.legs.duration',
        },
        body: JSON.stringify({
          origin,
          destination,
          ...(intermediates.length > 0 ? { intermediates } : {}),
          travelMode: 'DRIVE',
          routingPreference: 'TRAFFIC_AWARE_OPTIMAL',
          computeAlternativeRoutes: Boolean(allowAlternatives && intermediates.length === 0),
          routeModifiers: { avoidFerries: true },
          regionCode: 'IN',
          units: 'METRIC',
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (resp.ok) {
        const json = await resp.json();
        const routes = Array.isArray(json.routes) ? json.routes : [];
        const parsed = routes
          .map((r) => {
            const geometry = decodePolyline(r.polyline?.encodedPolyline || '');
            if (geometry.length < 2) return null;
            const meters = Number(r.distanceMeters || 0);
            const secs = parseInt(String(r.duration || '0s').replace(/[^0-9]/g, ''), 10) || 0;
            return {
              provider: 'google',
              description: r.description || '',
              distanceKm: Math.round((meters / 1000) * 10) / 10,
              durationMins: Math.max(1, Math.round(secs / 60)),
              geometry,
              legs: (r.legs || []).map((leg) => ({
                distanceKm: Math.round(((Number(leg.distanceMeters || 0)) / 1000) * 10) / 10,
                durationMins: Math.max(1, Math.round((parseInt(String(leg.duration || '0s').replace(/[^0-9]/g, ''), 10) || 0) / 60)),
              })),
            };
          })
          .filter(Boolean);
        if (parsed.length > 0) return parsed;
      }
    } catch (_) {}
  }

  try {
    const coordsStr = waypoints.map((w) => `${w.lng},${w.lat}`).join(';');
    const altParam = allowAlternatives && waypoints.length === 2 ? '&alternatives=3' : '';
    const url = `https://router.project-osrm.org/route/v1/driving/${coordsStr}?overview=full&geometries=geojson&steps=false${altParam}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
    if (res.ok) {
      const data = await res.json();
      const routes = Array.isArray(data?.routes) ? data.routes : [];
      const parsed = routes
        .filter((r) => r?.geometry?.coordinates?.length >= 2)
        .map((route) => ({
          provider: 'osrm',
          description: '',
          distanceKm: Math.round((route.distance / 1000) * 10) / 10,
          durationMins: Math.max(1, Math.round(route.duration / 60)),
          geometry: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
          legs: (route.legs || []).map((leg) => ({
            distanceKm: Math.round((leg.distance / 1000) * 10) / 10,
            durationMins: Math.max(1, Math.round(leg.duration / 60)),
          })),
        }));
      if (parsed.length > 0) return parsed;
    }
  } catch (_) {}

  let totalKm = 0;
  const legs = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const km = Math.round(haversineKm(waypoints[i], waypoints[i + 1]) * 1.18 * 10) / 10;
    totalKm += km;
    legs.push({ distanceKm: km, durationMins: Math.round((km / 48) * 60) });
  }
  return [{
    provider: 'estimate',
    description: '',
    distanceKm: Math.round(totalKm * 10) / 10,
    durationMins: Math.round((totalKm / 48) * 60),
    geometry: waypoints.map((w) => [w.lat, w.lng]),
    legs,
  }];
}

export async function getDrivingDirections(waypoints = [], { vehicleType = '32ft SXL' } = {}) {
  const valid = (Array.isArray(waypoints) ? waypoints : [])
    .map((w) => ({ name: String(w.name || '').trim(), lat: Number(w.lat), lng: Number(w.lng) }))
    .filter((w) => Number.isFinite(w.lat) && Number.isFinite(w.lng));
  if (valid.length < 2) {
    const err = new Error('At least origin and destination coordinates are required.');
    err.statusCode = 400;
    throw err;
  }

  const activeZones = await listNoEntryZones({ vehicleType }).catch(() => []);
  const candidates = await fetchCandidateRoutes(valid, { allowAlternatives: true });
  const evaluated = candidates.map((route, idx) => {
    const hitZones = findHitZones(route.geometry, activeZones);
    return { ...route, candidateIndex: idx, hitZones };
  });

  const cleanRoute = evaluated.find((r) => r.hitZones.length === 0);
  const primaryRoute = evaluated[0];
  const summarizeZone = (z) => ({
    id: z.id,
    name: z.name,
    zone_type: z.zone_type,
    reason: z.reason,
    restriction_timing: z.restriction_timing,
  });

  if (cleanRoute && cleanRoute.candidateIndex === 0) {
    return {
      ...cleanRoute,
      vehicleType,
      rerouted: false,
      reroutedViaBypass: false,
      allRoutesBlocked: false,
      avoidedZones: [],
      blockedRoutes: [],
      activeZones,
    };
  }

  if (cleanRoute && cleanRoute.candidateIndex > 0) {
    const blocked = evaluated.filter((r) => r.hitZones.length > 0).map((r) => ({
      distanceKm: r.distanceKm,
      durationMins: r.durationMins,
      geometry: r.geometry,
      hitZones: r.hitZones.map(summarizeZone),
    }));
    const avoidedMap = new Map();
    primaryRoute.hitZones.forEach((z) => avoidedMap.set(z.id, summarizeZone(z)));
    return {
      ...cleanRoute,
      vehicleType,
      rerouted: true,
      reroutedViaBypass: false,
      allRoutesBlocked: false,
      detourDeltaKm: Math.round((cleanRoute.distanceKm - primaryRoute.distanceKm) * 10) / 10,
      avoidedZones: Array.from(avoidedMap.values()),
      blockedRoutes: blocked,
      activeZones,
    };
  }

  // All returned candidate routes hit at least one No-Entry zone -> check for bypass_waypoint(s)
  const bypassPoints = [];
  const seenBypass = new Set();
  const hitZonesAll = [];
  for (const r of evaluated) {
    for (const z of r.hitZones) {
      hitZonesAll.push(z);
      const bp = z.bypass_waypoint;
      if (bp && Number.isFinite(Number(bp.lat)) && Number.isFinite(Number(bp.lng))) {
        const key = `${Number(bp.lat).toFixed(4)},${Number(bp.lng).toFixed(4)}`;
        if (!seenBypass.has(key)) {
          seenBypass.add(key);
          bypassPoints.push({
            name: bp.label || `Bypass (${z.name})`,
            lat: Number(bp.lat),
            lng: Number(bp.lng),
          });
        }
      }
    }
  }

  if (bypassPoints.length > 0) {
    const detourWps = [valid[0], ...bypassPoints, ...valid.slice(1)];
    const detourCandidates = await fetchCandidateRoutes(detourWps, { allowAlternatives: false });
    const bestDetour = detourCandidates[0];
    const detourHits = findHitZones(bestDetour.geometry, activeZones);
    const avoidedMap = new Map();
    hitZonesAll.forEach((z) => avoidedMap.set(z.id, summarizeZone(z)));
    return {
      ...bestDetour,
      vehicleType,
      rerouted: true,
      reroutedViaBypass: true,
      bypassLabels: bypassPoints.map((b) => b.name),
      allRoutesBlocked: detourHits.length > 0,
      detourDeltaKm: Math.round((bestDetour.distanceKm - primaryRoute.distanceKm) * 10) / 10,
      avoidedZones: Array.from(avoidedMap.values()),
      blockedRoutes: evaluated.map((r) => ({
        distanceKm: r.distanceKm,
        durationMins: r.durationMins,
        geometry: r.geometry,
        hitZones: r.hitZones.map(summarizeZone),
      })),
      activeZones,
    };
  }

  const avoidedMap = new Map();
  primaryRoute.hitZones.forEach((z) => avoidedMap.set(z.id, summarizeZone(z)));
  return {
    ...primaryRoute,
    vehicleType,
    rerouted: false,
    reroutedViaBypass: false,
    allRoutesBlocked: true,
    avoidedZones: Array.from(avoidedMap.values()),
    blockedRoutes: [{
      distanceKm: primaryRoute.distanceKm,
      durationMins: primaryRoute.durationMins,
      geometry: primaryRoute.geometry,
      hitZones: primaryRoute.hitZones.map(summarizeZone),
    }],
    activeZones,
  };
}

export async function getVendorHistory(locationId) {
  const allLocs = await listLocations();
  const loc = allLocs.find((l) => String(l.id) === String(locationId));
  if (!loc) {
    const err = new Error('Location not found.');
    err.statusCode = 404;
    throw err;
  }

  const nameTokens = [loc.name, loc.contact_name]
    .map((s) => String(s || '').trim().toLowerCase())
    .filter((s) => s.length >= 3);
  const phoneDigits = String(loc.contact_phone || loc.supervisor_phone || '').replace(/\D/g, '').slice(-10);

  const [expenses, maintLogs] = await Promise.all([
    pb.collection('expenses').getFullList({ sort: '-date', $autoCancel: false }).catch(() => []),
    pb.collection('maintenance_logs').getFullList({ sort: '-created', $autoCancel: false }).catch(() => []),
  ]);

  const matchesVendor = (rec) => {
    if (!rec) return false;
    if (rec.location_id && String(rec.location_id) === String(loc.id)) return true;
    if (loc.linked_contact_id && rec.vendor_id && String(rec.vendor_id) === String(loc.linked_contact_id)) return true;
    const hay = `${rec.vendor_name || ''} ${rec.garage_name || ''} ${rec.workshop_name || ''} ${rec.paid_to || ''} ${rec.description || ''} ${rec.notes || ''}`.toLowerCase();
    if (phoneDigits && hay.includes(phoneDigits)) return true;
    return nameTokens.some((tok) => hay.includes(tok));
  };

  const entries = [];
  for (const ex of expenses || []) {
    if (!matchesVendor(ex)) continue;
    entries.push({
      id: ex.id,
      date: ex.date || ex.created || '',
      source: 'Expense',
      truck_number: ex.truck_number || ex.vehicle_number || '',
      description: ex.description || ex.category || 'Vendor Expense',
      amount: Number(ex.amount) || 0,
    });
  }
  for (const ml of maintLogs || []) {
    if (!matchesVendor(ml)) continue;
    entries.push({
      id: ml.id,
      date: ml.service_date || ml.date || ml.created || '',
      source: 'Maintenance',
      truck_number: ml.truck_number || ml.vehicle_number || '',
      description: ml.description || ml.issue_title || ml.service_type || 'Repair / Service',
      amount: Number(ml.total_cost ?? ml.cost ?? ml.amount) || 0,
    });
  }

  entries.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
  const totalSpend = entries.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  return {
    locationId: loc.id,
    vendorName: loc.name,
    totalSpend: Math.round(totalSpend),
    visitCount: entries.length,
    lastVisitDate: entries[0]?.date || null,
    recentEntries: entries.slice(0, 5),
  };
}
