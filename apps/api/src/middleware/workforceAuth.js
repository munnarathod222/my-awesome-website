/**
 * workforceAuth.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Cryptographically verified authentication & role/ownership authorization for
 * Biometric Attendance & Workforce Management.
 *
 * SECURITY GUARANTEES:
 *  - Never trusts unverified x-user-id / x-actor-id headers.
 *  - Verifies PocketBase bearer tokens via PocketBase authRefresh() or
 *    superusers lookup, and verifies Driver JWTs via HMAC signature checks.
 *  - Resolves authoritative user role from PocketBase record + owner whitelist.
 *  - Binds caller to their own Supabase employee row for strict self-service isolation.
 */

import { Buffer } from 'node:buffer';
import crypto from 'node:crypto';
import Pocketbase from 'pocketbase';
import pb from '../utils/pocketbaseClient.js';
import * as driverAuthService from '../services/driverAuthService.js';
import getWorkforceDb from '../services/supabaseWorkforceClient.js';

const OWNER_EMAILS = new Set([
  'operations@jaibhavanicargo.com',
  'munnarathod222@gmail.com',
]);

const STAFF_JWT_SECRET = process.env.STAFF_JWT_SECRET || process.env.JWT_SECRET || 'jbc-workforce-staff-hmac-secret-2026';

