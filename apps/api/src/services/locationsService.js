import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getWorkforceDb } from './supabaseWorkforceClient.js';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../../../data');
const LOCATIONS_FILE = path.join(DATA_DIR, 'custom_locations.json');

export const VALID_CATEGORIES = new Set([
  'WAREHOUSE',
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
    operating_hours,
    avg_halting_mins,
    internal_rating,
    gate_notes: String(payload.gate_notes ?? existing?.gate_notes ?? '').trim(),
    linked_client_id: payload.linked_client_id !== undefined ? (payload.linked_client_id || null) : (existing?.linked_client_id || null),
    created_at: existing?.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export async function listLocations({ category = '', q = '' } = {}) {
  let rows = null;
  try {
    const db = getWorkforceDb();
    if (db) {
      const res = await db.select('custom_locations', { select: '*', order: 'updated_at.desc', limit: '500' });
      if (Array.isArray(res)) rows = res;
    }
  } catch (_) {
    /* fallback to local JSON ledger if Supabase table not yet migrated */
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
  try {
    const db = getWorkforceDb();
    if (db) {
      const inserted = await db.insert('custom_locations', row);
      if (Array.isArray(inserted) && inserted[0]) return inserted[0];
    }
  } catch (err) {
    logger.warn('[LocationsService] Supabase insert fallback to local JSON:', err.message);
  }
  const list = readLocal();
  list.unshift(row);
  writeLocal(list);
  return row;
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
    const list = readLocal();
    existing = list.find((r) => r.id === id);
  }
  if (!existing) {
    const err = new Error('Location not found.');
    err.statusCode = 404;
    throw err;
  }

  const updated = normalizeRecord(payload, existing);
  try {
    const db = getWorkforceDb();
    if (db) {
      const res = await db.update('custom_locations', { id: `eq.${id}` }, updated);
      if (Array.isArray(res) && res[0]) return res[0];
    }
  } catch (err) {
    logger.warn('[LocationsService] Supabase update fallback to local JSON:', err.message);
  }

  const list = readLocal();
  const idx = list.findIndex((r) => r.id === id);
  if (idx >= 0) list[idx] = updated;
  else list.unshift(updated);
  writeLocal(list);
  return updated;
}

export async function deleteLocation(id) {
  try {
    const db = getWorkforceDb();
    if (db) {
      await db.delete('custom_locations', { id: `eq.${id}` });
    }
  } catch (err) {
    logger.warn('[LocationsService] Supabase delete fallback:', err.message);
  }
  const list = readLocal();
  const next = list.filter((r) => r.id !== id);
  writeLocal(next);
  return { deletedId: id };
}
