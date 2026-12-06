import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import * as auditService from './auditService.js';
import getWorkforceDb from './supabaseWorkforceClient.js';
import { issueStaffSessionJwt } from '../middleware/workforceAuth.js';

function hashOrgPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plainPassword), salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt}$${derived.toString('hex')}`;
}

function verifyOrgPassword(plainPassword, storedHash) {
  try {
    if (!storedHash || typeof storedHash !== 'string') return false;
    const parts = storedHash.split('$');
    if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
    const derived = crypto.scryptSync(String(plainPassword), parts[1], 64, { N: 16384, r: 8, p: 1 });
    const orig = Buffer.from(parts[2], 'hex');
    return derived.length === orig.length && crypto.timingSafeEqual(derived, orig);
  } catch {
    return false;
  }
}

function sanitizeUser(u) {
  if (!u || typeof u !== 'object') return u;
  const { password_hash, ...rest } = u;
  return rest;
}

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '../../../../data');
if (!fs.existsSync(DATA_DIR)) {
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch (e) {}
}

const TEAMS_FILE = path.join(DATA_DIR, 'org_teams_ledger.json');
const ROLES_FILE = path.join(DATA_DIR, 'org_roles_ledger.json');
const USERS_FILE = path.join(DATA_DIR, 'org_users_ledger.json');

const DUMMY_USER_IDS = new Set([
  'usr_fin_lead',
  'usr_ops_lead',
  'usr_fleet_lead',
  'usr_dayanand_driver',
  'usr_vinod_admin'
]);
const RETIRED_EMAILS = new Set(['munnarathod222@gmail.com']);

const DEFAULT_TEAMS = [
  {
    id: "team_accounts",
    name: "Accounts & Financial Controller Division",
    code: "FIN",
    icon: "Wallet",
    color: "emerald",
    lead_id: "usr_pb_usr_ops_superadmin",
    lead_name: "Jai Bhavani Operations",
    description: "Ledger maintenance, cashbook disbursements, FASTag, diesel reconciliation, GST filing, and client invoicing.",
    cost_center: "CC-FIN-101",
    is_system: true,
    created_at: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "team_operations",
    name: "Logistics & Freight Operations Division",
    code: "OPS",
    icon: "Truck",
    color: "blue",
    lead_id: "usr_pb_usr_ops_superadmin",
    lead_name: "Jai Bhavani Operations",
    description: "Freight dispatch, consignment scheduling, route optimization, POD digitization, and carrier bidding.",
    cost_center: "CC-OPS-202",
    is_system: true,
    created_at: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "team_fleet",
    name: "Fleet Engineering & Maintenance Division",
    code: "FLT",
    icon: "Wrench",
    color: "amber",
    lead_id: "usr_pb_usr_ops_superadmin",
    lead_name: "Jai Bhavani Operations",
    description: "Heavy commercial vehicle fitness, workshop job cards, tyre tread rotation, and breakdown roadside assistance.",
    cost_center: "CC-FLT-303",
    is_system: true,
    created_at: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "team_compliance",
    name: "Executive Legal, Audit & Regulatory Division",
    code: "CMP",
    icon: "ShieldCheck",
    color: "purple",
    lead_id: "usr_pb_usr_ops_superadmin",
    lead_name: "Jai Bhavani Operations",
    description: "Corporate vault governance, National Goods Permits, RTO road taxes, insurance policies, and enterprise security.",
    cost_center: "CC-EXEC-001",
    is_system: true,
    created_at: "2026-01-01T00:00:00.000Z"
  },
  {
    id: "team_support",
    name: "Enterprise Client Relations & CRM Division",
    code: "CRM",
    icon: "Headphones",
    color: "cyan",
    lead_id: "usr_pb_usr_ops_superadmin",
    lead_name: "Jai Bhavani Operations",
    description: "B2B client portal assistance, demurrage dispute arbitration, SLA tracking, and rate quotation desk.",
    cost_center: "CC-CRM-404",
    is_system: true,
    created_at: "2026-01-01T00:00:00.000Z"
  }
];

const DEFAULT_ROLES = [
  {
    id: "role_superuser",
    name: "Superuser / Managing Director",
    slug: "superuser",
    tier: 1,
    tier_name: "Tier 1 — Executive Board",
    badge_color: "bg-purple-500/10 text-purple-400 border-purple-500/30",
    description: "Unrestricted master authority across all corporate systems, financial reserves, user management, and audit logs.",
    is_system: true,
    permissions: {
      fleet: ["view", "create", "edit", "delete", "approve"],
      logistics: ["view", "create", "edit", "delete", "dispatch", "rate_override"],
      finance: ["view", "create", "edit", "delete", "approve_payout", "export_reports"],
      maintenance: ["view", "create", "edit", "close_job"],
      documents: ["view", "upload", "verify", "delete"],
      users: ["view", "manage_members", "grant_roles", "revoke_access", "manage_hierarchy"],
      audit: ["view_logs", "review_alerts", "purge_system"]
    }
  },
  {
    id: "role_financial_controller",
    name: "Chief Financial Controller",
    slug: "financial_controller",
    tier: 2,
    tier_name: "Tier 2 — Department Head",
    badge_color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
    description: "Full authorization over cashbook disbursements, vendor payments, GST invoicing, bank reconciliation, and driver advances.",
    is_system: true,
    permissions: {
      fleet: ["view"],
      logistics: ["view"],
      finance: ["view", "create", "edit", "approve_payout", "export_reports"],
      maintenance: ["view"],
      documents: ["view", "upload"],
      users: ["view"],
      audit: ["view_logs"]
    }
  },
  {
    id: "role_operations_lead",
    name: "Operations Logistics Director",
    slug: "operations_lead",
    tier: 2,
    tier_name: "Tier 2 — Department Head",
    badge_color: "bg-blue-500/10 text-blue-400 border-blue-500/30",
    description: "Complete command over fleet dispatch, multi-drop route allocations, driver scheduling, and freight rate negotiation.",
    is_system: true,
    permissions: {
      fleet: ["view", "edit"],
      logistics: ["view", "create", "edit", "dispatch", "rate_override"],
      finance: ["view"],
      maintenance: ["view"],
      documents: ["view", "upload", "verify"],
      users: ["view"],
      audit: ["view_logs"]
    }
  },
  {
    id: "role_fleet_engineer",
    name: "Fleet Workshop Engineer",
    slug: "fleet_engineer",
    tier: 3,
    tier_name: "Tier 3 — Operational Specialist",
    badge_color: "bg-amber-500/10 text-amber-400 border-amber-500/30",
    description: "Manages commercial vehicle maintenance job cards, tyre tread depth logs, spare parts replenishment, and fitness certification.",
    is_system: true,
    permissions: {
      fleet: ["view", "create", "edit"],
      logistics: ["view"],
      finance: ["view"],
      maintenance: ["view", "create", "edit", "close_job"],
      documents: ["view", "upload"],
      users: ["view"],
      audit: ["view_logs"]
    }
  },
  {
    id: "role_driver_lead",
    name: "Commercial Fleet Captain",
    slug: "driver_lead",
    tier: 4,
    tier_name: "Tier 4 — Field Operator",
    badge_color: "bg-cyan-500/10 text-cyan-400 border-cyan-500/30",
    description: "Mobile app navigation, en-route toll verification, physical POD capture, and daily vehicle pre-trip checklists.",
    is_system: true,
    permissions: {
      fleet: ["view"],
      logistics: ["view"],
      finance: ["view"],
      maintenance: ["view"],
      documents: ["view", "upload"],
      users: [],
      audit: []
    }
  }
];

const DEFAULT_USERS = [
  {
    id: "usr_pb_usr_ops_superadmin",
    pb_user_id: "usr_ops_superadmin",
    name: "Jai Bhavani Operations",
    email: "operations@jaibhavanicargo.com",
    phone: "",
    role_id: "role_superuser",
    role_name: "Superuser / Managing Director",
    role_slug: "superuser",
    team_id: "team_operations",
    team_name: "Logistics & Freight Operations Division",
    manager_id: null,
    manager_name: "Executive Board",
    hierarchy_level: 1,
    status: "ACTIVE",
    designation: "Superuser / Managing Director",
    avatar_color: "purple",
    created_at: "2026-08-31 21:44:59.880Z",
    last_login: new Date().toISOString()
  }
];

let teamsCache = null;
let rolesCache = null;
let usersCache = null;
let deletedUserEmails = new Set();
let _cloudHydrated = false;
let _cloudHydratePromise = null;

let _lastCloudUploadOk = false;
let _lastCloudError = null;
let _lastPostgresReady = false;

const PROTECTED_ROOT_EMAILS = new Set(['operations@jaibhavanicargo.com']);
function isProtectedRootUser(u) {
  if (!u) return false;
  if (u.id === 'usr_pb_usr_ops_superadmin' || u.pb_user_id === 'usr_ops_superadmin') return true;
  return PROTECTED_ROOT_EMAILS.has(String(u.email || '').trim().toLowerCase());
}

function normalizeRootSuperuser(list) {
  const cleaned = (Array.isArray(list) ? list : []).filter(u => {
    if (!u || !u.email) return false;
    const em = String(u.email).trim().toLowerCase();
    return !DUMMY_USER_IDS.has(u.id) && !RETIRED_EMAILS.has(em) && !deletedUserEmails.has(em);
  });
  let hasRoot = false;
  const mapped = cleaned.map(u => {
    const em = String(u.email || '').trim().toLowerCase();
    if (em === 'operations@jaibhavanicargo.com' || u.id === 'usr_pb_usr_ops_superadmin') {
      hasRoot = true;
      return {
        ...u,
        id: 'usr_pb_usr_ops_superadmin',
        pb_user_id: u.pb_user_id || 'usr_ops_superadmin',
        role_id: 'role_superuser',
        role_name: 'Superuser / Managing Director',
        role_slug: 'superuser',
        manager_id: null,
        manager_name: 'Executive Board',
        hierarchy_level: 1,
        status: 'ACTIVE',
      };
    }
    if (u.manager_id === 'usr_vinod_admin') {
      return { ...u, manager_id: 'usr_pb_usr_ops_superadmin', manager_name: 'Jai Bhavani Operations' };
    }
    return u;
  });
  if (!hasRoot) mapped.unshift({ ...DEFAULT_USERS[0] });
  return mapped;
}

function getSupabaseBackupConfig() {
  const url = (process.env.SUPABASE_URL || 'https://bwyashgnriarmuhosqov.supabase.co').trim().replace(/\/+$/, '');
  const key = (process.env.SUPABASE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET || '').trim();
  return { url, key, enabled: Boolean(url && key) };
}

function toPgUserRow(u) {
  return {
    id: String(u.id),
    pb_user_id: u.pb_user_id || '',
    name: u.name || '',
    email: String(u.email || '').trim().toLowerCase(),
    phone: u.phone || '',
    designation: u.designation || '',
    role_id: u.role_id || '',
    role_name: u.role_name || '',
    role_slug: u.role_slug || 'operations_lead',
    team_id: u.team_id || '',
    team_name: u.team_name || '',
    manager_id: u.manager_id || null,
    manager_name: u.manager_name || '',
    hierarchy_level: Number(u.hierarchy_level || 3),
    status: u.status || 'ACTIVE',
    password_hash: u.password_hash || null,
    revocation_reason: u.revocation_reason || '',
    revoked_at: u.revoked_at || null,
    revoked_by: u.revoked_by || '',
    is_deleted: false,
    custom_permissions: u.custom_permissions || null,
    avatar_color: u.avatar_color || 'blue',
    last_login: u.last_login || null,
    created_at: u.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

async function syncUserToPostgres(userRecord) {
  const db = getWorkforceDb();
  if (!db.isConfigured() || !userRecord?.email) return false;
  try {
    await db.upsert('org_users', toPgUserRow(userRecord), { onConflict: 'email' });
    _lastPostgresReady = true;
    return true;
  } catch (err) {
    if (err.code === '42P01' || String(err.message).includes('does not exist')) {
      _lastPostgresReady = false;
    }
    return false;
  }
}

async function markUserDeletedInPostgres(email) {
  const db = getWorkforceDb();
  if (!db.isConfigured() || !email) return false;
  try {
    await db.update('org_users', { email: `eq.${String(email).trim().toLowerCase()}` }, {
      is_deleted: true,
      status: 'REVOKED',
      updated_at: new Date().toISOString(),
    });
    _lastPostgresReady = true;
    return true;
  } catch {
    return false;
  }
}

async function hydrateOrgFromPostgres() {
  const db = getWorkforceDb();
  if (!db.isConfigured()) return { ok: false, schemaReady: false };
  try {
    const rows = await db.select('org_users', { select: '*', limit: '1000' });
    _lastPostgresReady = true;
    if (!Array.isArray(rows) || rows.length === 0) {
      // Seed existing local/storage users up to Postgres cleanly on first run
      for (const u of usersCache || []) {
        await db.upsert('org_users', toPgUserRow(u), { onConflict: 'email' }).catch(() => {});
      }
      return { ok: true, schemaReady: true, count: (usersCache || []).length };
    }

    const uMap = new Map();
    for (const u of usersCache || []) {
      const em = String(u?.email || '').trim().toLowerCase();
      if (em && !DUMMY_USER_IDS.has(u.id)) uMap.set(em, u);
    }
    for (const r of rows) {
      const em = String(r.email || '').trim().toLowerCase();
      if (!em) continue;
      if (r.is_deleted || RETIRED_EMAILS.has(em) || DUMMY_USER_IDS.has(r.id)) {
        deletedUserEmails.add(em);
        uMap.delete(em);
        if (!r.is_deleted && RETIRED_EMAILS.has(em)) {
          await markUserDeletedInPostgres(em).catch(() => {});
        }
        continue;
      }
      if (deletedUserEmails.has(em)) continue;
      const existing = uMap.get(em);
      uMap.set(em, {
        ...(existing || {}),
        ...r,
        password_hash: r.password_hash || existing?.password_hash || null,
      });
    }
    usersCache = normalizeRootSuperuser(Array.from(uMap.values()));
    saveUsers(false);
    return { ok: true, schemaReady: true, count: usersCache.length };
  } catch (err) {
    if (err.code === '42P01' || String(err.message).includes('does not exist')) {
      _lastPostgresReady = false;
    }
    return { ok: false, schemaReady: false, error: err.message };
  }
}

export async function uploadOrgStoreToSupabase() {
  const { url, key, enabled } = getSupabaseBackupConfig();
  if (!enabled) {
    _lastCloudError = 'Supabase URL/Key missing in environment';
    return false;
  }
  try {
    loadStores();
    const payload = JSON.stringify({
      teams: teamsCache,
      roles: rolesCache,
      users: usersCache,
      deleted_emails: Array.from(deletedUserEmails),
      updated_at: new Date().toISOString(),
    });
    const bodyBuf = Buffer.from(payload, 'utf8');
    let res = await fetch(`${url}/storage/v1/object/backups/org_store_v1.json`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'x-upsert': 'true',
      },
      body: bodyBuf,
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      res = await fetch(`${url}/storage/v1/object/backups/org_store_v1.json`, {
        method: 'PUT',
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: bodyBuf,
        signal: AbortSignal.timeout(10000),
      });
    }
    if (res.ok) {
      _lastCloudUploadOk = true;
      _lastCloudError = null;
      return true;
    }
    const errTxt = await res.text().catch(() => res.statusText);
    _lastCloudUploadOk = false;
    _lastCloudError = `HTTP ${res.status}: ${errTxt}`;
    console.warn('[OrgService] Supabase Storage upload failed:', _lastCloudError);
    return false;
  } catch (err) {
    _lastCloudUploadOk = false;
    _lastCloudError = err.message;
    console.warn('[OrgService] Supabase org store upload warning:', err.message);
    return false;
  }
}

export async function downloadOrgStoreFromSupabase() {
  if (_cloudHydratePromise) return _cloudHydratePromise;
  _cloudHydratePromise = (async () => {
    loadStores();
    const { url, key, enabled } = getSupabaseBackupConfig();
    let anySuccess = false;
    let pgRes = { ok: false };

    try {
      pgRes = await hydrateOrgFromPostgres();
      if (pgRes.ok) anySuccess = true;
    } catch (_) {}

    if (enabled) {
      try {
        let res = await fetch(`${url}/storage/v1/object/backups/org_store_v1.json`, {
          headers: { apikey: key, Authorization: `Bearer ${key}` },
          signal: AbortSignal.timeout(10000),
        });
        if (!res.ok) {
          res = await fetch(`${url}/storage/v1/object/authenticated/backups/org_store_v1.json`, {
            headers: { apikey: key, Authorization: `Bearer ${key}` },
            signal: AbortSignal.timeout(10000),
          });
        }
        if (res.ok) {
          anySuccess = true;
          const remote = await res.json().catch(() => null);
          if (remote && typeof remote === 'object') {
            if (Array.isArray(remote.deleted_emails)) {
              remote.deleted_emails.forEach(em => deletedUserEmails.add(String(em || '').toLowerCase()));
            }
            if (Array.isArray(remote.teams) && remote.teams.length > 0) {
              const tMap = new Map();
              [...remote.teams, ...(teamsCache || [])].forEach(t => { if (t?.id) tMap.set(t.id, t); });
              teamsCache = Array.from(tMap.values());
              saveTeams(false);
            }
            if (Array.isArray(remote.roles) && remote.roles.length > 0) {
              const rMap = new Map();
              [...remote.roles, ...(rolesCache || [])].forEach(r => { if (r?.id) rMap.set(r.id, r); });
              rolesCache = Array.from(rMap.values());
              saveRoles(false);
            }
            if (Array.isArray(remote.users) && remote.users.length > 0) {
              const uMap = new Map();
              [...remote.users, ...(usersCache || [])].forEach(u => {
                if (!u || !u.email || DUMMY_USER_IDS.has(u.id)) return;
                const em = String(u.email).trim().toLowerCase();
                if (deletedUserEmails.has(em) || RETIRED_EMAILS.has(em)) return;
                const prev = uMap.get(em);
                uMap.set(em, { ...(prev || {}), ...u, password_hash: u.password_hash || prev?.password_hash || null });
              });
              usersCache = normalizeRootSuperuser(Array.from(uMap.values()));
              saveUsers(false);
            }
          }
        } else if (res.status === 404 || res.status === 400) {
          anySuccess = true; // Bucket reachable, file just not created yet
        }
      } catch (err) {
        console.warn('[OrgService] Supabase org store download warning:', err.message);
      }
    } else if (!pgRes.ok) {
      // No cloud configured; allow local store cleanly
      anySuccess = true;
    }

    if (anySuccess) _cloudHydrated = true;
    _cloudHydratePromise = null;
    return anySuccess;
  })();
  return _cloudHydratePromise;
}

async function persistOrgNow(changedUser = null) {
  const results = { postgres: false, storage: false, pbDb: false };
  if (changedUser) {
    results.postgres = await syncUserToPostgres(changedUser);
  }
  results.storage = await uploadOrgStoreToSupabase();
  try {
    if (typeof global.uploadDatabaseToSupabase === 'function' && global.dbFilePath) {
      results.pbDb = Boolean(await global.uploadDatabaseToSupabase(global.dbFilePath).catch(() => false));
    }
  } catch (_) {}
  return results;
}

export async function getOrgHealth() {
  loadStores();
  const { enabled } = getSupabaseBackupConfig();
  return {
    success: true,
    cloudHydrated: _cloudHydrated,
    postgresReady: _lastPostgresReady,
    storageConfigured: enabled,
    lastStorageUploadOk: _lastCloudUploadOk,
    lastCloudError: _lastCloudError,
    userCount: (usersCache || []).length,
  };
}

async function reconcileWithPocketBaseUsers() {
  try {
    const pb = await getPbClient();
    if (!pb) return;
    const pbUsers = await pb.collection('users').getFullList({ $autoCancel: false }).catch(() => []);
    if (!Array.isArray(pbUsers)) return;

    const existingEmails = new Set((usersCache || []).map(u => String(u.email || '').trim().toLowerCase()));
    const pbByEmail = new Map(pbUsers.map(p => [String(p.email || '').trim().toLowerCase(), p]));
    let added = false;

    for (const pu of pbUsers) {
      const em = String(pu.email || '').trim().toLowerCase();
      const roleStr = String(pu.role || '').trim().toLowerCase();
      if (!em || existingEmails.has(em) || deletedUserEmails.has(em) || RETIRED_EMAILS.has(em) || roleStr === 'client' || roleStr === 'customer') continue;

      const isRootOps = em === 'operations@jaibhavanicargo.com' || pu.id === 'usr_ops_superadmin';
      const matchedRole =
        (isRootOps ? rolesCache.find(r => r.slug === 'superuser') : null) ||
        rolesCache.find(r => r.slug === roleStr) ||
        (roleStr === 'accounts' || roleStr === 'accountant' ? rolesCache.find(r => r.slug === 'financial_controller') : null) ||
        (roleStr === 'driver' ? rolesCache.find(r => r.slug === 'driver_lead') : null) ||
        (roleStr === 'admin' || roleStr === 'super_admin' ? rolesCache.find(r => r.slug === 'superuser') : null) ||
        rolesCache.find(r => r.slug === 'operations_lead') ||
        rolesCache[0];

      const defaultTeam = teamsCache.find(t => t.id === 'team_operations') || teamsCache[0];
      const imported = {
        id: isRootOps ? 'usr_pb_usr_ops_superadmin' : `usr_pb_${pu.id}`,
        pb_user_id: pu.id,
        name: pu.full_name || pu.name || em.split('@')[0],
        email: em,
        phone: pu.phone_number || pu.phone || '',
        role_id: matchedRole?.id || 'role_operations_lead',
        role_name: matchedRole?.name || 'Operations Logistics Director',
        role_slug: matchedRole?.slug || 'operations_lead',
        team_id: defaultTeam?.id || 'team_operations',
        team_name: defaultTeam?.name || 'Logistics & Freight Operations Division',
        manager_id: isRootOps ? null : 'usr_pb_usr_ops_superadmin',
        manager_name: isRootOps ? 'Executive Board' : 'Jai Bhavani Operations',
        hierarchy_level: isRootOps ? 1 : 2,
        status: isRootOps ? 'ACTIVE' : (String(pu.status || 'active').toLowerCase() === 'active' ? 'ACTIVE' : 'REVOKED'),
        designation: pu.designation || matchedRole?.name || 'Staff Member',
        avatar_color: isRootOps ? 'purple' : (defaultTeam?.color || 'blue'),
        created_at: pu.created || new Date().toISOString(),
        last_login: null,
        custom_permissions: null,
      };
      usersCache.push(imported);
      await syncUserToPostgres(imported).catch(() => {});
      existingEmails.add(em);
      added = true;
    }

    // Reverse check: if org_users/Storage restored an employee missing from PocketBase users (after container wipe), remove stale deleted user or flag PB link
    for (const u of usersCache || []) {
      const em = String(u.email || '').trim().toLowerCase();
      if (!em || deletedUserEmails.has(em) || isProtectedRootUser(u)) continue;
      if (!pbByEmail.has(em) && u.pb_user_id) {
        // Clear stale pb_user_id so authenticateOrgUser will cleanly re-create PB account on login
        u.pb_user_id = null;
      }
    }

    if (added) {
      saveUsers(false);
      await uploadOrgStoreToSupabase().catch(() => {});
    }
  } catch (err) {
    console.warn('[OrgService] PocketBase user reconcile warning:', err.message);
  }
}

function getDbPath() {
  const candidates = [
    global.dbFilePath,
    path.resolve(process.cwd(), 'apps/pocketbase/pb_data/data.db'),
    path.resolve(process.cwd(), 'pb_data/data.db'),
    path.resolve(__dirname, '../../../pocketbase/pb_data/data.db'),
    path.resolve(__dirname, '../../pocketbase/pb_data/data.db'),
    '/opt/render/project/src/apps/pocketbase/pb_data/data.db'
  ].filter(Boolean);
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) return p;
    } catch (_) {}
  }
  return null;
}

function readSqliteSetting(key) {
  try {
    const dbPath = getDbPath();
    if (!dbPath) return null;
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(dbPath);
    db.exec('CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT, updated_at TEXT)');
    const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key);
    db.close();
    return row && row.value ? JSON.parse(row.value) : null;
  } catch (_) {
    return null;
  }
}

function writeSqliteSetting(key, val) {
  try {
    const dbPath = getDbPath();
    if (!dbPath) return false;
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(dbPath);
    db.exec('CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT, updated_at TEXT)');
    db.prepare("INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))")
      .run(key, JSON.stringify(val));
    try { db.exec('PRAGMA wal_checkpoint(TRUNCATE);'); } catch (_) {}
    db.close();
    return true;
  } catch (_) {
    return false;
  }
}

function loadStores() {
  // 1. Teams
  const sqlTeams = readSqliteSetting('org_teams_v1');
  if (Array.isArray(sqlTeams) && sqlTeams.length > 0) {
    teamsCache = sqlTeams;
  } else {
    try {
      if (fs.existsSync(TEAMS_FILE)) {
        teamsCache = JSON.parse(fs.readFileSync(TEAMS_FILE, 'utf8'));
      } else {
        teamsCache = [...DEFAULT_TEAMS];
      }
    } catch (_) {
      teamsCache = [...DEFAULT_TEAMS];
    }
    saveTeams(false);
  }
  teamsCache = teamsCache.map(t => (
    DUMMY_USER_IDS.has(t.lead_id)
      ? { ...t, lead_id: 'usr_pb_usr_ops_superadmin', lead_name: 'Jai Bhavani Operations' }
      : t
  ));

  // 2. Roles
  const sqlRoles = readSqliteSetting('org_roles_v1');
  if (Array.isArray(sqlRoles) && sqlRoles.length > 0) {
    rolesCache = sqlRoles;
  } else {
    try {
      if (fs.existsSync(ROLES_FILE)) {
        rolesCache = JSON.parse(fs.readFileSync(ROLES_FILE, 'utf8'));
      } else {
        rolesCache = [...DEFAULT_ROLES];
      }
    } catch (_) {
      rolesCache = [...DEFAULT_ROLES];
    }
    saveRoles(false);
  }

  // 3. Users (SQLite first -> never re-seed dummy/retired users, normalize primary root Superuser)
  const delSet = readSqliteSetting('org_deleted_emails_v1');
  if (Array.isArray(delSet)) {
    delSet.forEach(em => deletedUserEmails.add(String(em || '').toLowerCase()));
  }
  const sqlUsers = readSqliteSetting('org_users_v1');
  if (Array.isArray(sqlUsers)) {
    usersCache = normalizeRootSuperuser(sqlUsers);
  } else {
    let loaded = null;
    try {
      if (fs.existsSync(USERS_FILE)) {
        loaded = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
      }
    } catch (_) {}
    usersCache = normalizeRootSuperuser(loaded);
    saveUsers(false);
  }
}

function saveTeams(syncCloud = true) {
  writeSqliteSetting('org_teams_v1', teamsCache);
  try { fs.writeFileSync(TEAMS_FILE, JSON.stringify(teamsCache, null, 2), 'utf8'); } catch (e) {}
  if (syncCloud) uploadOrgStoreToSupabase().catch(() => {});
}
function saveRoles(syncCloud = true) {
  writeSqliteSetting('org_roles_v1', rolesCache);
  try { fs.writeFileSync(ROLES_FILE, JSON.stringify(rolesCache, null, 2), 'utf8'); } catch (e) {}
  if (syncCloud) uploadOrgStoreToSupabase().catch(() => {});
}
function saveUsers(syncCloud = true) {
  writeSqliteSetting('org_users_v1', usersCache);
  writeSqliteSetting('org_deleted_emails_v1', Array.from(deletedUserEmails));
  try { fs.writeFileSync(USERS_FILE, JSON.stringify(usersCache, null, 2), 'utf8'); } catch (e) {}
  if (syncCloud) uploadOrgStoreToSupabase().catch(() => {});
}

function mapRoleSlugToPbRole(slug, allowedValues) {
  const s = String(slug || '').toLowerCase();
  let candidate = 'manager';
  if (s === 'superuser' || s === 'super_admin') candidate = 'super_admin';
  else if (s === 'admin') candidate = 'admin';
  else if (s === 'financial_controller' || s === 'accounts' || s === 'accountant') candidate = 'manager';
  else if (s === 'operations_lead' || s === 'dispatcher') candidate = 'dispatcher';
  else if (s === 'fleet_engineer') candidate = 'manager';
  else if (s === 'driver_lead' || s === 'driver') candidate = 'dispatcher';

  const defaults = ['super_admin', 'admin', 'manager', 'dispatcher', 'client', 'Client'];
  const pool = Array.isArray(allowedValues) && allowedValues.length > 0 ? allowedValues : defaults;
  if (pool.includes(candidate)) return candidate;
  const fallbacks = (candidate === 'super_admin' || candidate === 'admin')
    ? ['super_admin', 'admin', 'manager', 'dispatcher']
    : ['manager', 'dispatcher', 'admin', 'super_admin'];
  for (const fb of fallbacks) {
    if (pool.includes(fb)) return fb;
  }
  return pool[0];
}

async function getPbClient() {
  try {
    const mod = await import('../utils/pocketbaseClient.js');
    return mod.default || mod.pocketbaseClient;
  } catch (_) {
    return null;
  }
}

async function verifyPbPasswordWorks(email, password) {
  const host = (process.env.POCKETBASE_URL || 'http://127.0.0.1:8090').replace(/\/+$/, '');
  try {
    const res = await fetch(`${host}/api/collections/users/auth-with-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identity: email, password }),
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (data?.token && data?.record?.id) return { ok: true, data };
    }
    return { ok: false, status: res.status };
  } catch {
    return { ok: false };
  }
}