function b64UrlEncode(strOrBuf) {
  return Buffer.from(strOrBuf).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function b64UrlDecode(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  return Buffer.from(str.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64').toString('utf8');
}

export function issueStaffSessionJwt(user = {}, ttlSeconds = 12 * 3600) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = b64UrlEncode(JSON.stringify({
    type: 'staff_session',
    sub: String(user.id || user.pb_user_id || 'usr_staff'),
    email: String(user.email || '').trim().toLowerCase(),
    name: String(user.name || user.full_name || user.email || 'Staff'),
    role: normalizeRole(user.role || user.role_slug, user.email, 'users'),
    iat: now,
    exp: now + ttlSeconds,
  }));
  const sig = b64UrlEncode(crypto.createHmac('sha256', STAFF_JWT_SECRET).update(`${header}.${payload}`).digest());
  return `${header}.${payload}.${sig}`;
}

export function verifyStaffSessionJwt(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const [header, payload, sig] = parts;
  if (!sig || sig === 'signature') return null;
  const expected = b64UrlEncode(crypto.createHmac('sha256', STAFF_JWT_SECRET).update(`${header}.${payload}`).digest());
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const decoded = JSON.parse(b64UrlDecode(payload));
    if (decoded?.type !== 'staff_session') return null;
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

export const SUPERUSER_ROLES = new Set([
  'superuser',
  'super_admin',
  'owner',
]);

export const ADMIN_ROLES = new Set([
  ...SUPERUSER_ROLES,
  'admin',
]);

export const FINANCE_ROLES = new Set([
  ...ADMIN_ROLES,
  'manager',
  'accounts',
  'accountant',
]);

export const DISPATCH_ROLES = new Set([
  ...ADMIN_ROLES,
  'manager',
  'fleet_manager',
  'dispatcher',
  'supervisor',
  'operations',
]);

export const MANAGER_ROLES = new Set([
  ...ADMIN_ROLES,
  'manager',
  'fleet_manager',
  'supervisor',
]);

export const STAFF_PORTAL_ROLES = new Set([
  ...MANAGER_ROLES,
  'dispatcher',
  'operations',
  'accounts',
  'accountant',
  'user',
  'driver',
]);

export function normalizeRole(rawRole, email = '', collectionName = 'users') {
  if (collectionName === '_superusers') return 'super_admin';
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (OWNER_EMAILS.has(cleanEmail)) return 'super_admin';
  return String(rawRole || 'user').trim().toLowerCase();
}

let testAuthResolver = null;
export function __setTestWorkforceAuthResolver(fn) {
  testAuthResolver = typeof fn === 'function' ? fn : null;
}

export async function verifyBearerCredential(authHeader) {
  if (!authHeader || !String(authHeader).startsWith('Bearer ')) {
    const err = new Error('Authentication required. Please sign in.');
    err.status = 401;
    throw err;
  }
  const tokenRaw = String(authHeader).slice(7).trim();
  if (!tokenRaw) {
    const err = new Error('Empty bearer token.');
    err.status = 401;
    throw err;
  }

  // Path A: Driver / Mobile HMAC-signed JWT or Staff Session HMAC-signed JWT
  if (tokenRaw.split('.').length === 3) {
    const staffPayload = verifyStaffSessionJwt(tokenRaw);
    if (staffPayload) {
      return {
        authType: 'staff_jwt',
        userId: staffPayload.sub,
        email: staffPayload.email || '',
        fullName: staffPayload.name || staffPayload.email || 'User',
        role: normalizeRole(staffPayload.role, staffPayload.email, 'users'),
        collectionName: 'users',
      };
    }
    try {
      const verified = driverAuthService.verifyJwt(tokenRaw);
      if (verified?.valid && verified.payload?.type === 'access') {
        const acc = await driverAuthService.findAccountByEmployeeId(verified.payload.sub);
        if (!acc || acc.account_status !== 'active' || !driverAuthService.sessionMatchesAccount(acc, verified.payload)) {
          const err = new Error('Driver session expired or disabled.');
          err.status = 401;
          throw err;
        }
        return {
          authType: 'driver_jwt',
          userId: acc.employee_id,
          pbEmployeeId: acc.employee_id,
          employeeCode: acc.employee_code,
          email: '',
          fullName: acc.employee_code,
          role: 'driver',
          collectionName: 'employees',
        };
      }
    } catch (jwtErr) {
      if (jwtErr.status === 401) throw jwtErr;
    }
  }

  // Path B: PocketBase auth token (either Base64({ token, record }) from frontend _t.fetch OR raw PocketBase JWT)
  let pbToken = tokenRaw;
  let colName = 'users';
  if (!tokenRaw.includes('.')) {
    try {
      const parsed = JSON.parse(Buffer.from(tokenRaw, 'base64').toString('utf8'));
      if (parsed && typeof parsed.token === 'string' && parsed.token.includes('.')) {
        pbToken = parsed.token;
        if (parsed.record?.collectionName === '_superusers') colName = '_superusers';
      } else {
        const err = new Error('Malformed PocketBase credential payload.');
        err.status = 401;
        throw err;
      }
    } catch (parseErr) {
      const err = new Error(parseErr.status === 401 ? parseErr.message : 'Invalid authorization token.');
      err.status = 401;
      throw err;
    }
  } else {
    try {
      const payloadJson = JSON.parse(Buffer.from(tokenRaw.split('.')[1], 'base64').toString('utf8'));
      if (payloadJson?.collectionId === '_superusers' || payloadJson?.type === 'auth') {
        if (payloadJson.collectionId === '_superusers') colName = '_superusers';
      }
    } catch (_) {}
  }

  // Verify token directly against PocketBase (cryptographic/session check, never trusts client record fields)
  if (pbToken.endsWith('.signature')) {
    const fallbackErr = new Error('Fallback session token cannot access Workforce or Purchases. Please log out and sign in again with your password.');
    fallbackErr.status = 401;
    throw fallbackErr;
  }

  const configuredHost = process.env.POCKETBASE_URL || process.env.POCKETBASE_HOST || 'http://127.0.0.1:8090';
  const pbHost = configuredHost.replace('://localhost:', '://127.0.0.1:');
  const tempPb = new Pocketbase(pbHost);
  tempPb.authStore.save(pbToken, null);

  const tryCollections = colName === '_superusers' ? ['_superusers', 'users'] : ['users', '_superusers'];
  let refreshed = null;
  let verifiedCol = colName;
  let lastErr = null;
  for (const c of tryCollections) {
    try {
      refreshed = await tempPb.collection(c).authRefresh({ $autoCancel: false });
      if (refreshed?.record?.id) {
        verifiedCol = c;
        break;
      }
    } catch (e) {
      lastErr = e;
    }
  }

  if (!refreshed?.record?.id) {
    const authErr = new Error(
      lastErr?.status === 0
        ? 'PocketBase authentication service is starting up. Please retry in a few seconds.'
        : 'Your session has expired or is invalid. Please sign in again.'
    );
    authErr.status = lastErr?.status === 0 ? 503 : 401;
    throw authErr;
  }

  const rec = refreshed.record;
  if (verifiedCol === 'users' && rec.status && String(rec.status).toLowerCase() !== 'active') {
    const err = new Error('User account is not active.');
    err.status = 403;
    throw err;
  }
  const role = normalizeRole(rec.role, rec.email, verifiedCol);
  return {
    authType: 'pocketbase',
    userId: rec.id,
    email: rec.email || '',
    fullName: rec.full_name || rec.name || rec.email || 'User',
    role,
    collectionName: verifiedCol,
  };
}

export async function resolveCallerEmployee(authUser) {
  const db = getWorkforceDb();
  if (!db.isConfigured() && !authUser?.__testEmployee) return null;
  if (authUser?.__testEmployee) return authUser.__testEmployee;

  // Try matching in priority order: pb_employee_id -> pb_user_id -> employee_code -> email
  if (authUser.pbEmployeeId) {
    const rows = await db.select('employees', { pb_employee_id: `eq.${authUser.pbEmployeeId}`, select: '*', limit: '1' }).catch(() => []);
    if (rows?.length) return rows[0];
  }
  if (authUser.userId) {
    const rows = await db.select('employees', { pb_user_id: `eq.${authUser.userId}`, select: '*', limit: '1' }).catch(() => []);
    if (rows?.length) return rows[0];
  }
  if (authUser.employeeCode) {
    const rows = await db.select('employees', { employee_code: `eq.${authUser.employeeCode}`, select: '*', limit: '1' }).catch(() => []);
    if (rows?.length) return rows[0];
  }
  if (authUser.email) {
    const cleanEmail = String(authUser.email).trim().toLowerCase();
    const rows = await db.select('employees', { email: `ilike.${cleanEmail}`, select: '*', limit: '1' }).catch(() => []);
    if (rows?.length) return rows[0];
  }

  // Check PocketBase employees table for matching email/user_id if not yet synced
  if (authUser.email) {
    try {
      const pbEmp = await pb.collection('employees').getFirstListItem(
        pb.filter('email = {:em}', { em: authUser.email }),
        { $autoCancel: false }
      );
      if (pbEmp?.id) {
        const rows = await db.select('employees', { pb_employee_id: `eq.${pbEmp.id}`, select: '*', limit: '1' }).catch(() => []);
        if (rows?.length) return rows[0];
      }
    } catch (_) {}
  }

  return null;
}

export async function requireVerifiedWorkforceAuth(req, res, next) {
  try {
    const authUser = testAuthResolver
      ? await testAuthResolver(req)
      : await verifyBearerCredential(req.headers.authorization);

    if (!authUser) {
      return res.status(401).json({ success: false, code: 'UNAUTHORIZED', error: 'Authentication required' });
    }
    if (!STAFF_PORTAL_ROLES.has(authUser.role) && !ADMIN_ROLES.has(authUser.role)) {
      return res.status(403).json({ success: false, code: 'FORBIDDEN', error: 'Account role does not have workforce portal access' });
    }
    req.workforceAuth = authUser;
    return next();
  } catch (err) {
    const status = err.status || 401;
    return res.status(status).json({ success: false, code: status === 403 ? 'FORBIDDEN' : 'UNAUTHORIZED', error: err.message });
  }
}

export function requireWorkforceRoles(allowedRolesSet) {
  return (req, res, next) => {
    const role = req.workforceAuth?.role;
    if (!role || !allowedRolesSet.has(role)) {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        error: 'Insufficient permissions for this workforce administrative action.',
      });
    }
    return next();
  };
}
