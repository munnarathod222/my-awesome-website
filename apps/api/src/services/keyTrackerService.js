import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pb from '../utils/pocketbaseClient.js';
import getWorkforceDb from './supabaseWorkforceClient.js';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_FILE = path.resolve(__dirname, '../../../../data/key_tracker_store.json');

export const VALID_KEY_CATEGORIES = new Set([
  'PRIMARY_IGNITION',
  'SPARE_IGNITION',
  'DIESEL_TANK',
  'CONTAINER_LOCK',
  'WAREHOUSE_LOCK',
  'OFFICE_VAULT',
]);

export const VALID_CUSTODY_STATUSES = new Set([
  'IN_KEY_BOX',
  'IN_COMPANY_VAULT',
  'WITH_STAFF',
  'MISSING',
]);

function readLocal() {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const d = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      if (d && Array.isArray(d.keys)) return { keys: d.keys, logs: Array.isArray(d.logs) ? d.logs : [] };
    }
  } catch (_) {}
  return { keys: [], logs: [] };
}

function writeLocal(store) {
  try {
    const dir = path.dirname(STORE_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch (_) {}
}

let pbReady = false;
async function ensurePbCollections() {
  if (pbReady) return true;
  try {
    await pb.collections.getOne('keys_inventory', { $autoCancel: false }).catch(async () => {
      await pb.collections.create({
        name: 'keys_inventory',
        type: 'base',
        fields: [
          { name: 'key_id', type: 'text', required: true },
          { name: 'truck_id', type: 'text', required: false },
          { name: 'custody_status', type: 'text', required: false },
          { name: 'payload', type: 'json', required: false },
        ],
      }, { $autoCancel: false });
    });
    await pb.collections.getOne('key_handover_logs', { $autoCancel: false }).catch(async () => {
      await pb.collections.create({
        name: 'key_handover_logs',
        type: 'base',
        fields: [
          { name: 'log_id', type: 'text', required: true },
          { name: 'key_id', type: 'text', required: true },
          { name: 'payload', type: 'json', required: false },
        ],
      }, { $autoCancel: false });
    });
    pbReady = true;
    return true;
  } catch (e) {
    logger.warn('[KeyTracker] PB collection init warning:', e.message);
    return false;
  }
}

async function listKeysRaw() {
  try {
    const db = getWorkforceDb();
    if (db.isConfigured()) {
      const rows = await db.select('keys_inventory', { select: '*', order: 'created_at.asc', limit: '1000' });
      if (Array.isArray(rows)) return rows;
    }
  } catch (_) {}

  if (await ensurePbCollections()) {
    try {
      const recs = await pb.collection('keys_inventory').getFullList({ sort: 'created', $autoCancel: false });
      const list = (recs || []).map((r) => {
        const p = typeof r.payload === 'string' ? JSON.parse(r.payload) : (r.payload || {});
        return { ...p, id: p.id || r.key_id || r.id };
      });
      if (list.length > 0) return list;
    } catch (_) {}
  }
  return readLocal().keys;
}

async function listLogsRaw(keyId = '') {
  try {
    const db = getWorkforceDb();
    if (db.isConfigured()) {
      const q = keyId ? { key_id: `eq.${keyId}`, order: 'created_at.desc', limit: '200' } : { order: 'created_at.desc', limit: '300' };
      const rows = await db.select('key_handover_logs', { select: '*', ...q });
      if (Array.isArray(rows)) return rows;
    }
  } catch (_) {}

  if (await ensurePbCollections()) {
    try {
      const opts = { sort: '-created', $autoCancel: false };
      if (keyId) opts.filter = `key_id="${String(keyId).replace(/"/g, '')}"`;
      const recs = await pb.collection('key_handover_logs').getFullList(opts);
      const list = (recs || [])
        .map((r) => (typeof r.payload === 'string' ? JSON.parse(r.payload) : (r.payload || {})))
        .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
      if (list.length > 0) return list;
    } catch (_) {}
  }
  const logs = readLocal().logs;
  return (keyId ? logs.filter((l) => l.key_id === keyId) : logs)
    .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
}

async function saveKeyRecord(keyObj, isNew = false) {
  try {
    const db = getWorkforceDb();
    if (db.isConfigured()) {
      if (isNew) await db.insert('keys_inventory', keyObj);
      else await db.update('keys_inventory', { id: `eq.${keyObj.id}` }, keyObj);
    }
  } catch (_) {}

  if (await ensurePbCollections()) {
    try {
      const found = await pb.collection('keys_inventory').getList(1, 1, {
        filter: `key_id="${String(keyObj.id).replace(/"/g, '')}"`,
        $autoCancel: false,
      }).catch(() => null);
      const body = {
        key_id: keyObj.id,
        truck_id: keyObj.truck_id || '',
        custody_status: keyObj.custody_status,
        payload: keyObj,
      };
      if (found?.items?.length) {
        await pb.collection('keys_inventory').update(found.items[0].id, body, { $autoCancel: false });
      } else {
        await pb.collection('keys_inventory').create(body, { $autoCancel: false });
      }
    } catch (_) {}
  }

  const store = readLocal();
  const idx = store.keys.findIndex((k) => k.id === keyObj.id);
  if (idx >= 0) store.keys[idx] = keyObj;
  else store.keys.push(keyObj);
  writeLocal(store);
  return keyObj;
}

async function appendHandoverLog({ keyId, fromHolder, toHolder, employeeId = null, purpose = 'Custody Transfer', notes = '', loggedBy = 'Operations' }) {
  const log = {
    id: crypto.randomUUID(),
    key_id: keyId,
    from_holder: fromHolder,
    to_holder: toHolder,
    employee_id: employeeId || null,
    purpose: String(purpose || 'Custody Transfer').trim(),
    notes: String(notes || '').trim(),
    logged_by: String(loggedBy || 'Operations').trim(),
    created_at: new Date().toISOString(),
  };

  try {
    const db = getWorkforceDb();
    if (db.isConfigured()) await db.insert('key_handover_logs', log);
  } catch (_) {}

  if (await ensurePbCollections()) {
    try {
      await pb.collection('key_handover_logs').create({
        log_id: log.id,
        key_id: log.key_id,
        payload: log,
      }, { $autoCancel: false });
    } catch (_) {}
  }

  const store = readLocal();
  store.logs.unshift(log);
  writeLocal(store);
  return log;
}

function defaultHolderLabel(status) {
  if (status === 'IN_COMPANY_VAULT') return 'Company Vault';
  if (status === 'IN_KEY_BOX') return 'Office Key Box';
  if (status === 'MISSING') return 'Missing / Lost';
  return 'Staff';
}

export async function getKeyTrackerDashboard() {
  const [keys, trucks, employees] = await Promise.all([
    listKeysRaw(),
    pb.collection('trucks').getFullList({ sort: 'truck_number', $autoCancel: false }).catch(() => []),
    pb.collection('employees').getFullList({ sort: 'name', $autoCancel: false }).catch(() => []),
  ]);

  const activeStaff = (employees || [])
    .filter((e) => !e.deleted_at && !['terminated', 'abscond', 'left'].includes(String(e.active_status || e.employment_status || 'active').toLowerCase()))
    .map((e) => ({
      id: e.id,
      name: e.full_name || e.name || 'Staff',
      role: e.role || e.designation || 'Driver',
      phone: e.phone || e.phone_number || '',
      employee_code: e.employee_code || '',
    }));

  const activeKeys = keys.filter((k) => k.is_available !== false);
  const inBoxOrVault = activeKeys.filter((k) => ['IN_KEY_BOX', 'IN_COMPANY_VAULT'].includes(k.custody_status)).length;
  const withStaff = activeKeys.filter((k) => k.custody_status === 'WITH_STAFF').length;

  // Group by truck / facility
  const truckSummaries = {};
  for (const tr of trucks || []) {
    const tNo = tr.truck_number || tr.registration_number || tr.name || tr.id;
    const tKeys = keys.filter((k) => k.truck_id === tr.id || (k.truck_number && k.truck_number === tNo));
    const availKeys = tKeys.filter((k) => k.is_available !== false);
    const hasSpare = availKeys.some((k) => k.key_category === 'SPARE_IGNITION' && k.custody_status !== 'MISSING');
    const primary = availKeys.find((k) => k.key_category === 'PRIMARY_IGNITION');
    const spare = availKeys.find((k) => k.key_category === 'SPARE_IGNITION');
    const missingCount = availKeys.filter((k) => k.custody_status === 'MISSING').length;

    let badgeText = 'No Keys Configured';
    if (availKeys.length > 0) {
      const pHolder = primary ? (primary.current_holder_name || defaultHolderLabel(primary.custody_status)) : '—';
      const sHolder = spare ? (spare.custody_status === 'IN_COMPANY_VAULT' ? 'Vault' : spare.custody_status === 'IN_KEY_BOX' ? 'Key Box' : (spare.current_holder_name || spare.custody_status)) : 'No Spare';
      badgeText = `Primary: ${pHolder} • Spare: ${sHolder}`;
    }

    truckSummaries[tr.id] = {
      truck_id: tr.id,
      truck_number: tNo,
      totalConfigured: availKeys.length,
      hasFullSet: availKeys.length > 0 && hasSpare && missingCount === 0,
      missingSpare: availKeys.length > 0 && !hasSpare,
      badgeText,
    };
  }

  const trucksMissingSpareOrLost = Object.values(truckSummaries).filter((s) => s.missingSpare).length
    + activeKeys.filter((k) => k.custody_status === 'MISSING').length;

  return {
    kpis: {
      totalActiveKeys: activeKeys.length,
      inBoxOrVault,
      withStaff,
      missingOrNoSpare: trucksMissingSpareOrLost,
    },
    keys,
    trucks: (trucks || []).map((t) => ({ id: t.id, truck_number: t.truck_number || t.registration_number || t.name, model: t.model || t.vehicle_type || '' })),
    truckSummaries,
    activeStaff,
  };
}

export async function configureKeySet(payload = {}) {
  const truckId = payload.truck_id || null;
  const truckNumber = String(payload.truck_number || '').trim().toUpperCase();
  const facilityName = payload.facility_name ? String(payload.facility_name).trim() : null;
  const loggedBy = String(payload.logged_by || 'Operations').trim();
  const items = Array.isArray(payload.items) ? payload.items : [];

  if (!truckId && !facilityName) {
    const err = new Error('Either truck_id or facility_name is required.');
    err.statusCode = 400;
    throw err;
  }

  const existingAll = await listKeysRaw();
  const now = new Date().toISOString();
  const saved = [];

  for (const item of items) {
    const cat = VALID_KEY_CATEGORIES.has(String(item.key_category || '').toUpperCase())
      ? String(item.key_category).toUpperCase()
      : 'PRIMARY_IGNITION';
    const tagCode = String(item.key_tag_code || '').trim().toUpperCase() || `KEY-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const isAvail = item.is_available !== false;
    const status = !isAvail
      ? 'MISSING'
      : (VALID_CUSTODY_STATUSES.has(String(item.custody_status || '').toUpperCase()) ? String(item.custody_status).toUpperCase() : 'IN_KEY_BOX');

    const holderName = status === 'WITH_STAFF'
      ? String(item.current_holder_name || 'Assigned Driver').trim()
      : defaultHolderLabel(status);

    const match = existingAll.find((k) =>
      (item.id && k.id === item.id) ||
      (k.key_tag_code === tagCode) ||
      (truckId && k.truck_id === truckId && k.key_category === cat && k.label === String(item.label || ''))
    );

    const keyObj = {
      id: match?.id || crypto.randomUUID(),
      key_tag_code: tagCode,
      label: String(item.label || cat.replace(/_/g, ' ')).trim(),
      key_category: cat,
      truck_id: truckId,
      truck_number: truckNumber,
      facility_name: facilityName,
      is_available: isAvail,
      custody_status: status,
      current_holder_id: status === 'WITH_STAFF' ? (item.current_holder_id || null) : null,
      current_holder_name: holderName,
      handed_over_at: status === 'WITH_STAFF' ? (match?.handed_over_at || now) : null,
      purpose: String(item.purpose || 'Initial Key Configuration').trim(),
      created_at: match?.created_at || now,
      updated_at: now,
    };

    await saveKeyRecord(keyObj, !match);
    if (!match) {
      await appendHandoverLog({
        keyId: keyObj.id,
        fromHolder: 'New Registration',
        toHolder: holderName,
        employeeId: keyObj.current_holder_id,
        purpose: keyObj.purpose,
        notes: isAvail ? `Configured ${keyObj.label} (${keyObj.key_tag_code})` : `Marked unavailable / not received`,
        loggedBy,
      });
    }
    saved.push(keyObj);
  }

  return saved;
}

export async function handoverKey(id, { to_holder_id = null, to_holder_name = '', purpose = 'Trip Dispatch', notes = '', logged_by = 'Operations', mark_missing = false } = {}) {
  const keys = await listKeysRaw();
  const key = keys.find((k) => k.id === id);
  if (!key) {
    const err = new Error('Key not found.');
    err.statusCode = 404;
    throw err;
  }

  const fromHolder = key.current_holder_name || defaultHolderLabel(key.custody_status);
  const nextStatus = mark_missing ? 'MISSING' : 'WITH_STAFF';
  const toHolder = mark_missing ? 'Missing / Lost' : (String(to_holder_name || '').trim() || 'Assigned Staff');
  const now = new Date().toISOString();

  const updated = {
    ...key,
    is_available: mark_missing ? false : true,
    custody_status: nextStatus,
    current_holder_id: mark_missing ? null : (to_holder_id || null),
    current_holder_name: toHolder,
    handed_over_at: now,
    purpose: String(purpose || 'Trip Dispatch').trim(),
    updated_at: now,
  };

  await saveKeyRecord(updated, false);
  const log = await appendHandoverLog({
    keyId: updated.id,
    fromHolder,
    toHolder,
    employeeId: updated.current_holder_id,
    purpose: updated.purpose,
    notes,
    loggedBy: logged_by,
  });

  return { key: updated, log };
}

export async function returnKey(id, { custody_status = 'IN_KEY_BOX', notes = '', logged_by = 'Operations' } = {}) {
  const keys = await listKeysRaw();
  const key = keys.find((k) => k.id === id);
  if (!key) {
    const err = new Error('Key not found.');
    err.statusCode = 404;
    throw err;
  }

  const targetStatus = custody_status === 'IN_COMPANY_VAULT' ? 'IN_COMPANY_VAULT' : 'IN_KEY_BOX';
  const fromHolder = key.current_holder_name || defaultHolderLabel(key.custody_status);
  const toHolder = defaultHolderLabel(targetStatus);
  const now = new Date().toISOString();

  const updated = {
    ...key,
    is_available: true,
    custody_status: targetStatus,
    current_holder_id: null,
    current_holder_name: toHolder,
    handed_over_at: null,
    purpose: 'Returned to Custody',
    updated_at: now,
  };

  await saveKeyRecord(updated, false);
  const log = await appendHandoverLog({
    keyId: updated.id,
    fromHolder,
    toHolder,
    purpose: 'Key Returned',
    notes,
    loggedBy: logged_by,
  });

  return { key: updated, log };
}

export async function getKeyHistory(id) {
  return listLogsRaw(id);
}
