/**
 * dockClosureService.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Client Holiday & Dock-Closure Calendar Engine.
 * Evaluates 4 tiers in priority order:
 *   1. LOCATION (saved warehouse/site specific shutdown)
 *   2. CLIENT   (organization-wide shutdown)
 *   3. STATE    (Karnataka KA, Maharashtra MH, Tamil Nadu TN, Telangana TS)
 *   4. NATIONAL (India gazetted holidays)
 * Plus weekly dock operating_hours from custom_locations JSONB.
 */

import pb from '../utils/pocketbaseClient.js';
import getWorkforceDb from './supabaseWorkforceClient.js';

const STATE_NAME_TO_CODE = {
  karnataka: 'KA', ka: 'KA',
  maharashtra: 'MH', mh: 'MH',
  'tamil nadu': 'TN', tamilnadu: 'TN', tn: 'TN',
  telangana: 'TS', ts: 'TS', tg: 'TS',
};

const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

function getDb() {
  const db = getWorkforceDb();
  if (!db.isConfigured()) {
    const err = new Error('Supabase workforce DB is not configured.');
    err.statusCode = 503;
    throw err;
  }
  return db;
}

export function normalizeStateCode(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return null;
  if (STATE_NAME_TO_CODE[s]) return STATE_NAME_TO_CODE[s];
  for (const [k, code] of Object.entries(STATE_NAME_TO_CODE)) {
    if (s.includes(k)) return code;
  }
  return null;
}

