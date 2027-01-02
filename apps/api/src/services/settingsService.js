import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pb from '../utils/pocketbaseClient.js';
import getWorkforceDb from './supabaseWorkforceClient.js';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../../../data');
const PROFILES_FILE = path.join(DATA_DIR, 'user_profiles.json');
const COMPANY_FILE = path.join(DATA_DIR, 'company_settings.json');

export const DEFAULT_COMPANY_SETTINGS = {
  id: 'companysettings',
  company_name: 'JAI BHAVANI CARGO',
  tagline: 'Enterprise Fleet & Logistics',
  gstin: '',
  pan: '',
  udyam_number: '',
  address: 'Plot No. 12, Commercial Transport Nagar',
  city: 'Hyderabad',
  state: 'Telangana',
  pincode: '500040',
  phone: '+91 99086 52525',
  email: 'operations@jaibhavanicargo.com',
  website: 'https://www.jaibhavanicargo.com',
  logo_url: '',
  company_stamp_url: '',
  bank_name: '',
  account_name: 'JAI BHAVANI CARGO',
  account_number: '',
  ifsc_code: '',
  branch_name: '',
  signatory_name: 'Vinod Kumar Rathod',
  signatory_title: 'Authorized Signatory',
  monthly_revenue_target: null,
  monthly_trip_target: 10,
  ops_defaults: {
    lrPrefix: 'JBC/26-27/',
    defaultFuelRate: 92.5,
    paymentTermsDays: 30,
    slaHours: 4,
    monthly_revenue_target: null,
    monthly_trip_target: 10,
  },
  alert_prefs: {
    emailAlerts: true,
    whatsappAlerts: true,
    ownerInboxEscalations: true,
    docExpiryWarningDays: 30,
  },
};

function readJson(file, fallback) {
  try {
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (_) {}
  return fallback;
}

function writeJson(file, data) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
  } catch (_) {}
}

let pbProfilesReady = false;
async function ensurePbProfilesCollection() {
  if (pbProfilesReady) return true;
  try {
    await pb.collections.getOne('user_profiles', { $autoCancel: false });
    pbProfilesReady = true;
    return true;
  } catch {
    try {
      await pb.collections.create({
        name: 'user_profiles',
        type: 'base',
        fields: [
          { name: 'user_email', type: 'text', required: true },
          { name: 'user_id', type: 'text', required: false },
          { name: 'payload', type: 'json', required: false },
        ],
      }, { $autoCancel: false });
      pbProfilesReady = true;
      return true;
    } catch (e) {
      logger.warn('[SettingsService] PB user_profiles init warning:', e.message);
      return false;
    }
  }
}

export async function getUserProfile({ userId = '', userEmail = '' } = {}) {
  const email = String(userEmail || '').trim().toLowerCase();
  const uid = String(userId || '').trim();

  // 1. Try Supabase user_profiles
  try {
    const db = getWorkforceDb();
    if (db.isConfigured() && (email || uid)) {
      const q = email ? { user_email: `eq.${email}`, limit: '1' } : { user_id: `eq.${uid}`, limit: '1' };
      const rows = await db.select('user_profiles', { select: '*', ...q });
      if (Array.isArray(rows) && rows[0]) return rows[0];
    }
  } catch (_) {}

  // 2. Try PocketBase user_profiles
  if (await ensurePbProfilesCollection()) {
    try {
      const filter = email
        ? `user_email="${email.replace(/"/g, '')}"`
        : `user_id="${uid.replace(/"/g, '')}"`;
      const found = await pb.collection('user_profiles').getList(1, 1, { filter, $autoCancel: false }).catch(() => null);
      if (found?.items?.[0]) {
        const p = found.items[0].payload;
        return typeof p === 'string' ? JSON.parse(p) : p;
      }
    } catch (_) {}
  }

  // 3. Try local JSON cache
  const all = readJson(PROFILES_FILE, []);
  const match = (Array.isArray(all) ? all : []).find(
    (p) => (email && String(p.email || p.user_email || '').toLowerCase() === email) || (uid && p.user_id === uid)
  );
  return match || null;
}

