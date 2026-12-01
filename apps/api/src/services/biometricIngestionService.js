/**
 * biometricIngestionService.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Hardware-Agnostic Biometric Device Integration Layer:
 *  - Supports ZKTeco ADMS / Push Protocol (/iclock/cdata)
 *  - Supports Vendor REST / Webhook Push (BioTime, ZKBioSecurity, eSSL, etc.)
 *  - Supports Offline-Resilient Local LAN Connector batch sync
 *  - Prevents duplicates via deterministic SHA-256 `dedup_hash`
 *  - Enforces raw `attendance_events` immutability
 *  - Keeps Test Simulator strictly isolated in `sandbox_attendance_events`
 */

import crypto from 'node:crypto';
import getWorkforceDb from './supabaseWorkforceClient.js';
import { addDaysToDateStr, istDateTimeToDate, toIstDateStr } from './attendanceEngine.js';
import { recalculateEmployeeDay } from './workforceService.js';
import { recordWorkforceAudit } from './workforceAudit.js';

const VERIFY_MODE_MAP = {
  '0': 'PIN',
  '1': 'FINGERPRINT',
  '2': 'PIN',
  '3': 'PIN',
  '4': 'CARD',
  '15': 'FACE',
  '25': 'PALM',
  FACE: 'FACE',
  FINGERPRINT: 'FINGERPRINT',
  FP: 'FINGERPRINT',
  CARD: 'CARD',
  RFID: 'CARD',
  PIN: 'PIN',
  PASSWORD: 'PIN',
  PALM: 'PALM',
};

const PUNCH_TYPE_MAP = {
  '0': 'IN',
  '1': 'OUT',
  '2': 'BREAK_OUT',
  '3': 'BREAK_IN',
  '4': 'OT_IN',
  '5': 'OT_OUT',
  IN: 'IN',
  CHECKIN: 'IN',
  CHECK_IN: 'IN',
  OUT: 'OUT',
  CHECKOUT: 'OUT',
  CHECK_OUT: 'OUT',
  BREAK_OUT: 'BREAK_OUT',
  BREAK_IN: 'BREAK_IN',
  OT_IN: 'OT_IN',
  OT_OUT: 'OT_OUT',
};

const deviceCommandQueues = new Map();

export function queueDeviceCommand(serialNumber, commandText) {
  const sn = String(serialNumber || '').trim();
  if (!sn || !commandText) return null;
  if (!deviceCommandQueues.has(sn)) deviceCommandQueues.set(sn, []);
  const cmdId = Date.now() % 1000000;
  const entry = { id: cmdId, command: String(commandText).trim(), queuedAt: new Date().toISOString() };
  deviceCommandQueues.get(sn).push(entry);
  return entry;
}

export function popNextDeviceCommand(serialNumber) {
  const sn = String(serialNumber || '').trim();
  const q = deviceCommandQueues.get(sn);
  if (!q || q.length === 0) return null;
  return q.shift();
}

export function hashDeviceSecret(secret) {
  return crypto.createHash('sha256').update(String(secret || '')).digest('hex');
}

export function verifyDeviceSecret(presentedSecret, storedHash) {
  if (!presentedSecret || !storedHash) return false;
  const candidate = hashDeviceSecret(presentedSecret);
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(String(storedHash), 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function sanitizeDevice(dev) {
  if (!dev) return null;
  const { api_secret_hash, ...safe } = dev;
  return { ...safe, has_api_secret: Boolean(api_secret_hash) };
}

export function normalizeVerifyMode(raw) {
  const key = String(raw ?? '').trim().toUpperCase();
  return VERIFY_MODE_MAP[key] || 'UNKNOWN';
}

export function normalizePunchType(raw) {
  const key = String(raw ?? '').trim().toUpperCase();
  return PUNCH_TYPE_MAP[key] || 'UNKNOWN';
}

/**
 * Converts a naive device timestamp (`YYYY-MM-DD HH:MM:SS`) into UTC ISO,
 * respecting Asia/Kolkata (or explicit timezone suffix if already ISO with offset).
 */
export function normalizeDeviceTimestamp(rawTs) {
  const str = String(rawTs || '').trim();
  if (!str) return null;
  // Already has explicit offset / Z
  if (/Z$|[+-]\d{2}:?\d{2}$/.test(str)) {
    const dt = new Date(str);
    return isNaN(dt.getTime()) ? null : dt;
  }
  const m = str.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2})?)$/);
  if (m) {
    return istDateTimeToDate(m[1], m[2].length === 5 ? `${m[2]}:00` : m[2]);
  }
  const fallback = new Date(str);
  return isNaN(fallback.getTime()) ? null : fallback;
}