async function syncUserToPocketBase(record, password) {
  const pb = await getPbClient();
  if (!pb) return null;

  let allowedRoles = null;
  let allowedStatuses = null;
  try {
    const col = await pb.collections.getOne('users', { $autoCancel: false });
    const fields = col?.fields || col?.schema || [];
    const roleField = fields.find(f => f.name === 'role');
    if (roleField && Array.isArray(roleField.values) && roleField.values.length > 0) {
      allowedRoles = roleField.values;
    }
    const statusField = fields.find(f => f.name === 'status');
    if (statusField && Array.isArray(statusField.values) && statusField.values.length > 0) {
      allowedStatuses = statusField.values;
    }
  } catch (_) {}

  const pbRole = mapRoleSlugToPbRole(record.role_slug, allowedRoles);
  const desiredStatus = record.status === 'ACTIVE' ? 'active' : 'inactive';
  let pbStatus = desiredStatus;
  if (Array.isArray(allowedStatuses) && allowedStatuses.length > 0) {
    const matched = allowedStatuses.find(v => String(v).toLowerCase() === desiredStatus);
    pbStatus = matched || allowedStatuses[0];
  }

  const pbPayload = {
    name: record.name,
    full_name: record.name,
    email: String(record.email || '').trim().toLowerCase(),
    emailVisibility: true,
    verified: record.status === 'ACTIVE',
    role: pbRole,
    phone: record.phone || '',
    phone_number: record.phone || '',
    designation: record.designation || '',
    status: pbStatus
  };

  let existing = null;
  if (record.pb_user_id) {
    try {
      existing = await pb.collection('users').getOne(record.pb_user_id, { $autoCancel: false });
    } catch (_) {}
  }
  if (!existing) {
    try {
      const escapedEmail = pbPayload.email.replace(/"/g, '\\"');
      existing = await pb.collection('users').getFirstListItem(`email="${escapedEmail}"`, { $autoCancel: false });
    } catch (_) {
      try {
        const allPbUsers = await pb.collection('users').getFullList({ $autoCancel: false });
        existing = allPbUsers.find(u => String(u.email || '').trim().toLowerCase() === pbPayload.email) || null;
      } catch (_) {}
    }
  }

  let savedId = null;
  try {
    if (existing) {
      const updateData = { ...pbPayload };
      if (password && password.length >= 8) {
        updateData.password = password;
        updateData.passwordConfirm = password;
      }
      const updated = await pb.collection('users').update(existing.id, updateData, { $autoCancel: false });
      savedId = updated.id;
    } else {
      if (!password || password.length < 8) {
        throw new Error('Password (minimum 8 characters) is required to create a login account');
      }
      const created = await pb.collection('users').create({
        ...pbPayload,
        password,
        passwordConfirm: password
      }, { $autoCancel: false });
      savedId = created.id;
    }

    // Ensure login immediately verifies against PocketBase auth-with-password (self-heal verified/password if unauthenticated create ignored verified)
    if (savedId && password && record.status === 'ACTIVE') {
      const check = await verifyPbPasswordWorks(pbPayload.email, password);
      if (!check.ok) {
        await pb.collection('users').update(savedId, {
          verified: true,
          status: pbStatus,
          password,
          passwordConfirm: password,
        }, { $autoCancel: false }).catch(() => {});
      }
    }
    return savedId;
  } catch (err) {
    const dataErr = err?.response?.data;
    if (dataErr && typeof dataErr === 'object') {
      const details = Object.entries(dataErr)
        .map(([k, v]) => `${k}: ${v?.message || JSON.stringify(v)}`)
        .join('; ');
      if (details) throw new Error(details);
    }
    throw err;
  }
}

export async function getOrgState() {
  loadStores();
  if (!_cloudHydrated) {
    await downloadOrgStoreFromSupabase();
  }
  await reconcileWithPocketBaseUsers();
  return {
    success: true,
    teams: teamsCache,
    roles: rolesCache,
    users: (usersCache || []).map(sanitizeUser)
  };
}

export async function saveUser(userData, actor) {
  loadStores();
  if (!_cloudHydrated) {
    await downloadOrgStoreFromSupabase();
  }
  const cleanName = (userData.name || '').trim();
  const cleanEmail = (userData.email || '').trim().toLowerCase();
  const rawPassword = typeof userData.password === 'string' ? userData.password : '';

  if (!cleanName) throw new Error('Full Name is required');
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('A valid Email Address is required');
  }

  const userId = userData.id || `usr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const existingIdx = usersCache.findIndex(u => u.id === userId);
  const isNew = existingIdx === -1;

  const dupEmail = usersCache.find(u => u.email.toLowerCase() === cleanEmail && u.id !== userId);
  if (dupEmail) {
    throw new Error(`A user with email "${cleanEmail}" already exists (${dupEmail.name})`);
  }

  if (isNew && rawPassword.trim().length < 8) {
    throw new Error('Password must be at least 8 characters long for new users');
  }
  if (!isNew && rawPassword.length > 0 && rawPassword.trim().length < 8) {
    throw new Error('New password must be at least 8 characters long');
  }

  let hierarchyLevel = 3;
  if (!userData.manager_id || userData.manager_id === 'root') {
    hierarchyLevel = 1;
  } else {
    const mgr = usersCache.find(u => u.id === userData.manager_id);
    hierarchyLevel = mgr ? (mgr.hierarchy_level || 1) + 1 : 2;
  }

  const manager = userData.manager_id ? usersCache.find(u => u.id === userData.manager_id) : null;
  const team = teamsCache.find(t => t.id === userData.team_id) || teamsCache[0];
  const role = rolesCache.find(r => r.id === userData.role_id || r.slug === userData.role_slug) || rolesCache[0];

  const existingUser = existingIdx !== -1 ? usersCache[existingIdx] : null;
  const effectivePassword = rawPassword.length >= 8 ? rawPassword : '';
  const updatedRecord = {
    id: userId,
    pb_user_id: existingUser?.pb_user_id || null,
    name: cleanName,
    email: cleanEmail,
    phone: (userData.phone || '').trim(),
    role_id: role ? role.id : (userData.role_id || 'role_operations_lead'),
    role_name: role ? role.name : (userData.role_name || 'Operations Lead'),
    role_slug: role ? role.slug : 'operations_lead',
    team_id: team ? team.id : (userData.team_id || 'team_operations'),
    team_name: team ? team.name : 'Logistics & Freight Operations Division',
    manager_id: userData.manager_id || null,
    manager_name: manager ? manager.name : (hierarchyLevel === 1 ? 'Executive Board' : 'Unassigned'),
    hierarchy_level: hierarchyLevel,
    status: userData.status || (existingUser ? existingUser.status : 'ACTIVE'),
    designation: (userData.designation || '').trim() || (role ? role.name : 'Team Member'),
    avatar_color: userData.avatar_color || (team ? team.color : 'blue'),
    created_at: existingUser ? existingUser.created_at : new Date().toISOString(),
    last_login: existingUser ? existingUser.last_login : null,
    custom_permissions: userData.custom_permissions || null,
    password_hash: effectivePassword ? hashOrgPassword(effectivePassword) : (existingUser?.password_hash || null),
  };

  // Sync real login account to PocketBase users collection
  try {
    const pbId = await syncUserToPocketBase(updatedRecord, effectivePassword);
    if (pbId) updatedRecord.pb_user_id = pbId;
  } catch (pbErr) {
    throw new Error(pbErr?.response?.message || pbErr?.message || 'Failed to provision user login account');
  }

  if (existingIdx !== -1) {
    const prev = sanitizeUser(usersCache[existingIdx]);
    usersCache[existingIdx] = updatedRecord;
    saveUsers(false);

    auditService.ingestEvent({
      module: 'AUTH',
      entity_type: 'USER',
      entity_id: userId,
      action: 'UPDATE',
      severity: 'MEDIUM',
      details: `Superuser updated profile and hierarchy for ${updatedRecord.name} (${updatedRecord.email})`,
      actor: actor || { id: 'usr_pb_usr_ops_superadmin', name: 'Jai Bhavani Operations', email: 'operations@jaibhavanicargo.com', role: 'superuser' },
      previous_values: prev,
      new_values: sanitizeUser(updatedRecord)
    });
  } else {
    deletedUserEmails.delete(cleanEmail);
    usersCache.push(updatedRecord);
    saveUsers(false);

    auditService.ingestEvent({
      module: 'AUTH',
      entity_type: 'USER',
      entity_id: userId,
      action: 'CREATE',
      severity: 'INFO',
      details: `New workforce member onboarded: ${updatedRecord.name} (${updatedRecord.role_name}) in ${updatedRecord.team_name}`,
      actor: actor || { id: 'usr_pb_usr_ops_superadmin', name: 'Jai Bhavani Operations', email: 'operations@jaibhavanicargo.com', role: 'superuser' },
      new_values: sanitizeUser(updatedRecord)
    });
  }

  const persisted = await persistOrgNow(updatedRecord);
  return { success: true, persisted, user: sanitizeUser(updatedRecord), users: (usersCache || []).map(sanitizeUser) };
}

export async function authenticateOrgUser(email, password) {
  loadStores();
  if (!_cloudHydrated) {
    await downloadOrgStoreFromSupabase();
  }
  await reconcileWithPocketBaseUsers();

  const cleanEmail = String(email || '').trim().toLowerCase();
  const plain = typeof password === 'string' ? password : '';
  if (!cleanEmail || !plain) {
    const err = new Error('Email address and password are required.');
    err.status = 400;
    throw err;
  }

  const user = (usersCache || []).find(u => String(u.email || '').trim().toLowerCase() === cleanEmail);
  if (user && user.status === 'REVOKED') {
    const err = new Error('Your portal access has been revoked. Contact Administrator.');
    err.status = 403;
    throw err;
  }

  // 1. Try PocketBase users directly first
  const direct = await verifyPbPasswordWorks(cleanEmail, plain);
  if (direct.ok) {
    if (user) {
      user.last_login = new Date().toISOString();
      saveUsers(false);
    }
    return { success: true, token: direct.data.token, record: direct.data.record, user: sanitizeUser(user) };
  }

  // 2. Fallback: verify against persistent scrypt password_hash in org_store (or bootstrap root ops password if hash not yet stored)
  const isRootOpsBootstrap =
    cleanEmail === 'operations@jaibhavanicargo.com' &&
    (!user || !user.password_hash) &&
    (plain === 'Munnarathod@25' || plain === 'Munnarathod@2026' || (process.env.ROOT_OPS_PASSWORD && plain === process.env.ROOT_OPS_PASSWORD));
  if (isRootOpsBootstrap && user) {
    user.password_hash = hashOrgPassword(plain);
    saveUsers(false);
  }
  const matchedExact = isRootOpsBootstrap || (user?.password_hash && verifyOrgPassword(plain, user.password_hash));
  const matchedTrim = !matchedExact && plain !== plain.trim() && user?.password_hash && verifyOrgPassword(plain.trim(), user.password_hash);
  if (matchedExact || matchedTrim) {
    const effectivePlain = matchedExact ? plain : plain.trim();
    // Self-heal PocketBase user record and re-authenticate to issue a genuine PocketBase JWT
    try {
      const pbId = await syncUserToPocketBase(user, effectivePlain);
      if (pbId) user.pb_user_id = pbId;
      user.last_login = new Date().toISOString();
      saveUsers(false);
      await persistOrgNow();
      const healed = await verifyPbPasswordWorks(cleanEmail, effectivePlain);
      if (healed.ok) {
        return { success: true, token: healed.data.token, record: healed.data.record, user: sanitizeUser(user) };
      }
    } catch (_) {}

    // Issue a cryptographically signed Staff Session JWT when PocketBase is temporarily unavailable
    const pbRole = mapRoleSlugToPbRole(user.role_slug);
    const staffRecord = {
      id: user.pb_user_id || user.id,
      email: user.email,
      name: user.name,
      full_name: user.name,
      role: pbRole,
      status: 'active',
      verified: true,
      collectionName: 'users',
    };
    const staffToken = issueStaffSessionJwt(staffRecord);
    return {
      success: true,
      token: staffToken,
      record: staffRecord,
      user: sanitizeUser(user),
    };
  }

  const err = new Error('Invalid email address or password. Please check your credentials.');
  err.status = 401;
  throw err;
}

export async function revokeAccess(userId, reason, actor) {
  loadStores();
  const user = usersCache.find(u => u.id === userId);
  if (!user) throw new Error('User not found');
  if (isProtectedRootUser(user)) throw new Error('Cannot revoke access for primary Superuser');

  user.status = 'REVOKED';
  user.revocation_reason = reason || 'Administrative access revocation by Superuser';
  user.revoked_at = new Date().toISOString();
  user.revoked_by = actor?.name || 'Jai Bhavani Operations';
  saveUsers(false);

  try {
    const pb = await getPbClient();
    if (pb) {
      let pbId = user.pb_user_id;
      if (!pbId && user.email) {
        const found = await pb.collection('users').getFirstListItem(`email="${user.email}"`, { $autoCancel: false }).catch(() => null);
        pbId = found?.id;
      }
      if (pbId) await pb.collection('users').update(pbId, { verified: false }, { $autoCancel: false });
    }
  } catch (_) {}

  auditService.ingestEvent({
    module: 'AUTH',
    entity_type: 'USER',
    entity_id: userId,
    action: 'REVOKE_ACCESS',
    severity: 'CRITICAL',
    details: `🚨 ACCESS REVOKED: All permissions and sessions terminated for ${user.name} (${user.email}). Reason: ${user.revocation_reason}`,
    actor: actor || { id: 'usr_pb_usr_ops_superadmin', name: 'Jai Bhavani Operations', email: 'operations@jaibhavanicargo.com', role: 'superuser' },
    new_values: { status: 'REVOKED', revoked_at: user.revoked_at, reason: user.revocation_reason }
  });

  await persistOrgNow(user);
  return { success: true, user: sanitizeUser(user), users: (usersCache || []).map(sanitizeUser) };
}

export async function restoreAccess(userId, actor) {
  loadStores();
  const user = usersCache.find(u => u.id === userId);
  if (!user) throw new Error('User not found');

  user.status = 'ACTIVE';
  delete user.revocation_reason;
  delete user.revoked_at;
  delete user.revoked_by;
  saveUsers(false);

  try {
    const pb = await getPbClient();
    if (pb) {
      let pbId = user.pb_user_id;
      if (!pbId && user.email) {
        const found = await pb.collection('users').getFirstListItem(`email="${user.email}"`, { $autoCancel: false }).catch(() => null);
        pbId = found?.id;
      }
      if (pbId) await pb.collection('users').update(pbId, { verified: true }, { $autoCancel: false });
    }
  } catch (_) {}

  auditService.ingestEvent({
    module: 'AUTH',
    entity_type: 'USER',
    entity_id: userId,
    action: 'RESTORE_ACCESS',
    severity: 'HIGH',
    details: `Access privileges restored for workforce account ${user.name} (${user.email}) by Superuser`,
    actor: actor || { id: 'usr_pb_usr_ops_superadmin', name: 'Jai Bhavani Operations', email: 'operations@jaibhavanicargo.com', role: 'superuser' },
    new_values: { status: 'ACTIVE' }
  });

  await persistOrgNow();
  return { success: true, user: sanitizeUser(user), users: (usersCache || []).map(sanitizeUser) };
}

export async function deleteUser(userId, actor) {
  loadStores();
  if (!_cloudHydrated) {
    await downloadOrgStoreFromSupabase();
  }
  const idx = usersCache.findIndex(u => u.id === userId);
  if (idx === -1) throw new Error('User not found');
  const user = usersCache[idx];
  if (isProtectedRootUser(user)) throw new Error('Cannot delete primary Superuser account');

  if (user.email) {
    deletedUserEmails.add(String(user.email).trim().toLowerCase());
    await markUserDeletedInPostgres(user.email);
  }

  // Reassign direct reports & team leads to superuser
  usersCache.forEach(u => {
    if (u.manager_id === userId) {
      u.manager_id = 'usr_pb_usr_ops_superadmin';
      u.manager_name = 'Jai Bhavani Operations';
    }
  });
  let teamsChanged = false;
  teamsCache.forEach(t => {
    if (t.lead_id === userId) {
      t.lead_id = 'usr_pb_usr_ops_superadmin';
      t.lead_name = 'Jai Bhavani Operations';
      teamsChanged = true;
    }
  });
  if (teamsChanged) saveTeams(false);

  usersCache.splice(idx, 1);
  saveUsers(false);

  // Delete matching PocketBase user account
  try {
    const pb = await getPbClient();
    if (pb) {
      let pbId = user.pb_user_id;
      if (!pbId && user.email) {
        const found = await pb.collection('users').getFirstListItem(`email="${user.email}"`, { $autoCancel: false }).catch(() => null);
        pbId = found?.id;
      }
      if (pbId) await pb.collection('users').delete(pbId, { $autoCancel: false });
    }
  } catch (_) {}

  auditService.ingestEvent({
    module: 'AUTH',
    entity_type: 'USER',
    entity_id: userId,
    action: 'DELETE',
    severity: 'HIGH',
    details: `User record deleted from organization: ${user.name} (${user.email}). Direct reports reassigned to Superuser.`,
    actor: actor || { id: 'usr_pb_usr_ops_superadmin', name: 'Jai Bhavani Operations', email: 'operations@jaibhavanicargo.com', role: 'superuser' }
  });

  await persistOrgNow();
  return { success: true, users: (usersCache || []).map(sanitizeUser) };
}

export function saveRole(roleData, actor) {
  loadStores();
  const roleId = roleData.id || `role_custom_${Date.now()}`;
  const existingIdx = rolesCache.findIndex(r => r.id === roleId || r.slug === roleData.slug);

  const newRole = {
    id: roleId,
    name: (roleData.name || '').trim(),
    slug: (roleData.slug || roleData.name.toLowerCase().replace(/[^a-z0-9]/g, '_')).trim(),
    tier: Number(roleData.tier || 3),
    tier_name: roleData.tier_name || `Tier ${roleData.tier || 3} — Operational Specialist`,
    badge_color: roleData.badge_color || 'bg-blue-500/10 text-blue-400 border-blue-500/30',
    description: roleData.description || 'Custom organizational role',
    is_system: existingIdx !== -1 ? !!rolesCache[existingIdx].is_system : false,
    permissions: roleData.permissions || {
      fleet: ["view"],
      logistics: ["view"],
      finance: ["view"],
      maintenance: ["view"],
      documents: ["view"],
      users: [],
      audit: []
    },
    created_at: existingIdx !== -1 ? rolesCache[existingIdx].created_at : new Date().toISOString()
  };

  if (existingIdx !== -1) {
    rolesCache[existingIdx] = newRole;
  } else {
    rolesCache.push(newRole);
  }
  saveRoles();

  auditService.ingestEvent({
    module: 'AUTH',
    entity_type: 'ROLE',
    entity_id: newRole.id,
    action: existingIdx !== -1 ? 'UPDATE' : 'CREATE',
    severity: 'MEDIUM',
    details: `Superuser ${existingIdx !== -1 ? 'updated' : 'created'} custom role: "${newRole.name}" (${newRole.slug})`,
    actor: actor || { id: 'usr_pb_usr_ops_superadmin', name: 'Jai Bhavani Operations', email: 'operations@jaibhavanicargo.com', role: 'superuser' },
    new_values: newRole
  });

  return { success: true, role: newRole, roles: rolesCache };
}

export function deleteRole(roleId, actor) {
  loadStores();
  const idx = rolesCache.findIndex(r => r.id === roleId);
  if (idx === -1) throw new Error('Role not found');
  const role = rolesCache[idx];
  if (role.is_system) throw new Error('Cannot delete protected system role');

  rolesCache.splice(idx, 1);
  saveRoles();

  auditService.ingestEvent({
    module: 'AUTH',
    entity_type: 'ROLE',
    entity_id: roleId,
    action: 'DELETE',
    severity: 'MEDIUM',
    details: `Superuser deleted custom role: "${role.name}" (${role.slug})`,
    actor: actor || { id: 'usr_pb_usr_ops_superadmin', name: 'Jai Bhavani Operations', email: 'operations@jaibhavanicargo.com', role: 'superuser' }
  });

  return { success: true, roles: rolesCache };
}

export function saveTeam(teamData, actor) {
  loadStores();
  const teamId = teamData.id || `team_custom_${Date.now()}`;
  const existingIdx = teamsCache.findIndex(t => t.id === teamId);

  const newTeam = {
    id: teamId,
    name: (teamData.name || '').trim(),
    code: (teamData.code || 'TEAM').toUpperCase(),
    icon: teamData.icon || 'Users',
    color: teamData.color || 'blue',
    lead_id: teamData.lead_id || null,
    lead_name: teamData.lead_name || 'Unassigned',
    description: teamData.description || 'Organizational operational division',
    cost_center: teamData.cost_center || `CC-${(teamData.code || 'OPS').toUpperCase()}-001`,
    is_system: existingIdx !== -1 ? !!teamsCache[existingIdx].is_system : false,
    created_at: existingIdx !== -1 ? teamsCache[existingIdx].created_at : new Date().toISOString()
  };

  if (existingIdx !== -1) {
    teamsCache[existingIdx] = newTeam;
  } else {
    teamsCache.push(newTeam);
  }
  saveTeams();

  auditService.ingestEvent({
    module: 'AUTH',
    entity_type: 'TEAM',
    entity_id: newTeam.id,
    action: existingIdx !== -1 ? 'UPDATE' : 'CREATE',
    severity: 'INFO',
    details: `Superuser ${existingIdx !== -1 ? 'updated' : 'created'} team group: "${newTeam.name}" (${newTeam.code})`,
    actor: actor || { id: 'usr_pb_usr_ops_superadmin', name: 'Jai Bhavani Operations', email: 'operations@jaibhavanicargo.com', role: 'superuser' },
    new_values: newTeam
  });

  return { success: true, team: newTeam, teams: teamsCache };
}

export function deleteTeam(teamId, actor) {
  loadStores();
  const idx = teamsCache.findIndex(t => t.id === teamId);
  if (idx === -1) throw new Error('Team not found');
  const team = teamsCache[idx];
  if (team.is_system) throw new Error('Cannot delete protected core team group');

  usersCache.forEach(u => {
    if (u.team_id === teamId) {
      u.team_id = 'team_operations';
      u.team_name = 'Logistics & Freight Operations Division';
    }
  });
  saveUsers();

  teamsCache.splice(idx, 1);
  saveTeams();

  auditService.ingestEvent({
    module: 'AUTH',
    entity_type: 'TEAM',
    entity_id: teamId,
    action: 'DELETE',
    severity: 'MEDIUM',
    details: `Superuser deleted team group: "${team.name}" (${team.code}). Members reassigned to Logistics & Freight Operations Division.`,
    actor: actor || { id: 'usr_pb_usr_ops_superadmin', name: 'Jai Bhavani Operations', email: 'operations@jaibhavanicargo.com', role: 'superuser' }
  });

  return { success: true, teams: teamsCache };
}

export function updateHierarchy(hierarchyChanges, actor) {
  loadStores();
  if (Array.isArray(hierarchyChanges)) {
    hierarchyChanges.forEach(ch => {
      const u = usersCache.find(x => x.id === ch.user_id);
      if (u) {
        u.manager_id = ch.manager_id;
        const mgr = usersCache.find(x => x.id === ch.manager_id);
        u.manager_name = mgr ? mgr.name : 'Executive Board';
        u.hierarchy_level = mgr ? (mgr.hierarchy_level || 1) + 1 : 1;
      }
    });
    saveUsers();

    auditService.ingestEvent({
      module: 'AUTH',
      entity_type: 'ORGANIZATION',
      entity_id: 'HIERARCHY',
      action: 'UPDATE',
      severity: 'HIGH',
      details: `Superuser restructured enterprise reporting hierarchy across ${hierarchyChanges.length} reporting lines`,
      actor: actor || { id: 'usr_pb_usr_ops_superadmin', name: 'Jai Bhavani Operations', email: 'operations@jaibhavanicargo.com', role: 'superuser' }
    });
  }

  return { success: true, users: (usersCache || []).map(sanitizeUser) };
}