export async function saveUserProfile({ userId = '', userEmail = '', data = {} } = {}) {
  const email = String(userEmail || data.email || '').trim().toLowerCase();
  const uid = String(userId || data.user_id || `usr_${Date.now()}`).trim();
  const firstName = String(data.first_name || '').trim();
  const lastName = String(data.last_name || '').trim();
  const fullName = String(data.full_name || `${firstName} ${lastName}`).trim();
  const now = new Date().toISOString();

  const existing = await getUserProfile({ userId: uid, userEmail: email });
  const profile = {
    id: existing?.id || uid,
    user_id: uid,
    user_email: email,
    email,
    first_name: firstName || existing?.first_name || '',
    last_name: lastName !== undefined ? lastName : (existing?.last_name || ''),
    full_name: fullName || existing?.full_name || 'Jai Bhavani Operations',
    designation: String(data.designation ?? data.job_title ?? existing?.designation ?? 'Chief Operations Officer (COO)').trim(),
    job_title: String(data.job_title ?? data.designation ?? existing?.job_title ?? 'Chief Operations Officer (COO)').trim(),
    department: String(data.department ?? existing?.department ?? 'Fleet Operations').trim(),
    phone: String(data.phone ?? data.phone_number ?? existing?.phone ?? '').trim(),
    phone_number: String(data.phone_number ?? data.phone ?? existing?.phone_number ?? '').trim(),
    company_name: String(data.company_name ?? existing?.company_name ?? 'JAI BHAVANI CARGO').trim(),
    address: String(data.address ?? existing?.address ?? '').trim(),
    city: String(data.city ?? existing?.city ?? '').trim(),
    state: String(data.state ?? existing?.state ?? '').trim(),
    postal_code: String(data.postal_code ?? data.pincode ?? existing?.postal_code ?? '').trim(),
    avatar_url: String(data.avatar_url ?? data.profile_picture ?? existing?.avatar_url ?? '').trim(),
    profile_picture: String(data.profile_picture ?? data.avatar_url ?? existing?.profile_picture ?? '').trim(),
    signature_url: String(data.signature_url ?? existing?.signature_url ?? '').trim(),
    status: String(data.status || existing?.status || 'active').trim(),
    updated_at: now,
    updated: now,
  };

  // 1. Supabase user_profiles
  try {
    const db = getWorkforceDb();
    if (db.isConfigured()) {
      await db.upsert('user_profiles', {
        id: profile.id,
        user_id: profile.user_id,
        user_email: profile.user_email,
        first_name: profile.first_name,
        last_name: profile.last_name,
        full_name: profile.full_name,
        designation: profile.designation,
        department: profile.department,
        phone: profile.phone,
        address: profile.address,
        city: profile.city,
        state: profile.state,
        pincode: profile.postal_code,
        avatar_url: profile.avatar_url,
        signature_url: profile.signature_url,
        status: profile.status,
        updated_at: now,
      }, 'user_email');
    }
  } catch (_) {}

  // 2. PocketBase user_profiles
  if (await ensurePbProfilesCollection()) {
    try {
      const filter = email
        ? `user_email="${email.replace(/"/g, '')}"`
        : `user_id="${uid.replace(/"/g, '')}"`;
      const found = await pb.collection('user_profiles').getList(1, 1, { filter, $autoCancel: false }).catch(() => null);
      const body = { user_email: email || uid, user_id: uid, payload: profile };
      if (found?.items?.[0]) {
        await pb.collection('user_profiles').update(found.items[0].id, body, { $autoCancel: false });
      } else {
        await pb.collection('user_profiles').create(body, { $autoCancel: false });
      }
    } catch (_) {}
  }

  // 3. Local JSON cache
  const all = readJson(PROFILES_FILE, []);
  const list = Array.isArray(all) ? all : [];
  const idx = list.findIndex((p) => (email && String(p.user_email || '').toLowerCase() === email) || p.user_id === uid);
  if (idx >= 0) list[idx] = profile;
  else list.unshift(profile);
  writeJson(PROFILES_FILE, list);

  return profile;
}