export function getSeedHolidaysForYear(year = 2027) {
  const y = Number(year) || 2027;
  const fixed = [
    // National Holidays (India)
    { title: 'Republic Day', scope: 'NATIONAL', state_code: null, date: `${y}-01-26`, is_recurring_annual: true, notes: 'National Holiday — Most docks & plants closed' },
    { title: 'May Day / Labour Day', scope: 'NATIONAL', state_code: null, date: `${y}-05-01`, is_recurring_annual: true, notes: 'Labour Day — Loading/unloading labour unavailable at most hubs' },
    { title: 'Independence Day', scope: 'NATIONAL', state_code: null, date: `${y}-08-15`, is_recurring_annual: true, notes: 'National Holiday — Gates closed nationwide' },
    { title: 'Gandhi Jayanti', scope: 'NATIONAL', state_code: null, date: `${y}-10-02`, is_recurring_annual: true, notes: 'National Holiday — No commercial dock operations' },
    { title: 'Christmas Day', scope: 'NATIONAL', state_code: null, date: `${y}-12-25`, is_recurring_annual: true, notes: 'National / Corporate Holiday' },

    // Karnataka (KA)
    { title: 'Kannada Rajyotsava', scope: 'STATE', state_code: 'KA', date: `${y}-11-01`, is_recurring_annual: true, notes: 'Karnataka State Formation Day — Warehouses closed' },
    { title: 'Makara Sankranti (KA)', scope: 'STATE', state_code: 'KA', date: `${y}-01-15`, is_recurring_annual: true, notes: 'Major Karnataka festival — limited dock staff' },

    // Maharashtra (MH)
    { title: 'Maharashtra Day', scope: 'STATE', state_code: 'MH', date: `${y}-05-01`, is_recurring_annual: true, notes: 'Maharashtra State Day — Plants & MIDC docks closed' },
    { title: 'Chhatrapati Shivaji Maharaj Jayanti', scope: 'STATE', state_code: 'MH', date: `${y}-02-19`, is_recurring_annual: true, notes: 'Maharashtra state holiday' },

    // Tamil Nadu (TN)
    { title: 'Pongal', scope: 'STATE', state_code: 'TN', date: `${y}-01-15`, is_recurring_annual: true, notes: 'Tamil Nadu harvest festival — major shutdown' },
    { title: 'Thiruvalluvar Day', scope: 'STATE', state_code: 'TN', date: `${y}-01-16`, is_recurring_annual: true, notes: 'Tamil Nadu Pongal holiday window' },
    { title: 'Tamil New Year', scope: 'STATE', state_code: 'TN', date: `${y}-04-14`, is_recurring_annual: true, notes: 'Tamil Nadu state holiday' },

    // Telangana (TS)
    { title: 'Telangana Formation Day', scope: 'STATE', state_code: 'TS', date: `${y}-06-02`, is_recurring_annual: true, notes: 'Telangana State Day — industrial areas closed' },
    { title: 'Sankranti / Bhogi (TS)', scope: 'STATE', state_code: 'TS', date: `${y}-01-14`, is_recurring_annual: true, notes: 'Major Telangana festival window' },
  ];

  // Year-specific movable holidays (2026 & 2027 approximations)
  if (y === 2026) {
    fixed.push(
      { title: 'Holi / Dhulivandan', scope: 'NATIONAL', state_code: null, date: '2026-03-04', is_recurring_annual: false, notes: 'Festival holiday — check client gate before dispatch' },
      { title: 'Ugadi (KA/TS)', scope: 'STATE', state_code: 'KA', date: '2026-03-19', is_recurring_annual: false, notes: 'Karnataka New Year' },
      { title: 'Ugadi (TS)', scope: 'STATE', state_code: 'TS', date: '2026-03-19', is_recurring_annual: false, notes: 'Telangana New Year' },
      { title: 'Gudi Padwa (MH)', scope: 'STATE', state_code: 'MH', date: '2026-03-19', is_recurring_annual: false, notes: 'Maharashtra New Year' },
      { title: 'Dr. Ambedkar Jayanti', scope: 'NATIONAL', state_code: null, date: '2026-04-14', is_recurring_annual: true, notes: 'Public holiday' },
      { title: 'Ganesh Chaturthi (MH)', scope: 'STATE', state_code: 'MH', date: '2026-09-14', is_recurring_annual: false, notes: 'Major Maharashtra festival' },
      { title: 'Dussehra / Vijayadashami', scope: 'NATIONAL', state_code: null, date: '2026-10-20', is_recurring_annual: false, notes: 'Most warehouses closed' },
      { title: 'Diwali / Deepavali', scope: 'NATIONAL', state_code: null, date: '2026-11-08', is_recurring_annual: false, notes: 'Major nationwide shutdown' },
    );
  } else if (y === 2027) {
    fixed.push(
      { title: 'Holi', scope: 'NATIONAL', state_code: null, date: '2027-03-22', is_recurring_annual: false, notes: 'Festival holiday' },
      { title: 'Ugadi (KA)', scope: 'STATE', state_code: 'KA', date: '2027-04-07', is_recurring_annual: false, notes: 'Karnataka New Year' },
      { title: 'Ugadi (TS)', scope: 'STATE', state_code: 'TS', date: '2027-04-07', is_recurring_annual: false, notes: 'Telangana New Year' },
      { title: 'Gudi Padwa (MH)', scope: 'STATE', state_code: 'MH', date: '2027-04-07', is_recurring_annual: false, notes: 'Maharashtra New Year' },
      { title: 'Dr. Ambedkar Jayanti', scope: 'NATIONAL', state_code: null, date: '2027-04-14', is_recurring_annual: true, notes: 'Public holiday' },
      { title: 'Ganesh Chaturthi (MH)', scope: 'STATE', state_code: 'MH', date: '2027-09-04', is_recurring_annual: false, notes: 'Major Maharashtra festival' },
      { title: 'Dussehra / Vijayadashami', scope: 'NATIONAL', state_code: null, date: '2027-10-09', is_recurring_annual: false, notes: 'Most warehouses closed' },
      { title: 'Diwali / Deepavali', scope: 'NATIONAL', state_code: null, date: '2027-10-29', is_recurring_annual: false, notes: 'Major nationwide shutdown' },
    );
  }

  return fixed.map((h) => ({
    title: h.title,
    scope: h.scope,
    state_code: h.state_code,
    client_id: null,
    location_id: null,
    start_date: h.date,
    end_date: h.date,
    closure_type: 'FULL_CLOSED',
    open_time: null,
    close_time: null,
    is_recurring_annual: h.is_recurring_annual,
    notes: h.notes,
    source: 'SEED',
    created_by: 'System Seed',
  }));
}

