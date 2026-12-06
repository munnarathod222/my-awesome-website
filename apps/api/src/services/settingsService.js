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
  ops_defaults: {
    lrPrefix: 'JBC/26-27/',
    defaultFuelRate: 92.5,
    paymentTermsDays: 30,
    slaHours: 4,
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
  // 1. Try Supabase company_settings
  try {
    const db = getWorkforceDb();
    if (db.isConfigured()) {
      const rows = await db.select('company_settings', { select: '*', id: 'eq.companysettings', limit: '1' });
      if (Array.isArray(rows) && rows[0]) {
        return { ...DEFAULT_COMPANY_SETTINGS, ...rows[0] };
      }
    }
  } catch (_) {}

  // 2. Try PocketBase company_settings
  try {
    const rec = await pb.collection('company_settings').getOne('companysettings', { $autoCancel: false });
    if (rec) {
      let extra = {};
      try { if (rec.notes && String(rec.notes).startsWith('{')) extra = JSON.parse(rec.notes); } catch (_) {}
      return {
        ...DEFAULT_COMPANY_SETTINGS,
        ...extra,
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
  const local = readJson(COMPANY_FILE, null);
  return local ? { ...DEFAULT_COMPANY_SETTINGS, ...local } : DEFAULT_COMPANY_SETTINGS;
}

export async function saveCompanySettings(data = {}) {
  const existing = await getCompanySettings();
  const now = new Date().toISOString();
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
    ops_defaults: { ...(existing.ops_defaults || {}), ...(data.ops_defaults || {}) },
    alert_prefs: { ...(existing.alert_prefs || {}), ...(data.alert_prefs || {}) },
    updated_at: now,
  };

  // 1. Supabase company_settings
  try {
    const db = getWorkforceDb();
    if (db.isConfigured()) {
      await db.upsert('company_settings', merged, 'id');
    }
  } catch (_) {}

  // 2. PocketBase company_settings (keeps CompanyContext & Corporate Branding Studio in sync!)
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
        ops_defaults: merged.ops_defaults,
        alert_prefs: merged.alert_prefs,
      }),
    }, { $autoCancel: false });
  } catch (_) {}

  // 3. Local JSON cache
  writeJson(COMPANY_FILE, merged);
  return merged;
}
