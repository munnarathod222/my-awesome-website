import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../../../data');
const ZONES_FILE = path.join(DATA_DIR, 'no_entry_zones.json');
const SETTINGS_KEY = 'jbc_no_entry_zones_v1';

export const VEHICLE_TYPES = ['32ft SXL', '24ft SXL', '20ft SXL', '14ft'];

function readLocalFile() {
  try {
    if (!fs.existsSync(ZONES_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(ZONES_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalFile(list) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(ZONES_FILE, JSON.stringify(list || [], null, 2), 'utf8');
  } catch (err) {
    logger.warn('[NoEntryZones] Local file write failed:', err.message);
  }
}

async function readAllRaw() {
  try {
    const rec = await pb.collection('company_settings')
      .getFirstListItem(`key="${SETTINGS_KEY}"`, { $autoCancel: false })
      .catch(() => null);
    if (rec) {
      const raw = rec.value || rec.setting_value || '[]';
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (Array.isArray(parsed)) {
        writeLocalFile(parsed);
        return parsed;
      }
    }
  } catch (err) {
    logger.warn('[NoEntryZones] Settings read failed:', err.message);
  }
  return readLocalFile();
}

async function writeAllRaw(list) {
  writeLocalFile(list);
  try {
    const jsonVal = JSON.stringify(list || []);
    const existing = await pb.collection('company_settings')
      .getFirstListItem(`key="${SETTINGS_KEY}"`, { $autoCancel: false })
      .catch(() => null);
    if (existing) {
      await pb.collection('company_settings').update(existing.id, { value: jsonVal }, { $autoCancel: false });
    } else {
      await pb.collection('company_settings').create({ key: SETTINGS_KEY, value: jsonVal }, { $autoCancel: false });
    }
  } catch (err) {
    logger.warn('[NoEntryZones] Settings write failed:', err.message);
  }
}

function normalizeZoneInput(body = {}, existing = null) {
  const zoneType = String(body.zone_type || existing?.zone_type || 'PIN').toUpperCase() === 'POLYGON'
    ? 'POLYGON'
    : 'PIN';

  const name = String(body.name ?? existing?.name ?? '').trim();
  if (!name) {
    const err = new Error('Zone name is required.');
    err.statusCode = 400;
    throw err;
  }

  let coordinates;
  const rawCoords = body.coordinates !== undefined ? body.coordinates : existing?.coordinates;
  if (zoneType === 'POLYGON') {
    const pts = (Array.isArray(rawCoords) ? rawCoords : [])
      .map((p) => ({ lat: Number(p.lat), lng: Number(p.lng) }))
      .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
    if (pts.length < 3) {
      const err = new Error('Polygon zone requires at least 3 valid coordinate vertices.');
      err.statusCode = 400;
      throw err;
    }
    coordinates = pts;
  } else {
    const c = rawCoords && typeof rawCoords === 'object' ? rawCoords : {};
    const lat = Number(c.lat);
    const lng = Number(c.lng);
    const radiusMeters = Math.max(50, Math.min(10000, Number(c.radius_meters || c.radiusMeters || 350)));
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      const err = new Error('Pin zone requires valid lat and lng coordinates.');
      err.statusCode = 400;
      throw err;
    }
    coordinates = { lat, lng, radius_meters: radiusMeters };
  }

  const rawVehicles = body.restricted_vehicles !== undefined
    ? body.restricted_vehicles
    : (existing?.restricted_vehicles || ['32ft SXL']);
  const restrictedVehicles = (Array.isArray(rawVehicles) ? rawVehicles : [])
    .map((v) => String(v).trim())
    .filter((v) => VEHICLE_TYPES.includes(v));
  if (restrictedVehicles.length === 0) {
    const err = new Error('Select at least one restricted vehicle type.');
    err.statusCode = 400;
    throw err;
  }

  let bypassWaypoint = existing?.bypass_waypoint || null;
  if (body.bypass_waypoint !== undefined) {
    if (!body.bypass_waypoint) {
      bypassWaypoint = null;
    } else {
      const bLat = Number(body.bypass_waypoint.lat);
      const bLng = Number(body.bypass_waypoint.lng);
      if (Number.isFinite(bLat) && Number.isFinite(bLng) && (bLat !== 0 || bLng !== 0)) {
        bypassWaypoint = {
          lat: bLat,
          lng: bLng,
          label: String(body.bypass_waypoint.label || 'Bypass Waypoint').trim(),
        };
      } else {
        bypassWaypoint = null;
      }
    }
  }

  const now = new Date().toISOString();
  return {
    id: existing?.id || `nez_${crypto.randomBytes(6).toString('hex')}`,
    name,
    zone_type: zoneType,
    coordinates,
    restricted_vehicles: restrictedVehicles,
    restriction_timing: String(body.restriction_timing ?? existing?.restriction_timing ?? '24/7 Permanent').trim(),
    reason: String(body.reason ?? existing?.reason ?? 'Heavy Vehicle Ban').trim(),
    bypass_waypoint: bypassWaypoint,
    is_active: body.is_active !== undefined ? Boolean(body.is_active) : (existing?.is_active ?? true),
    created: existing?.created || now,
    updated: now,
  };
}

export async function listNoEntryZones({ vehicleType = '' } = {}) {
  const all = await readAllRaw();
  const v = String(vehicleType || '').trim();
  if (!v) return all;
  return all.filter((z) => z.is_active !== false && Array.isArray(z.restricted_vehicles) && z.restricted_vehicles.includes(v));
}

export async function createNoEntryZone(body = {}) {
  const all = await readAllRaw();
  const item = normalizeZoneInput(body, null);
  all.unshift(item);
  await writeAllRaw(all);
  return item;
}

export async function updateNoEntryZone(id, body = {}) {
  const all = await readAllRaw();
  const idx = all.findIndex((z) => String(z.id) === String(id));
  if (idx < 0) {
    const err = new Error('No-Entry zone not found.');
    err.statusCode = 404;
    throw err;
  }
  const updated = normalizeZoneInput(body, all[idx]);
  all[idx] = updated;
  await writeAllRaw(all);
  return updated;
}

export async function deleteNoEntryZone(id) {
  const all = await readAllRaw();
  const next = all.filter((z) => String(z.id) !== String(id));
  if (next.length === all.length) {
    const err = new Error('No-Entry zone not found.');
    err.statusCode = 404;
    throw err;
  }
  await writeAllRaw(next);
  return { deleted: true, id };
}