export async function listClosures({ month, from, to, scope, state_code, client_id, location_id } = {}) {
  const db = getDb();
  const params = { select: '*', order: 'start_date.asc,title.asc', limit: '500' };
  if (scope && scope !== 'ALL') params.scope = `eq.${scope}`;
  if (state_code) params.state_code = `eq.${state_code}`;
  if (client_id) params.client_id = `eq.${client_id}`;
  if (location_id) params.location_id = `eq.${location_id}`;

  let rows = (await db.select('dock_closures', params).catch(() => [])) || [];

  let rangeStart = from;
  let rangeEnd = to;
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const [y, m] = month.split('-').map(Number);
    const lastDay = new Date(y, m, 0).getDate();
    rangeStart = `${month}-01`;
    rangeEnd = `${month}-${String(lastDay).padStart(2, '0')}`;
  }

  if (rangeStart && rangeEnd) {
    rows = rows.filter((r) => {
      if (r.start_date <= rangeEnd && r.end_date >= rangeStart) return true;
      if (r.is_recurring_annual) {
        const md = String(r.start_date).slice(5);
        const startYear = rangeStart.slice(0, 4);
        const endYear = rangeEnd.slice(0, 4);
        const c1 = `${startYear}-${md}`;
        const c2 = `${endYear}-${md}`;
        return (c1 >= rangeStart && c1 <= rangeEnd) || (c2 >= rangeStart && c2 <= rangeEnd);
      }
      return false;
    });
  }

  return rows;
}

export async function createClosure(payload, actor = 'Dispatcher') {
  const db = getDb();
  if (!payload.title || !payload.start_date) {
    const err = new Error('Title and start_date are required.');
    err.statusCode = 400;
    throw err;
  }
  const row = {
    title: String(payload.title).trim(),
    scope: payload.scope || 'CLIENT',
    state_code: payload.scope === 'STATE' ? normalizeStateCode(payload.state_code) : null,
    client_id: payload.client_id || null,
    location_id: payload.location_id || null,
    start_date: payload.start_date,
    end_date: payload.end_date || payload.start_date,
    closure_type: payload.closure_type || 'FULL_CLOSED',
    open_time: payload.open_time || null,
    close_time: payload.close_time || null,
    is_recurring_annual: Boolean(payload.is_recurring_annual),
    notes: String(payload.notes || '').trim(),
    source: payload.source || 'MANUAL',
    created_by: actor,
  };
  const inserted = await db.insert('dock_closures', row);
  return inserted?.[0];
}

export async function updateClosure(id, payload) {
  const db = getDb();
  const patch = {};
  for (const k of ['title', 'scope', 'state_code', 'client_id', 'location_id', 'start_date', 'end_date', 'closure_type', 'open_time', 'close_time', 'is_recurring_annual', 'notes']) {
    if (payload[k] !== undefined) patch[k] = payload[k];
  }
  if (patch.scope === 'STATE' && patch.state_code) patch.state_code = normalizeStateCode(patch.state_code);
  const updated = await db.update('dock_closures', { id: `eq.${id}` }, patch);
  return updated?.[0];
}

export async function deleteClosure(id) {
  const db = getDb();
  await db.delete('dock_closures', { id: `eq.${id}` });
  return { deleted: true };
}

export async function seedStateHolidays(year = 2027) {
  const db = getDb();
  const seeds = getSeedHolidaysForYear(year);
  const existing = (await db.select('dock_closures', { select: 'title,start_date,scope,state_code', limit: '1000' }).catch(() => [])) || [];
  const keySet = new Set(existing.map((e) => `${e.title}|${e.start_date}|${e.scope}|${e.state_code || ''}`));

  let insertedCount = 0;
  for (const s of seeds) {
    const k = `${s.title}|${s.start_date}|${s.scope}|${s.state_code || ''}`;
    if (keySet.has(k)) continue;
    await db.insert('dock_closures', s);
    insertedCount++;
  }
  return { year: Number(year), inserted: insertedCount, total_seeds: seeds.length };
}