export function computeDedupHash({ deviceSerial, biometricPin, punchTimeIso, externalEventId }) {
  const sn = String(deviceSerial || '').trim().toUpperCase();
  if (externalEventId) {
    return crypto.createHash('sha256').update(`${sn}|EXT|${String(externalEventId).trim()}`).digest('hex');
  }
  const epochSec = Math.floor(new Date(punchTimeIso).getTime() / 1000);
  const pin = String(biometricPin || '').trim();
  return crypto.createHash('sha256').update(`${sn}|${pin}|${epochSec}`).digest('hex');
}

export function parseAdmsAttLogText(rawText, deviceSerial) {
  if (!rawText || typeof rawText !== 'string') return [];
  const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const events = [];
  for (const line of lines) {
    // Support standard ZKTeco tab-separated `PIN \t Timestamp \t InOutStatus \t VerifyMode \t WorkCode`
    // or `ATTLOG PIN=...` variations gracefully
    const parts = line.split('\t').map(p => p.trim());
    if (parts.length < 2) continue;
    const pin = parts[0].replace(/^PIN=/i, '').trim();
    const punchDt = normalizeDeviceTimestamp(parts[1]);
    if (!pin || !punchDt) continue;

    // ZKTeco ADMS standard ATTLOG: col2 = Status (0=In,1=Out...), col3 = Verify (1=FP, 15=Face...)
    const punchType = normalizePunchType(parts[2] ?? 'UNKNOWN');
    const verifyMode = normalizeVerifyMode(parts[3] ?? 'UNKNOWN');
    const workCode = parts[4] || '';

    events.push({
      deviceSerial,
      biometricPin: pin,
      punchTime: punchDt.toISOString(),
      punchDateIst: toIstDateStr(punchDt),
      punchType,
      verifyMode,
      workCode,
      rawPayload: { rawLine: line, format: 'ADMS_ATTLOG' },
    });
  }
  return events;
}

export function parseWebhookEvents(body, deviceSerial) {
  const list = Array.isArray(body) ? body : Array.isArray(body?.events) ? body.events : [body];
  const parsed = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const pin = String(item.biometric_pin ?? item.pin ?? item.user_id ?? item.employee_code ?? '').trim();
    const punchDt = normalizeDeviceTimestamp(item.punch_time || item.timestamp || item.event_time || item.check_time);
    if (!pin || !punchDt) continue;
    parsed.push({
      deviceSerial,
      biometricPin: pin,
      punchTime: punchDt.toISOString(),
      punchDateIst: toIstDateStr(punchDt),
      punchType: normalizePunchType(item.punch_type ?? item.status ?? item.in_out ?? 'UNKNOWN'),
      verifyMode: normalizeVerifyMode(item.verify_mode ?? item.auth_mode ?? item.method ?? 'UNKNOWN'),
      workCode: String(item.work_code || ''),
      externalEventId: item.external_event_id || item.event_id || item.id ? String(item.external_event_id || item.event_id || item.id) : null,
      rawPayload: item,
    });
  }
  return parsed;
}