export async function getCompanySettings() {
  let sbRow = null;
  let pbSettings = null;

  // 1. Try Supabase company_settings
  try {
    const db = getWorkforceDb();
    if (db.isConfigured()) {
      const rows = await db.select('company_settings', { select: '*', id: 'eq.companysettings', limit: '1' });
      if (Array.isArray(rows) && rows[0]) sbRow = rows[0];
    }
  } catch (_) {}

  // 2. Always check PocketBase company_settings so notes JSON targets (monthly_revenue_target / monthly_trip_target) never get masked by Supabase
  try {
    const rec = await pb.collection('company_settings').getOne('companysettings', { $autoCancel: false });
    if (rec) {
      let extra = {};
      try { if (rec.notes && String(rec.notes).startsWith('{')) extra = JSON.parse(rec.notes); } catch (_) {}
      const extraOps = extra.ops_defaults && typeof extra.ops_defaults === 'object' ? extra.ops_defaults : {};
      pbSettings = {
        ...extra,
        ops_defaults: { ...(DEFAULT_COMPANY_SETTINGS.ops_defaults || {}), ...extraOps },
        monthly_revenue_target: extra.monthly_revenue_target ?? extraOps.monthly_revenue_target ?? null,
        monthly_trip_target: extra.monthly_trip_target ?? extraOps.monthly_trip_target ?? null,
        company_name: rec.company_name || DEFAULT_COMPANY_SETTINGS.company_name,
        address: rec.company_address || extra.address || DEFAULT_COMPANY_SETTINGS.address,
        phone: rec.company_phone || extra.phone || DEFAULT_COMPANY_SETTINGS.phone,
        email: rec.company_email || extra.email || DEFAULT_COMPANY_SETTINGS.email,
        website: rec.company_website || extra.website || DEFAULT_COMPANY_SETTINGS.website,
        gstin: rec.company_gstin || extra.gstin || '',
        bank_name: rec.bank_name || extra.bank_name || '',
        account_name: rec.account_name || extra.account_name || '',
        account_number: rec.account_number || extra.account_number || '',
        ifsc_code: rec.ifsc_code || extra.ifsc_code || '',
        branch_name: rec.branch_name || extra.branch_name || '',
        signatory_name: rec.signatory_name || extra.signatory_name || '',
        signatory_title: rec.signatory_title || extra.signatory_title || '',
        logo_url: rec.company_logo ? pb.files.getURL(rec, rec.company_logo) : (extra.logo_url || ''),
        company_stamp_url: rec.e_signature ? pb.files.getURL(rec, rec.e_signature) : (extra.company_stamp_url || ''),
      };
    }
  } catch (_) {}

  // 3. Local JSON fallback
  const local = readJson(COMPANY_FILE, null) || {};
  const base = sbRow
    ? { ...DEFAULT_COMPANY_SETTINGS, ...local, ...(pbSettings || {}), ...sbRow }
    : (pbSettings ? { ...DEFAULT_COMPANY_SETTINGS, ...local, ...pbSettings } : { ...DEFAULT_COMPANY_SETTINGS, ...local });

  // Merge targets deterministically (prefer newest explicit value across PB notes, ops_defaults, Supabase, local JSON)
  const pickTarget = (key) => {
    const candidates = [
      pbSettings?.[key],
      pbSettings?.ops_defaults?.[key],
      sbRow?.[key],
      sbRow?.ops_defaults?.[key],
      local?.[key],
      local?.ops_defaults?.[key],
    ];
    for (const v of candidates) {
      if (v === null) return null;
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) return n;
    }
    return DEFAULT_COMPANY_SETTINGS[key];
  };
  const revT = pickTarget('monthly_revenue_target');
  const tripT = pickTarget('monthly_trip_target') || 10;
  return {
    ...base,
    monthly_revenue_target: revT,
    monthly_trip_target: tripT,
    ops_defaults: {
      ...(DEFAULT_COMPANY_SETTINGS.ops_defaults || {}),
      ...(local.ops_defaults || {}),
      ...(pbSettings?.ops_defaults || {}),
      ...(sbRow?.ops_defaults || {}),
      monthly_revenue_target: revT,
      monthly_trip_target: tripT,
    },
  };
}

