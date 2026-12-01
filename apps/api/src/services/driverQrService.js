/**
 * driverQrService.js (77. Cryptographically Signed Driver ID QR Verification)
 * ─────────────────────────────────────────────────────────────────────────────
 * Eliminates hardcoded demo arrays and query-param spoofing.
 * Mints HMAC-SHA256 signed QR verification tokens bound to employee ID and
 * mutable `token_version` so revoked/lost ID cards fail instantly.
 */

import crypto from 'node:crypto';
import pb from '../utils/pocketbaseClient.js';
import getWorkforceDb from './supabaseWorkforceClient.js';
import * as auditService from './auditService.js';

function getSigningSecret() {
  return String(
    process.env.DRIVER_QR_SECRET
    || process.env.JWT_SECRET
    || process.env.SUPABASE_SERVICE_ROLE_KEY
    || 'jbc-driver-qr-signing-key-2026-default'
  );
}

export function computeQrSignature(employeeId, version = 1) {
  const hmac = crypto.createHmac('sha256', getSigningSecret());
  hmac.update(`${String(employeeId).trim()}|v${Number(version) || 1}`);
  return hmac.digest('hex').slice(0, 24);
}

export function verifySignatureTimingSafe(expectedSig, providedSig) {
  if (!expectedSig || !providedSig) return false;
  const a = Buffer.from(String(expectedSig), 'utf8');
  const b = Buffer.from(String(providedSig).trim(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function resolveEmployeeByIdOrCode(identifier) {
  const clean = String(identifier || '').trim();
  if (!clean) return null;
  try {
    return await pb.collection('employees').getOne(clean, { $autoCancel: false });
  } catch (_) {}
  try {
    const safe = clean.replace(/"/g, '\\"');
    return await pb.collection('employees').getFirstListItem(
      `employee_number = "${safe}" || employee_code = "${safe}" || code = "${safe}" || emp_id = "${safe}"`,
      { $autoCancel: false }
    );
  } catch (_) {}
  return null;
}

export async function mintDriverQrPayload(employeeId, actor = {}) {
  const emp = await resolveEmployeeByIdOrCode(employeeId);
  if (!emp) {
    throw Object.assign(new Error('Driver / Employee record not found.'), { status: 404 });
  }

  let version = 1;
  const db = getWorkforceDb();
  if (db.isConfigured()) {
    const existing = await db.select('driver_qr_tokens', {
      select: '*',
      pb_employee_id: `eq.${emp.id}`,
      limit: '1',
    }).catch(() => []);
    if (Array.isArray(existing) && existing.length > 0) {
      version = Number(existing[0].token_version || 1);
      if (existing[0].is_revoked) {
        version += 1;
        await db.update('driver_qr_tokens', { id: `eq.${existing[0].id}` }, {
          token_version: version,
          is_revoked: false,
          revoked_reason: '',
          updated_by: actor.name || 'HR',
        });
      }
    } else {
      await db.upsert('driver_qr_tokens', {
        pb_employee_id: emp.id,
        employee_code: emp.employee_code || emp.code || emp.id,
        token_version: 1,
        is_revoked: false,
        updated_by: actor.name || 'HR',
      }, 'pb_employee_id').catch(() => {});
    }
  }

  const sig = computeQrSignature(emp.id, version);
  const baseUrl = String(process.env.PUBLIC_PORTAL_URL || 'https://www.jaibhavanicargo.com').replace(/\/+$/, '');
  const verifyUrl = `${baseUrl}/verify-employee/${encodeURIComponent(emp.id)}?v=${version}&sig=${sig}`;

  return {
    employee_id: emp.id,
    employee_code: emp.employee_code || emp.code || emp.id,
    token_version: version,
    signature: sig,
    verify_url: verifyUrl,
  };
}

export async function rotateOrRevokeDriverQr(employeeId, { revokeOnly = false, reason = 'ID Card replaced / revoked' }, actor = {}) {
  const emp = await resolveEmployeeByIdOrCode(employeeId);
  if (!emp) throw Object.assign(new Error('Driver record not found.'), { status: 404 });

  const db = getWorkforceDb();
  if (!db.isConfigured()) throw Object.assign(new Error('Supabase DB unavailable.'), { status: 503 });

  const existing = await db.select('driver_qr_tokens', {
    select: '*',
    pb_employee_id: `eq.${emp.id}`,
    limit: '1',
  }).catch(() => []);

  const nextVer = (Number(existing?.[0]?.token_version) || 1) + 1;
  await db.upsert('driver_qr_tokens', {
    pb_employee_id: emp.id,
    employee_code: emp.employee_code || emp.code || emp.id,
    token_version: nextVer,
    is_revoked: Boolean(revokeOnly),
    revoked_reason: revokeOnly ? reason : '',
    updated_by: actor.name || 'Admin',
  }, 'pb_employee_id');

  auditService.ingestEvent({
    module: 'SECURITY_QR',
    entity_type: 'driver_qr_tokens',
    entity_id: emp.id,
    action: revokeOnly ? 'DRIVER_QR_REVOKED' : 'DRIVER_QR_ROTATED',
    outcome: 'SUCCESS',
    severity: 'HIGH',
    details: { reason, nextVer, actor: actor.name || 'Admin' },
  });

  if (revokeOnly) return { revoked: true, employee_id: emp.id, token_version: nextVer };
  return mintDriverQrPayload(emp.id, actor);
}

/**
 * Public verification dossier endpoint backing `/verify-employee/:id`.
 * Never trusts query-string names or status text; strictly authenticates signature + live DB state.
 */
export async function verifyDriverPublic(identifier, { sig = '', version = '' } = {}) {
  const emp = await resolveEmployeeByIdOrCode(identifier);
  if (!emp) {
    return {
      verified: false,
      badge_state: 'INVALID',
      reason: 'No registered driver or staff profile matched this ID.',
    };
  }

  const db = getWorkforceDb();
  let tokenMeta = null;
  if (db.isConfigured()) {
    const rows = await db.select('driver_qr_tokens', {
      select: '*',
      pb_employee_id: `eq.${emp.id}`,
      limit: '1',
    }).catch(() => []);
    tokenMeta = rows?.[0] || null;
  }

  const expectedVersion = Number(tokenMeta?.token_version || 1);
  if (tokenMeta?.is_revoked) {
    return {
      verified: false,
      badge_state: 'REVOKED',
      reason: tokenMeta.revoked_reason || 'This ID card has been revoked by HR/Operations.',
      employee: { id: emp.id, name: emp.name || emp.full_name, code: emp.employee_code || emp.code || emp.id },
    };
  }

  // Enforce cryptographic signature if provided (or require it whenever signed QR flow is used)
  const suppliedVersion = Number(version || expectedVersion);
  const expectedSig = computeQrSignature(emp.id, expectedVersion);
  const signatureProvided = Boolean(sig && String(sig).trim().length > 0);
  const signatureValid = signatureProvided && suppliedVersion === expectedVersion && verifySignatureTimingSafe(expectedSig, sig);

  if (signatureProvided && !signatureValid) {
    return {
      verified: false,
      badge_state: 'TAMPERED_OR_SUPERSEDED',
      reason: 'QR cryptographic signature mismatch or superseded card version. Request current ID card.',
      employee: { id: emp.id, name: emp.name || emp.full_name, code: emp.employee_code || emp.code || emp.id },
    };
  }

  const empStatusRaw = String(emp.active_status || emp.status || 'active').toLowerCase();
  const isTerminated = ['terminated', 'relieved', 'resigned', 'inactive', 'suspended'].includes(empStatusRaw);

  // Live assigned truck, active trip, DL expiry, and custody keys
  const [assignedTruck, activeTrips, docs, keys] = await Promise.all([
    emp.assigned_truck
      ? pb.collection('trucks').getOne(emp.assigned_truck, { $autoCancel: false }).catch(() => null)
      : Promise.resolve(null),
    pb.collection('trip_logs').getList(1, 3, {
      filter: `driver_id = "${emp.id}" && (trip_status = "Dispatched" || trip_status = "In Transit")`,
      sort: '-date',
      $autoCancel: false,
    }).catch(() => ({ items: [] })),
    pb.collection('employee_documents').getFullList({
      filter: `employee_id = "${emp.id}"`,
      $autoCancel: false,
    }).catch(() => []),
    db.isConfigured()
      ? db.select('vehicle_keys', { select: 'key_code,truck_number,key_type,status', custodian_id: `eq.${emp.id}`, status: 'eq.issued' }).catch(() => [])
      : Promise.resolve([]),
  ]);

  const dlDoc = (docs || []).find((d) => String(d.doc_type || d.document_type || '').toLowerCase().includes('licen'));
  const dlExpiry = dlDoc?.expiry_date || emp.dl_expiry || emp.license_expiry || '';
  const dlDaysLeft = dlExpiry
    ? Math.round((new Date(`${String(dlExpiry).split('T')[0]}T23:59:59Z`).getTime() - Date.now()) / 86400000)
    : null;

  if (db.isConfigured()) {
    const nextCount = Number(tokenMeta?.verification_count || 0) + 1;
    await db.upsert('driver_qr_tokens', {
      pb_employee_id: emp.id,
      employee_code: emp.employee_code || emp.code || emp.id,
      token_version: expectedVersion,
      is_revoked: false,
      last_verified_at: new Date().toISOString(),
      verification_count: nextCount,
    }, 'pb_employee_id').catch(() => {});
  }

  const activeTrip = activeTrips?.items?.[0] || null;
  const dlExpired = dlDaysLeft !== null && dlDaysLeft < 0;

  return {
    verified: !isTerminated && signatureValid,
    cryptographically_signed: signatureValid,
    badge_state: isTerminated ? 'REVOKED_EXITED' : (signatureValid ? (dlExpired ? 'VALID_WITH_DL_WARNING' : 'VERIFIED_ACTIVE') : 'UNVERIFIED_UNSIGNED_LOOKUP'),
    verified_at: new Date().toISOString(),
    employee: {
      id: emp.id,
      name: emp.name || emp.full_name || 'Staff Member',
      employee_code: emp.employee_code || emp.code || emp.id,
      role: emp.role || emp.designation || 'Heavy Commercial Driver',
      department: emp.department || 'Fleet Operations',
      active_status: emp.active_status || 'active',
      blood_group: emp.blood_group || '',
      phone_masked: emp.phone ? `XXXXXX${String(emp.phone).slice(-4)}` : '',
      photo_url: emp.photo_url || emp.avatar || '',
    },
    driving_license: {
      number: dlDoc?.doc_number || emp.dl_number || emp.license_number || 'On File',
      expiry_date: dlExpiry ? String(dlExpiry).split('T')[0] : null,
      days_remaining: dlDaysLeft,
      status: dlDaysLeft === null ? 'UNKNOWN' : (dlDaysLeft < 0 ? 'EXPIRED' : dlDaysLeft <= 30 ? 'EXPIRING_SOON' : 'VALID'),
    },
    assigned_vehicle: assignedTruck ? {
      id: assignedTruck.id,
      truck_number: assignedTruck.truck_number || assignedTruck.registration_number,
      vehicle_type: assignedTruck.vehicle_type || assignedTruck.truck_type || '',
    } : null,
    active_trip: activeTrip ? {
      id: activeTrip.id,
      trip_id: activeTrip.trip_id,
      route: activeTrip.route || `${activeTrip.origin || ''} -> ${activeTrip.destination || ''}`,
      status: activeTrip.trip_status,
      truck_number: activeTrip.truck_number,
    } : null,
    held_vehicle_keys: keys || [],
  };
}