function parseTimeToMins(hhmm) {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function dateMatchesClosure(dateStr, closure) {
  if (dateStr >= closure.start_date && dateStr <= closure.end_date) return true;
  if (closure.is_recurring_annual) {
    return dateStr.slice(5) === String(closure.start_date).slice(5);
  }
  return false;
}

function evaluateSingleDay({ dateStr, timeMins, role, loc, clientId, stateCode, allClosures }) {
  const reasons = [];
  let status = 'OPEN';
  let severity = 'ok';

  // 1. Check matching closures in priority order: LOCATION -> CLIENT -> STATE -> NATIONAL
  const matchedClosures = allClosures.filter((c) => {
    if (!dateMatchesClosure(dateStr, c)) return false;
    if (c.scope === 'LOCATION') return loc?.id && c.location_id === loc.id;
    if (c.scope === 'CLIENT') return clientId && c.client_id === clientId;
    if (c.scope === 'STATE') return stateCode && c.state_code === stateCode;
    if (c.scope === 'NATIONAL') return true;
    return false;
  });

  const priority = { LOCATION: 1, CLIENT: 2, STATE: 3, NATIONAL: 4 };
  matchedClosures.sort((a, b) => (priority[a.scope] || 9) - (priority[b.scope] || 9));

  for (const c of matchedClosures) {
    const roleBlocked =
      c.closure_type === 'FULL_CLOSED' ||
      (c.closure_type === 'NO_RECEIVING' && role === 'unloading') ||
      (c.closure_type === 'DISPATCH_ONLY' && role === 'unloading');

    if (roleBlocked) {
      status = 'CLOSED';
      severity = 'red';
      reasons.push({ type: 'CLOSURE', scope: c.scope, id: c.id, title: c.title, closure_type: c.closure_type, notes: c.notes });
    } else if (c.closure_type === 'HALF_DAY' || c.closure_type === 'RESTRICTED_HOURS') {
      const closeMins = parseTimeToMins(c.close_time || '13:00');
      const openMins = parseTimeToMins(c.open_time || '09:00');
      if (timeMins !== null && closeMins !== null && (timeMins > closeMins || (openMins !== null && timeMins < openMins))) {
        if (status !== 'CLOSED') { status = 'AFTER_HOURS'; severity = 'amber'; }
      } else if (status === 'OPEN') {
        status = 'HALF_DAY';
        severity = 'amber';
      }
      reasons.push({
        type: 'RESTRICTED',
        scope: c.scope,
        id: c.id,
        title: `${c.title} (${c.open_time || '09:00'}–${c.close_time || '13:00'})`,
        closure_type: c.closure_type,
        notes: c.notes,
      });
    }
  }

  // 2. Check custom_locations.operating_hours JSONB (with default Sunday closed fallback for manual routes)
  const dt = new Date(`${dateStr}T12:00:00+05:30`);
  const dayKey = DAY_KEYS[dt.getUTCDay()];
  if (loc?.operating_hours && typeof loc.operating_hours === 'object') {
    const dayCfg = loc.operating_hours[dayKey];
    if (dayCfg?.closed) {
      if (status !== 'CLOSED') { status = 'CLOSED'; severity = 'red'; }
      reasons.push({ type: 'WEEKLY_OFF', scope: 'LOCATION', title: `Weekly Dock Closed (${dayKey.toUpperCase()})`, notes: loc.gate_notes || '' });
    } else if (timeMins !== null && dayCfg?.open && dayCfg?.close) {
      const oM = parseTimeToMins(dayCfg.open);
      const cM = parseTimeToMins(dayCfg.close);
      if ((oM !== null && timeMins < oM) || (cM !== null && timeMins > cM)) {
        if (status === 'OPEN') { status = 'AFTER_HOURS'; severity = 'amber'; }
        reasons.push({
          type: 'HOURS_CUTOFF',
          scope: 'LOCATION',
          title: `Outside dock hours (${dayCfg.open}–${dayCfg.close})`,
          notes: loc.gate_notes || '',
        });
      }
    }
  } else if (dayKey === 'sun') {
    if (status === 'OPEN') { status = 'WARNING'; severity = 'amber'; }
    reasons.push({
      type: 'DEFAULT_SUNDAY',
      scope: 'NATIONAL',
      title: 'Sunday — Most client docks closed (verify before dispatch)',
      notes: 'Select a Saved Location with Sunday open hours if this site operates 24x7.',
    });
  }

  return { status, severity, reasons, matchedClosures };
}

export async function checkDockAvailability({ locationId, clientId, stateCode, dateTimeIso, role = 'unloading' }) {
  if (!dateTimeIso) return { status: 'OPEN', severity: 'ok', reasons: [], next_open_slot: null, location: null, location_contacts: [] };

  const db = getDb();
  let loc = null;
  if (locationId) {
    const locs = await db.select('custom_locations', { select: '*', id: `eq.${locationId}`, limit: '1' }).catch(() => []);
    loc = locs?.[0] || null;
  }

  const effectiveClientId = clientId || loc?.linked_client_id || null;
  const effectiveStateCode = normalizeStateCode(stateCode || loc?.state || '');

  // Extract IST date + time
  const parsed = new Date(dateTimeIso);
  if (Number.isNaN(parsed.getTime())) {
    return { status: 'OPEN', severity: 'ok', reasons: [], next_open_slot: null, location: loc, location_contacts: [] };
  }
  const ist = new Date(parsed.getTime() + 5.5 * 60 * 60 * 1000);
  const dateStr = ist.toISOString().slice(0, 10);
  const timeMins = dateTimeIso.includes('T') || dateTimeIso.includes(':') ? ist.getUTCHours() * 60 + ist.getUTCMinutes() : null;

  const allClosures = (await db.select('dock_closures', { select: '*', limit: '1000' }).catch(() => [])) || [];
  const evalToday = evaluateSingleDay({
    dateStr, timeMins, role, loc, clientId: effectiveClientId, stateCode: effectiveStateCode, allClosures,
  });

  // Compute Next Open Slot if CLOSED, AFTER_HOURS, or default Sunday WARNING
  let nextOpenSlot = null;
  if (evalToday.status === 'CLOSED' || evalToday.status === 'AFTER_HOURS' || evalToday.status === 'WARNING') {
    for (let addDays = 1; addDays <= 14; addDays++) {
      const nextDt = new Date(ist.getTime() + addDays * 86400 * 1000);
      const nextDateStr = nextDt.toISOString().slice(0, 10);
      const dayCfg = loc?.operating_hours?.[DAY_KEYS[nextDt.getUTCDay()]];
      const openTime = dayCfg?.open || '09:00';
      const nextEval = evaluateSingleDay({
        dateStr: nextDateStr,
        timeMins: parseTimeToMins(openTime),
        role,
        loc,
        clientId: effectiveClientId,
        stateCode: effectiveStateCode,
        allClosures,
      });
      if (nextEval.status === 'OPEN' || nextEval.status === 'HALF_DAY') {
        nextOpenSlot = `${nextDateStr}T${openTime}`;
        break;
      }
    }
  }

  // Pull linked saved location contacts so dispatcher can confirm gate status immediately
  let locationContacts = [];
  if (loc?.id) {
    locationContacts = await pb.collection('contacts').getFullList({
      filter: `location_id = "${String(loc.id).replace(/"/g, '\\"')}"`,
      sort: '-is_primary_for_location,company_name',
      $autoCancel: false,
    }).catch(() => []);
  }

  return {
    date: dateStr,
    role,
    location: loc ? { id: loc.id, name: loc.name, city: loc.city, state: loc.state } : null,
    state_code: effectiveStateCode,
    status: evalToday.status,
    severity: evalToday.severity,
    reasons: evalToday.reasons,
    next_open_slot: nextOpenSlot,
    location_contacts: locationContacts.slice(0, 3).map((c) => ({
      id: c.id,
      name: c.contact_person || c.company_name,
      designation: c.designation || '',
      phone: c.phone_number || '',
    })),
  };
}

export async function recordClosureOverride(payload, actor = 'Dispatcher') {
  const db = getDb();
  const inserted = await db.insert('dock_closure_overrides', {
    trip_id: String(payload.trip_id || ''),
    closure_id: payload.closure_id || null,
    location_id: payload.location_id || null,
    role: payload.role === 'loading' ? 'loading' : 'unloading',
    override_reason: String(payload.override_reason || '').trim(),
    confirmed_with_contact: String(payload.confirmed_with_contact || '').trim(),
    overridden_by: actor,
  });
  return inserted?.[0];
}