export async function findActiveDeviceBySerial(serialNumber) {
  const sn = String(serialNumber || '').trim();
  if (!sn) return null;
  const db = getWorkforceDb();
  const rows = await db.select('attendance_devices', {
    serial_number: `eq.${sn}`,
    is_active: 'eq.true',
    select: '*',
    limit: '1',
  });
  return rows?.[0] || null;
}

export async function recordDeviceHeartbeat(device, { status = 'online', syncStatus, errorMsg = '' } = {}) {
  if (!device?.id) return;
  const db = getWorkforceDb();
  const nowIso = new Date().toISOString();
  await db.update('attendance_devices', { id: `eq.${device.id}` }, {
    last_seen_at: nowIso,
    status,
    ...(syncStatus ? { last_sync_at: nowIso, last_sync_status: syncStatus, last_error: errorMsg } : {}),
  }).catch(() => {});
}

export async function ingestCanonicalPunches({ device, events = [], syncSource = 'ADMS' }) {
  const db = getWorkforceDb();
  if (!device?.serial_number) throw new Error('Registered biometric device is required');
  if (!Array.isArray(events) || events.length === 0) {
    await recordDeviceHeartbeat(device, { syncStatus: 'ok_empty' });
    return { accepted: 0, duplicates: 0, unmapped: 0, affectedEmployees: 0 };
  }

  // Load employees once to map biometric_pin (and employee_code fallback)
  const employees = await db.select('employees', {
    select: 'id,employee_code,biometric_pin,default_shift_id,employment_status',
  });
  const empByPin = new Map();
  const empByCode = new Map();
  for (const e of employees || []) {
    if (e.biometric_pin) empByPin.set(String(e.biometric_pin).trim(), e);
    if (e.employee_code) empByCode.set(String(e.employee_code).trim().toUpperCase(), e);
  }

  const candidateRows = [];
  const seenHashes = new Set();
  let batchDuplicates = 0;

  for (const ev of events) {
    const dedupHash = computeDedupHash({
      deviceSerial: device.serial_number,
      biometricPin: ev.biometricPin,
      punchTimeIso: ev.punchTime,
      externalEventId: ev.externalEventId,
    });
    if (seenHashes.has(dedupHash)) {
      batchDuplicates++;
      continue;
    }
    seenHashes.add(dedupHash);

    const matchedEmp =
      empByPin.get(String(ev.biometricPin).trim()) ||
      empByCode.get(String(ev.biometricPin).trim().toUpperCase()) ||
      null;

    candidateRows.push({
      device_id: device.id,
      device_serial: device.serial_number,
      employee_id: matchedEmp ? matchedEmp.id : null,
      biometric_pin: String(ev.biometricPin).trim(),
      punch_time: ev.punchTime,
      punch_date_ist: ev.punchDateIst || toIstDateStr(ev.punchTime),
      punch_type: ev.punchType || 'UNKNOWN',
      verify_mode: ev.verifyMode || 'UNKNOWN',
      work_code: ev.workCode || '',
      external_event_id: ev.externalEventId || null,
      dedup_hash: dedupHash,
      sync_source: syncSource,
      mapping_status: matchedEmp ? 'mapped' : 'unmapped_pin',
      raw_payload: ev.rawPayload || ev,
    });
  }

  // Check pre-existing hashes in DB for exact duplicate reporting
  const hashes = candidateRows.map(r => r.dedup_hash);
  let existingHashSet = new Set();
  if (hashes.length > 0) {
    const existingRows = await db.select('attendance_events', {
      dedup_hash: `in.(${hashes.join(',')})`,
      select: 'dedup_hash',
    }).catch(() => []);
    existingHashSet = new Set((existingRows || []).map(x => x.dedup_hash));
  }

  const newRows = candidateRows.filter(r => !existingHashSet.has(r.dedup_hash));
  const dbDuplicates = candidateRows.length - newRows.length;

  let insertedRows = [];
  if (newRows.length > 0) {
    insertedRows = await db.insertIgnoreDuplicates('attendance_events', newRows, 'dedup_hash');
  }

  const affectedEmpDates = new Map();
  let unmappedCount = 0;
  for (const row of newRows) {
    if (!row.employee_id) {
      unmappedCount++;
      continue;
    }
    const key = `${row.employee_id}|${row.punch_date_ist}`;
    affectedEmpDates.set(key, { employeeId: row.employee_id, date: row.punch_date_ist });
    // Also queue previous IST day in case punch closes an overnight shift
    const prevDate = addDaysToDateStr(row.punch_date_ist, -1);
    affectedEmpDates.set(`${row.employee_id}|${prevDate}`, { employeeId: row.employee_id, date: prevDate });
  }

  for (const item of affectedEmpDates.values()) {
    await recalculateEmployeeDay(item.employeeId, item.date).catch(() => {});
  }

  await recordDeviceHeartbeat(device, { syncStatus: `synced_${newRows.length}_dups_${batchDuplicates + dbDuplicates}` });

  return {
    accepted: Array.isArray(insertedRows) ? insertedRows.length : newRows.length,
    duplicates: batchDuplicates + dbDuplicates,
    unmapped: unmappedCount,
    affectedPairs: affectedEmpDates.size,
  };
}

