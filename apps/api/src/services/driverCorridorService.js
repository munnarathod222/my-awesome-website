import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import { withTtlCache, invalidateTtlPrefix } from '../utils/ttlCache.js';

let schemaEnsured = false;

export const SPECIAL_SKILLS_OPTIONS = [
  'Ghat Driving',
  'E-Commerce Hub Gate-In',
  'Night Linehaul',
  'Long-Haul Interstate',
];

export function parseStringArray(val) {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val.map((v) => String(v || '').trim()).filter(Boolean);
  }
  const str = String(val).trim();
  if (!str) return [];
  if (str.startsWith('[')) {
    try {
      const parsed = JSON.parse(str);
      if (Array.isArray(parsed)) {
        return parsed.map((v) => String(v || '').trim()).filter(Boolean);
      }
    } catch (_) {}
  }
  return str
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function cleanCityToken(token) {
  return String(token || '')
    .replace(/[^\w\s().-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeCorridor(rawRoute, routeRecord = null) {
  let origin = '';
  let destination = '';

  if (routeRecord) {
    origin = cleanCityToken(routeRecord.start_location || routeRecord.origin || routeRecord.from_city || '');
    destination = cleanCityToken(routeRecord.end_location || routeRecord.destination || routeRecord.to_city || '');
  }

  const raw = String(rawRoute || '').trim();
  if ((!origin || !destination) && raw) {
    const parts = raw
      .split(/\s*(?:->|➔|→|—|–|\s+-\s+|\s+to\s+)\s*/i)
      .map(cleanCityToken)
      .filter(Boolean);
    if (parts.length >= 2) {
      origin = origin || parts[0];
      destination = destination || parts[parts.length - 1];
    } else if (raw.includes('-')) {
      const dashParts = raw.split('-').map(cleanCityToken).filter(Boolean);
      if (dashParts.length >= 2) {
        origin = origin || dashParts[0];
        destination = destination || dashParts[dashParts.length - 1];
      }
    }
  }

  if (origin && destination) {
    const key = `${origin.toLowerCase()}->${destination.toLowerCase()}`;
    return {
      key,
      label: `${origin} -> ${destination}`,
      origin,
      destination,
    };
  }

  const fallback = cleanCityToken(raw || (routeRecord && (routeRecord.route_name || routeRecord.route_code)) || '');
  if (!fallback) return null;
  return {
    key: fallback.toLowerCase(),
    label: fallback,
    origin: fallback,
    destination: '',
  };
}

export function classifyTier(tripCount, isTagged = false) {
  if (tripCount >= 10) return 'Corridor Master';
  if (tripCount >= 3) return 'Experienced';
  if (tripCount >= 1) return 'Familiar';
  if (isTagged) return 'Tagged Known';
  return 'New Corridor';
}

export async function ensureEmployeeCorridorFields() {
  if (schemaEnsured) return true;
  try {
    const col = await pb.collections.getOne('employees');
    const existingFields = Array.isArray(col.fields) ? col.fields : (Array.isArray(col.schema) ? col.schema : []);
    const existingNames = new Set(existingFields.map((f) => f.name));
    const needed = ['known_corridors', 'known_states', 'languages_spoken', 'special_skills'];
    const missing = needed.filter((name) => !existingNames.has(name));
    if (missing.length === 0) {
      schemaEnsured = true;
      return true;
    }
    const newFields = missing.map((name) => ({
      name,
      type: 'json',
      required: false,
      presentable: false,
      system: false,
    }));
    const key = Array.isArray(col.fields) ? 'fields' : 'schema';
    await pb.collections.update(col.id, {
      [key]: [...existingFields, ...newFields],
    });
    schemaEnsured = true;
    logger.info(`[DriverCorridor] Added missing employees schema fields: ${missing.join(', ')}`);
    return true;
  } catch (err) {
    logger.warn(`[DriverCorridor] Could not auto-migrate employees fields: ${err?.message || err}`);
    return false;
  }
}

export async function computeDriverCorridorStats({ driverId = null } = {}) {
  return withTtlCache(`driver:corridor:${driverId || 'all'}`, 60_000, async () => {
  await ensureEmployeeCorridorFields().catch(() => {});

  const [employees, trips, routes, fuelLogs] = await Promise.all([
    pb.collection('employees').getFullList({ fields: 'id,employee_code,name,employee_type,known_corridors,known_states,languages_spoken,languages,special_skills', $autoCancel: false }).catch(() => []),
    pb.collection('trip_logs').getFullList({ sort: '-date,-created', fields: 'id,trip_status,status,delivered_time,delivery_date,delivery_eta,date,created,driver_employee_id,driver_employee_code,driver_name,route_id,route,kms,truck_number', $autoCancel: false }).catch(() => []),
    pb.collection('routes').getFullList({ fields: 'id,route_code,route_name,start_location,end_location,origin,destination,from_city,to_city', $autoCancel: false }).catch(() => []),
    pb.collection('fuel_tracker').getFullList({ fields: 'id,trip_id,truck_number,date,created,liters,fuel_quantity,quantity', $autoCancel: false }).catch(() => []),
  ]);

  const routeById = new Map();
  const routeByCode = new Map();
  for (const r of routes) {
    if (r.id) routeById.set(r.id, r);
    if (r.route_code) routeByCode.set(String(r.route_code).trim().toLowerCase(), r);
    if (r.route_name) routeByCode.set(String(r.route_name).trim().toLowerCase(), r);
  }

  const empById = new Map();
  const empByCode = new Map();
  const empByName = new Map();
  for (const e of employees) {
    if (e.id) empById.set(e.id, e);
    if (e.employee_code) empByCode.set(String(e.employee_code).trim().toUpperCase(), e);
    if (e.name) empByName.set(String(e.name).trim().toLowerCase(), e);
  }

  // Index fuel_tracker by trip_id and by truck_number
  const fuelByTripId = new Map();
  const fuelByTruck = new Map();
  for (const f of fuelLogs) {
    const liters = Number(f.liters || f.fuel_quantity || f.quantity || 0);
    if (liters <= 0) continue;
    if (f.trip_id) {
      const arr = fuelByTripId.get(f.trip_id) || [];
      arr.push(f);
      fuelByTripId.set(f.trip_id, arr);
    }
    const tNum = String(f.truck_number || '').trim().toUpperCase();
    if (tNum) {
      const arr = fuelByTruck.get(tNum) || [];
      arr.push(f);
      fuelByTruck.set(tNum, arr);
    }
  }

  // driverId -> Map<corridorKey, statsAccumulator>
  const aggByDriver = new Map();

  for (const emp of employees) {
    if (driverId && emp.id !== driverId) continue;
    aggByDriver.set(emp.id, new Map());
  }

  for (const t of trips) {
    const status = String(t.trip_status || t.status || '').toLowerCase();
    const isCompleted = status === 'completed' || status === 'delivered' || Boolean(t.delivered_time);
    if (!isCompleted) continue;

    // Resolve driver
    let emp = null;
    if (t.driver_employee_id && empById.has(t.driver_employee_id)) {
      emp = empById.get(t.driver_employee_id);
    } else if (t.driver_employee_code && empByCode.has(String(t.driver_employee_code).trim().toUpperCase())) {
      emp = empByCode.get(String(t.driver_employee_code).trim().toUpperCase());
    } else if (t.driver_name) {
      const dn = String(t.driver_name).trim().toLowerCase();
      if (dn && !dn.startsWith('temporary driver') && empByName.has(dn)) {
        emp = empByName.get(dn);
      }
    }
    if (!emp) continue;
    if (driverId && emp.id !== driverId) continue;

    const routeRec =
      (t.route_id && routeById.get(t.route_id)) ||
      (t.route && routeByCode.get(String(t.route).trim().toLowerCase())) ||
      null;
    const norm = normalizeCorridor(t.route, routeRec);
    if (!norm) continue;

    let driverMap = aggByDriver.get(emp.id);
    if (!driverMap) {
      driverMap = new Map();
      aggByDriver.set(emp.id, driverMap);
    }

    let entry = driverMap.get(norm.key);
    if (!entry) {
      entry = {
        corridor_key: norm.key,
        route: norm.label,
        origin: norm.origin,
        destination: norm.destination,
        trip_count: 0,
        eta_tracked_count: 0,
        on_time_count: 0,
        total_kms_for_kmpl: 0,
        total_liters_for_kmpl: 0,
        last_driven_at: null,
        is_tagged: false,
      };
      driverMap.set(norm.key, entry);
    }

    entry.trip_count += 1;

    // On-time check
    const delRaw = t.delivered_time || t.delivery_date || '';
    const etaRaw = t.delivery_eta || '';
    if (delRaw && etaRaw) {
      const delMs = new Date(delRaw).getTime();
      const etaMs = new Date(etaRaw).getTime();
      if (!Number.isNaN(delMs) && !Number.isNaN(etaMs)) {
        entry.eta_tracked_count += 1;
        if (delMs <= etaMs) entry.on_time_count += 1;
      }
    }

    // Last driven
    const dtRaw = t.delivered_time || t.date || t.created || '';
    if (dtRaw) {
      const dtMs = new Date(dtRaw).getTime();
      if (!Number.isNaN(dtMs)) {
        const prevMs = entry.last_driven_at ? new Date(entry.last_driven_at).getTime() : 0;
        if (dtMs > prevMs) entry.last_driven_at = new Date(dtMs).toISOString();
      }
    }

    // Mileage from linked fuel_tracker
    const tripKms = Number(t.kms || 0);
    let matchedFuels = fuelByTripId.get(t.id) || [];
    if (matchedFuels.length === 0 && t.truck_number && t.date) {
      const tNum = String(t.truck_number).trim().toUpperCase();
      const tripDateMs = new Date(t.date).getTime();
      if (!Number.isNaN(tripDateMs)) {
        matchedFuels = (fuelByTruck.get(tNum) || []).filter((f) => {
          const fMs = new Date(f.date || f.created).getTime();
          return !Number.isNaN(fMs) && Math.abs(fMs - tripDateMs) <= 86400000;
        });
      }
    }
    if (matchedFuels.length > 0) {
      const litersSum = matchedFuels.reduce((acc, f) => acc + Number(f.liters || f.fuel_quantity || f.quantity || 0), 0);
      if (litersSum > 0 && tripKms > 0) {
        entry.total_kms_for_kmpl += tripKms;
        entry.total_liters_for_kmpl += litersSum;
      }
    }
  }

  const drivers = [];
  const byDriverId = {};

  for (const emp of employees) {
    if (driverId && emp.id !== driverId) continue;

    const driverMap = aggByDriver.get(emp.id) || new Map();
    const knownCorridors = parseStringArray(emp.known_corridors);
    const knownStates = parseStringArray(emp.known_states);
    const languagesSpoken = parseStringArray(emp.languages_spoken || emp.languages);
    const specialSkills = parseStringArray(emp.special_skills);

    for (const kc of knownCorridors) {
      const norm = normalizeCorridor(kc);
      if (!norm) continue;
      const existing = driverMap.get(norm.key);
      if (existing) {
        existing.is_tagged = true;
      } else {
        driverMap.set(norm.key, {
          corridor_key: norm.key,
          route: norm.label,
          origin: norm.origin,
          destination: norm.destination,
          trip_count: 0,
          eta_tracked_count: 0,
          on_time_count: 0,
          total_kms_for_kmpl: 0,
          total_liters_for_kmpl: 0,
          last_driven_at: null,
          is_tagged: true,
        });
      }
    }

    const corridors = Array.from(driverMap.values())
      .map((c) => {
        const onTimePct = c.eta_tracked_count > 0 ? Math.round((c.on_time_count / c.eta_tracked_count) * 100) : null;
        const avgKmpl = c.total_liters_for_kmpl > 0 && c.total_kms_for_kmpl > 0
          ? Math.round((c.total_kms_for_kmpl / c.total_liters_for_kmpl) * 10) / 10
          : null;
        return {
          corridor_key: c.corridor_key,
          route: c.route,
          origin: c.origin,
          destination: c.destination,
          trip_count: c.trip_count,
          on_time_percentage: onTimePct,
          avg_kmpl: avgKmpl,
          last_driven_at: c.last_driven_at,
          is_tagged: c.is_tagged,
          tier: classifyTier(c.trip_count, c.is_tagged),
        };
      })
      .sort((a, b) => b.trip_count - a.trip_count || (a.is_tagged ? -1 : 1));

    const summary = {
      driver_id: emp.id,
      employee_code: emp.employee_code || '',
      driver_name: emp.name || '',
      employee_type: emp.employee_type || '',
      known_corridors: knownCorridors,
      known_states: knownStates,
      languages_spoken: languagesSpoken,
      special_skills: specialSkills,
      corridors,
    };
    drivers.push(summary);
    byDriverId[emp.id] = summary;
  }

  return {
    drivers,
    byDriverId,
    generated_at: new Date().toISOString(),
  };
  });
}

export function matchDriverForCorridor(driverSummary, origin = '', destination = '', rawRoute = '') {
  if (!driverSummary) return null;
  let targetNorm = null;
  if (origin && destination) {
    targetNorm = normalizeCorridor(`${origin} -> ${destination}`);
  } else if (rawRoute) {
    targetNorm = normalizeCorridor(rawRoute);
  }
  if (!targetNorm) return null;

  const corridors = driverSummary.corridors || [];
  let matched = corridors.find((c) => c.corridor_key === targetNorm.key);
  if (!matched && targetNorm.origin && targetNorm.destination) {
    const oSub = targetNorm.origin.toLowerCase().slice(0, 4);
    const dSub = targetNorm.destination.toLowerCase().slice(0, 4);
    matched = corridors.find(
      (c) =>
        c.origin &&
        c.destination &&
        c.origin.toLowerCase().includes(oSub) &&
        c.destination.toLowerCase().includes(dSub)
    );
  }
  if (!matched) {
    return {
      tier: 'New Corridor',
      trip_count: 0,
      on_time_percentage: null,
      avg_kmpl: null,
      is_tagged: false,
      priority: 5,
      score_bonus: 0,
      badge: 'New Corridor',
    };
  }
  const priorityMap = {
    'Corridor Master': 1,
    'Experienced': 2,
    'Familiar': 3,
    'Tagged Known': 4,
    'New Corridor': 5,
  };
  const bonusMap = {
    'Corridor Master': 15,
    'Experienced': 10,
    'Familiar': 5,
    'Tagged Known': 4,
    'New Corridor': 0,
  };
  return {
    tier: matched.tier,
    trip_count: matched.trip_count,
    on_time_percentage: matched.on_time_percentage,
    avg_kmpl: matched.avg_kmpl,
    is_tagged: matched.is_tagged,
    priority: priorityMap[matched.tier] || 5,
    score_bonus: bonusMap[matched.tier] || 0,
    badge:
      matched.trip_count > 0
        ? `${matched.tier === 'Corridor Master' ? '★ Master' : matched.tier} • ${matched.trip_count} ${matched.trip_count === 1 ? 'Trip' : 'Trips'}${matched.on_time_percentage !== null ? ` • ${matched.on_time_percentage}% On-Time` : ''}`
        : 'Tagged Known',
  };
}