export async function saveCompanySettings(data = {}) {
  const existing = await getCompanySettings();
  const now = new Date().toISOString();
  const hasRevKey = Object.prototype.hasOwnProperty.call(data, 'monthly_revenue_target');
  const hasTripKey = Object.prototype.hasOwnProperty.call(data, 'monthly_trip_target');
  const cleanRev = hasRevKey
    ? (data.monthly_revenue_target === null || Number(data.monthly_revenue_target) <= 0 ? null : Math.round(Number(data.monthly_revenue_target)))
    : (existing.monthly_revenue_target ?? null);
  const cleanTrip = hasTripKey
    ? Math.max(1, Math.round(Number(data.monthly_trip_target) || 10))
    : Math.max(1, Math.round(Number(existing.monthly_trip_target) || 10));

  const mergedOps = {
    ...(existing.ops_defaults || {}),
    ...(data.ops_defaults || {}),
    monthly_revenue_target: cleanRev,
    monthly_trip_target: cleanTrip,
  };

  const merged = {
    ...existing,
    ...data,
    id: 'companysettings',
    company_name: String(data.company_name ?? existing.company_name ?? 'JAI BHAVANI CARGO').trim(),
    gstin: String(data.gstin ?? data.company_gstin ?? existing.gstin ?? '').trim().toUpperCase(),
    pan: String(data.pan ?? existing.pan ?? '').trim().toUpperCase(),
    udyam_number: String(data.udyam_number ?? existing.udyam_number ?? '').trim().toUpperCase(),
    address: String(data.address ?? data.company_address ?? existing.address ?? '').trim(),
    city: String(data.city ?? existing.city ?? '').trim(),
    state: String(data.state ?? existing.state ?? '').trim(),
    pincode: String(data.pincode ?? existing.pincode ?? '').trim(),
    phone: String(data.phone ?? data.company_phone ?? existing.phone ?? '').trim(),
    email: String(data.email ?? data.company_email ?? existing.email ?? '').trim(),
    website: String(data.website ?? data.company_website ?? existing.website ?? '').trim(),
    monthly_revenue_target: cleanRev,
    monthly_trip_target: cleanTrip,
    ops_defaults: mergedOps,
    alert_prefs: { ...(existing.alert_prefs || {}), ...(data.alert_prefs || {}) },
    updated_at: now,
  };

  let persistedAny = false;
  let pbErr = null;

  // 1. Supabase company_settings (strip unknown top-level target columns if rejected by falling back to ops_defaults)
  try {
    const db = getWorkforceDb();
    if (db.isConfigured()) {
      await db.upsert('company_settings', merged, 'id').catch(async () => {
        const sbSafe = { ...merged };
        delete sbSafe.monthly_revenue_target;
        delete sbSafe.monthly_trip_target;
        await db.upsert('company_settings', sbSafe, 'id');
      });
      persistedAny = true;
    }
  } catch (e) {
    logger.warn('[SettingsService] Supabase company_settings upsert warning:', e?.message || e);
  }

  // 2. PocketBase company_settings (PRIMARY permanent store for notes JSON targets!)
  try {
    await pb.collection('company_settings').update('companysettings', {
      company_name: merged.company_name,
      company_address: merged.address,
      company_phone: merged.phone,
      company_email: merged.email,
      company_website: merged.website,
      company_gstin: merged.gstin,
      bank_name: merged.bank_name || '',
      account_name: merged.account_name || '',
      account_number: merged.account_number || '',
      ifsc_code: merged.ifsc_code || '',
      branch_name: merged.branch_name || '',
      signatory_name: merged.signatory_name || '',
      signatory_title: merged.signatory_title || '',
      notes: JSON.stringify({
        tagline: merged.tagline,
        pan: merged.pan,
        udyam_number: merged.udyam_number,
        city: merged.city,
        state: merged.state,
        pincode: merged.pincode,
        logo_url: merged.logo_url,
        company_stamp_url: merged.company_stamp_url,
        monthly_revenue_target: merged.monthly_revenue_target,
        monthly_trip_target: merged.monthly_trip_target,
        ops_defaults: merged.ops_defaults,
        alert_prefs: merged.alert_prefs,
        updated_at: now,
      }),
    }, { $autoCancel: false });
    persistedAny = true;
  } catch (e) {
    pbErr = e;
    logger.warn('[SettingsService] PocketBase company_settings update warning:', e?.message || e);
  }

  // 3. Local JSON cache
  writeJson(COMPANY_FILE, merged);
  if (!persistedAny && pbErr) {
    throw new Error('Failed to persist company settings to database: ' + (pbErr.message || pbErr));
  }
  return merged;
}