export async function resolveUnmappedEvents({ employeeId, biometricPin, actor, ipAddress }) {
  const db = getWorkforceDb();
  const cleanPin = String(biometricPin || '').trim();
  if (!employeeId || !cleanPin) throw new Error('employeeId and biometricPin are required');

  const unmappedRows = await db.select('attendance_events', {
    biometric_pin: `eq.${cleanPin}`,
    mapping_status: 'eq.unmapped_pin',
    select: '*',
  });

  if (!unmappedRows?.length) return { resolved: 0 };

  await db.update('attendance_events', {
    biometric_pin: `eq.${cleanPin}`,
    mapping_status: 'eq.unmapped_pin',
  }, {
    employee_id: employeeId,
    mapping_status: 'mapped',
  });

  const dates = new Set(unmappedRows.map(r => r.punch_date_ist));
  for (const d of dates) {
    await recalculateEmployeeDay(employeeId, d).catch(() => {});
  }

  await recordWorkforceAudit({
    actor,
    action: 'RESOLVE_UNMAPPED_PIN',
    entityType: 'attendance_events',
    entityId: cleanPin,
    employeeId,
    afterState: { biometric_pin: cleanPin, resolved_events: unmappedRows.length },
    reason: `Mapped biometric PIN ${cleanPin} to employee`,
    ipAddress,
  });

  return { resolved: unmappedRows.length };
}

/**
 * ISOLATED TEST SANDBOX — writes strictly to `sandbox_attendance_events`.
 * Never touches `attendance_events`, `daily_attendance`, or `payroll_attendance`.
 */
export async function simulateSandboxPunch({ deviceSerial = 'SIM-ZK-001', biometricPin, employeeId = null, punchTime, punchType = 'IN', verifyMode = 'FACE', actor }) {
  const db = getWorkforceDb();
  const dt = normalizeDeviceTimestamp(punchTime || new Date().toISOString()) || new Date();
  const inserted = await db.insert('sandbox_attendance_events', {
    device_serial: String(deviceSerial || 'SIM-ZK-001'),
    biometric_pin: String(biometricPin || '9999'),
    employee_id: employeeId || null,
    punch_time: dt.toISOString(),
    punch_date_ist: toIstDateStr(dt),
    punch_type: normalizePunchType(punchType),
    verify_mode: normalizeVerifyMode(verifyMode),
    is_simulated: true,
    simulated_by: String(actor?.userId || actor?.fullName || 'admin'),
    raw_payload: { warning: 'SANDBOX_SIMULATED_EVENT_NOT_REAL_ATTENDANCE', punchType, verifyMode },
  });
  return Array.isArray(inserted) ? inserted[0] : inserted;
}