const PAYMENT_ACCOUNTS_KEY = 'COMPANY_PAYMENT_ACCOUNTS_V1';
const PAYMENT_ACCOUNTS_FILE = path.join(DATA_DIR, 'payment_accounts.json');
const PAYMENT_IMG_DIR = process.env.PB_DATA_DIR
  ? path.join(process.env.PB_DATA_DIR, 'payment_accounts')
  : path.join(DATA_DIR, 'payment_accounts');

function normalizePaymentAccount(item = {}, index = 0) {
  const id = String(item.id || `pa_${Date.now()}_${index}`).trim();
  const bankName = String(item.bank_name || '').trim();
  const accountHolder = String(item.account_holder || item.account_name || '').trim();
  return {
    id,
    label: String(item.label || (bankName ? `${bankName}${accountHolder ? ` (${accountHolder})` : ''}` : `Account ${index + 1}`)).trim(),
    account_holder: accountHolder,
    bank_name: bankName,
    account_number: String(item.account_number || '').trim(),
    ifsc_code: String(item.ifsc_code || '').trim().toUpperCase(),
    branch_name: String(item.branch_name || '').trim(),
    address: String(item.address || '').trim(),
    upi_id: String(item.upi_id || '').trim(),
    upi_mobile: String(item.upi_mobile || '').trim(),
    phonepe_qr_url: String(item.phonepe_qr_url || '').trim(),
    cheque_leaf_url: String(item.cheque_leaf_url || '').trim(),
    is_default: Boolean(item.is_default),
    created_at: item.created_at || new Date().toISOString(),
    updated_at: item.updated_at || new Date().toISOString(),
  };
}

export async function getPaymentAccounts() {
  let payload = null;

  // 1. Try PocketBase company_settings JSON ledger
  try {
    const rec = await pb.collection('company_settings').getFirstListItem(
      `company_name="${PAYMENT_ACCOUNTS_KEY}"`,
      { $autoCancel: false }
    );
    if (rec?.company_docs_json) {
      const parsed = typeof rec.company_docs_json === 'string'
        ? JSON.parse(rec.company_docs_json)
        : rec.company_docs_json;
      if (parsed && Array.isArray(parsed.accounts)) {
        payload = parsed;
      }
    }
  } catch (_) {}

  // 2. Fallback to local JSON
  if (!payload) {
    const local = readJson(PAYMENT_ACCOUNTS_FILE, null);
    if (local && Array.isArray(local.accounts)) {
      payload = local;
    }
  }

  // 3. Auto-seed from legacy company_settings bank fields if empty
  if (!payload || !payload.accounts.length) {
    const company = await getCompanySettings().catch(() => DEFAULT_COMPANY_SETTINGS);
    if (company?.bank_name || company?.account_number) {
      const seeded = normalizePaymentAccount({
        id: 'pa_default_seeded',
        account_holder: company.account_name || company.company_name || 'JAI BHAVANI CARGO',
        bank_name: company.bank_name || '',
        account_number: company.account_number || '',
        ifsc_code: company.ifsc_code || '',
        branch_name: company.branch_name || '',
        address: [company.address, company.city, company.state, company.pincode].filter(Boolean).join(', '),
        upi_mobile: String(company.phone || '').replace(/[^\d+]/g, ''),
        is_default: true,
      }, 0);
      return { accounts: [seeded], defaultAccountId: seeded.id };
    }
    return { accounts: [], defaultAccountId: '' };
  }

  let accounts = payload.accounts.map((a, idx) => normalizePaymentAccount(a, idx));
  let defaultId = String(payload.defaultAccountId || '').trim();
  if (accounts.length > 0 && !accounts.some((a) => a.id === defaultId || a.is_default)) {
    defaultId = accounts[0].id;
  }
  accounts = accounts.map((a) => ({
    ...a,
    is_default: defaultId ? a.id === defaultId : a.is_default,
  }));
  const active = accounts.find((a) => a.is_default) || accounts[0];
  return { accounts, defaultAccountId: active ? active.id : '' };
}

export async function savePaymentAccounts(accounts = [], defaultAccountId = '') {
  let list = (Array.isArray(accounts) ? accounts : []).map((a, idx) => normalizePaymentAccount(a, idx));
  let resolvedDefaultId = String(defaultAccountId || '').trim();
  if (list.length > 0) {
    if (!resolvedDefaultId || !list.some((a) => a.id === resolvedDefaultId)) {
      const flagged = list.find((a) => a.is_default);
      resolvedDefaultId = flagged ? flagged.id : list[0].id;
    }
    list = list.map((a) => ({ ...a, is_default: a.id === resolvedDefaultId }));
  } else {
    resolvedDefaultId = '';
  }

  const payload = {
    accounts: list,
    defaultAccountId: resolvedDefaultId,
    updated_at: new Date().toISOString(),
  };

  // 1. PocketBase company_settings JSON ledger
  try {
    let existing = null;
    try {
      existing = await pb.collection('company_settings').getFirstListItem(
        `company_name="${PAYMENT_ACCOUNTS_KEY}"`,
        { $autoCancel: false }
      );
    } catch (_) {}

    if (existing?.id) {
      await pb.collection('company_settings').update(existing.id, {
        company_docs_json: JSON.stringify(payload),
      }, { $autoCancel: false });
    } else {
      await pb.collection('company_settings').create({
        company_name: PAYMENT_ACCOUNTS_KEY,
        company_docs_json: JSON.stringify(payload),
      }, { $autoCancel: false });
    }
  } catch (err) {
    logger.warn(`[SettingsService] PB savePaymentAccounts warning: ${err.message}`);
  }

  // 2. Local JSON fallback
  writeJson(PAYMENT_ACCOUNTS_FILE, payload);

  // 3. Sync Default account to legacy company_settings bank fields
  const active = list.find((a) => a.is_default);
  if (active) {
    await saveCompanySettings({
      bank_name: active.bank_name,
      account_name: active.account_holder,
      account_number: active.account_number,
      ifsc_code: active.ifsc_code,
      branch_name: active.branch_name,
    }).catch(() => {});
  }

  return payload;
}

export function savePaymentAccountImage(buffer, originalName = 'image.png') {
  if (!fs.existsSync(PAYMENT_IMG_DIR)) {
    fs.mkdirSync(PAYMENT_IMG_DIR, { recursive: true });
  }
  const extMatch = String(originalName || '').toLowerCase().match(/\.(png|jpe?g|webp|gif)$/);
  const ext = extMatch ? `.${extMatch[1]}` : '.png';
  const safeName = `pa_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`;
  const fullPath = path.join(PAYMENT_IMG_DIR, safeName);
  try {
    fs.writeFileSync(fullPath, buffer);
  } catch (_) {}
  const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg'
    : ext === '.webp' ? 'image/webp'
    : ext === '.gif' ? 'image/gif'
    : 'image/png';
  return {
    filename: safeName,
    url: `data:${mime};base64,${buffer.toString('base64')}`,
  };
}

export function getPaymentAccountImagePath(filename = '') {
  const safe = path.basename(String(filename || ''));
  if (!safe || !/^[a-zA-Z0-9._-]+$/.test(safe)) return null;
  const fullPath = path.join(PAYMENT_IMG_DIR, safe);
  if (!fs.existsSync(fullPath)) return null;
  return fullPath;
}
