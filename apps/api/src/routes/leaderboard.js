import express from 'express';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import { pocketbaseAuth } from '../middleware/pocketbase-auth.js';
import {
  requireVerifiedWorkforceAuth,
  requireWorkforceRoles,
  ADMIN_ROLES,
} from '../middleware/workforceAuth.js';
import { ingestEvent } from '../services/auditService.js';
import { getWorkforceDb } from '../services/supabaseWorkforceClient.js';
import { withTtlCache, invalidateTtlPrefix } from '../utils/ttlCache.js';

const router = express.Router();

// ─────────────────────────────────────────────────────────────────────────────
// Constants & Default Policy
// ─────────────────────────────────────────────────────────────────────────────
const BASE_TRIPS_THRESHOLD = 15;
const BASE_PAY = 35_000;
const EXTRA_TRIP_BONUS = 1_000;
const EFFICIENCY_GRAND_PRIZE = 10_000;
const PRIZE_BADGE_PREFIX = 'FUEL_CHAMP';

const DEFAULT_POLICY = {
  baseTripsThreshold: BASE_TRIPS_THRESHOLD,
  basePay: BASE_PAY,
  extraTripBonus: EXTRA_TRIP_BONUS,
  efficiencyGrandPrize: EFFICIENCY_GRAND_PRIZE,
  prizeBadgePrefix: PRIZE_BADGE_PREFIX,
  targetKmpl: 5.5,
  minPodComplianceForPrize: 80,
  requireZeroMajorAccidents: true,
  requireValidDl: true,
};

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Return YYYY-MM-DD bounds for a given month/year */
function monthBounds(month, year) {
  const start = `${year}-${String(month).padStart(2, '0')}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const end = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return { start, end };
}

function normStr(val) {
  return String(val || '').trim().toLowerCase();
}

function normTruck(val) {
  return String(val || '').trim().replace(/\s+/g, '').toUpperCase();
}

function round2(val) {
  return Math.round((Number(val) || 0) * 100) / 100;
}

function parseTripDistance(trip) {
  const direct = Number(trip.distance_km ?? trip.distance ?? trip.total_km ?? trip.km ?? 0);
  if (direct > 0) return direct;
  const startOdo = Number(trip.start_odo ?? trip.start_odometer ?? 0);
  const endOdo = Number(trip.end_odo ?? trip.end_odometer ?? 0);
  if (endOdo > startOdo && startOdo >= 0) return endOdo - startOdo;
  return 0;
}

function isTripCompleted(trip) {
  const status = normStr(trip.trip_status || trip.status);
  if (!status) return true;
  return !['cancelled', 'canceled', 'void', 'rejected'].includes(status);
}

function isTripDelivered(trip) {
  const status = normStr(trip.trip_status || trip.status);
  return ['completed', 'delivered', 'closed', 'settled'].includes(status) || !status;
}

function isTripOnTime(trip) {
  if (trip.on_time === true || trip.is_on_time === true) return true;
  if (trip.on_time === false || trip.is_on_time === false) return false;
  if (Number(trip.delay_hours || 0) > 0) return false;
  const status = normStr(trip.sla_status || trip.delivery_status);
  if (status === 'delayed' || status === 'late') return false;
  if (trip.delivered_at && trip.eta) {
    return new Date(trip.delivered_at).getTime() <= new Date(trip.eta).getTime();
  }
  return true;
}

function isPodVerified(trip) {
  if (trip.pod_verified === true || trip.pod_received === true) return true;
  const podStatus = normStr(trip.pod_status);
  if (['verified', 'approved', 'received', 'uploaded', 'completed'].includes(podStatus)) return true;
  if (trip.pod_url || trip.pod_image || trip.lr_number) return true;
  return false;
}

/** Compute payroll breakdown for a single driver given their stats */
function buildPayrollObject(driverName, totalTrips, avgKmpl, isWinner = false, driverId = null, policy = DEFAULT_POLICY) {
  const extraTrips = Math.max(0, totalTrips - policy.baseTripsThreshold);
  const basePay = totalTrips >= policy.baseTripsThreshold ? policy.basePay : 0;
  const extraTripsPay = extraTrips * policy.extraTripBonus;
  const efficiencyGrandPrize = isWinner ? policy.efficiencyGrandPrize : 0;
  const grossMonthlyPayout = basePay + extraTripsPay + efficiencyGrandPrize;

  return {
    driver_id: driverId || null,
    driver_name: driverName,
    total_trips: totalTrips,
    avg_kmpl: avgKmpl,
    is_eligible: totalTrips >= policy.baseTripsThreshold,
    is_winner: isWinner,
    base_pay: basePay,
    extra_trips: extraTrips,
    extra_trips_pay: extraTripsPay,
    efficiency_grand_prize: efficiencyGrandPrize,
    gross_monthly_payout: grossMonthlyPayout,
  };
}

/**
 * Core unified aggregation:
 * - Resolves canonical drivers from `employees` (`driver_id` primary key, `name` fallback)
 * - Aggregates `trip_logs`, `fuel_tracker` (without cross-contaminating shared trucks),
 *   and `vehicle_accidents` (safety gate)
 * - Computes distance-weighted KMPL, 100-point Scorecard (`0` if 0 trips),
 *   Safety/POD/DL prize eligibility gates, and deterministic tie-breakers.
 */
async function computeUnifiedDriverStandings(month, year, policyOverrides = {}) {
  const policy = { ...DEFAULT_POLICY, ...policyOverrides };
  const { start, end } = monthBounds(month, year);

  // 1. Fetch employees (drivers) for canonical ID & DL expiry check
  let employees = [];
  try {
    employees = await pb.collection('employees').getFullList({ $autoCancel: false });
  } catch (err) {
    logger.warn('Leaderboard: failed to fetch employees:', err.message);
  }

  const empById = new Map();
  const empByName = new Map();
  for (const emp of employees) {
    empById.set(emp.id, emp);
    const n = normStr(emp.name);
    if (n && !empByName.has(n)) empByName.set(n, emp);
  }

  // 2. Fetch trip_logs for the month
  let trips = [];
  try {
    trips = await pb.collection('trip_logs').getFullList({
      filter: pb.filter('date >= {:start} && date <= {:end}', {
        start: `${start} 00:00:00`,
        end: `${end} 23:59:59`,
      }),
      $autoCancel: false,
    });
  } catch (err) {
    logger.error('Leaderboard: failed to fetch trip_logs:', err.message);
  }

  // 3. Fetch fuel_tracker for the month
  let fuelLogs = [];
  try {
    fuelLogs = await pb.collection('fuel_tracker').getFullList({
      filter: pb.filter('date >= {:start} && date <= {:end}', {
        start: `${start} 00:00:00`,
        end: `${end} 23:59:59`,
      }),
      $autoCancel: false,
    });
  } catch (err) {
    logger.warn('Leaderboard: failed to fetch fuel_tracker (non-fatal):', err.message);
  }

  // 4. Fetch vehicle_accidents for the month (Supabase workforce DB primary, PB fallback)
  let accidents = [];
  try {
    const db = getWorkforceDb();
    if (db) {
      accidents = (await db.select('vehicle_accidents', {
        select: 'id,driver_id,driver_name,accident_date,severity,status',
        and: `(accident_date.gte.${start},accident_date.lte.${end})`,
        limit: '500',
      })) || [];
    }
  } catch (err) {
    logger.warn('Leaderboard: Supabase vehicle_accidents fetch skipped:', err.message);
  }
  if (accidents.length === 0) {
    try {
      const pbAcc = await pb.collection('driver_accident_reports').getFullList({
        filter: pb.filter('accident_date >= {:start} && accident_date <= {:end}', {
          start: `${start} 00:00:00`,
          end: `${end} 23:59:59`,
        }),
        $autoCancel: false,
      });
      accidents = pbAcc.map(a => ({
        id: a.id,
        driver_id: a.employee_id || '',
        driver_name: a.driver_name || '',
        severity: Number(a.damage_cost || 0) >= 25000 ? 'major' : 'minor',
      }));
    } catch (_) {
      /* collection may not exist */
    }
  }

  // 5. Build canonical driver buckets
  const driverBuckets = new Map();
  const truckDriverSet = new Map(); // truckNorm -> Set<driverKey>

  function ensureBucket(driverKey, seed = {}) {
    if (!driverBuckets.has(driverKey)) {
      const emp = seed.emp || null;
      const dlExp = emp?.dl_expiry || emp?.license_expiry || emp?.driving_license_expiry || null;
      const dlExpired = dlExp ? new Date(dlExp).getTime() < Date.now() : false;
      let badges = [];
      try {
        badges = emp?.badges ? JSON.parse(emp.badges) : [];
      } catch (_) {
        badges = [];
      }
      driverBuckets.set(driverKey, {
        driver_id: emp?.id || seed.driver_id || driverKey,
        name: emp?.name || seed.name || 'Unknown Driver',
        phone: emp?.phone || '',
        status: emp?.status || 'active',
        dl_expiry: dlExp,
        dl_expired: dlExpired,
        badges: Array.isArray(badges) ? badges : [],
        total_trips: 0,
        delivered_trips: 0,
        on_time_trips: 0,
        pod_verified_trips: 0,
        total_kms: 0,
        weighted_valid_km: 0,
        weighted_valid_liters: 0,
        fallback_mileage_values: [],
        fuel_valid_km: 0,
        fuel_valid_liters: 0,
        truck_numbers: new Set(),
        major_accidents: 0,
        minor_accidents: 0,
      });
    }
    return driverBuckets.get(driverKey);
  }

  // Seed active drivers from employees table so 0-trip drivers appear with 0/100
  for (const emp of employees) {
    const roleText = normStr(`${emp.designation || ''} ${emp.role || ''} ${emp.department || ''}`);
    const empStatus = normStr(emp.status || 'active');
    if (roleText.includes('driver') && empStatus !== 'terminated' && empStatus !== 'resigned') {
      ensureBucket(emp.id, { emp, driver_id: emp.id, name: emp.name });
    }
  }

  // Resolve canonical key for a record with driver_id / employee_id / driver_name
  function resolveDriverKey(rec) {
    const rawId = String(rec.driver_id || rec.employee_id || '').trim();
    if (rawId && empById.has(rawId)) {
      const emp = empById.get(rawId);
      return { key: emp.id, emp, name: emp.name };
    }
    const rawName = String(rec.driver_name || rec.employee_name || '').trim();
    if (rawName) {
      const emp = empByName.get(normStr(rawName));
      if (emp) return { key: emp.id, emp, name: emp.name };
      return { key: `name:${normStr(rawName)}`, emp: null, name: rawName };
    }
    if (rawId) {
      return { key: rawId, emp: null, name: `Driver ${rawId.slice(0, 6)}` };
    }
    return null;
  }

  // 6. Aggregate trip_logs
  for (const trip of trips) {
    if (!isTripCompleted(trip)) continue;
    const resolved = resolveDriverKey(trip);
    if (!resolved) continue;

    const bucket = ensureBucket(resolved.key, resolved);
    bucket.total_trips += 1;

    if (isTripDelivered(trip)) {
      bucket.delivered_trips += 1;
      if (isTripOnTime(trip)) bucket.on_time_trips += 1;
      if (isPodVerified(trip)) bucket.pod_verified_trips += 1;
    }

    const tripKm = parseTripDistance(trip);
    if (tripKm > 0) bucket.total_kms += tripKm;

    const mileage = Number(trip.mileage) || 0;
    if (mileage > 0) {
      if (tripKm > 0) {
        bucket.weighted_valid_km += tripKm;
        bucket.weighted_valid_liters += tripKm / mileage;
      } else {
        bucket.fallback_mileage_values.push(mileage);
      }
    }

    const tn = normTruck(trip.truck_number);
    if (tn) {
      bucket.truck_numbers.add(tn);
      if (!truckDriverSet.has(tn)) truckDriverSet.set(tn, new Set());
      truckDriverSet.get(tn).add(resolved.key);
    }
  }

  // 7. Attribute fuel_tracker logs ONLY to the driver who logged them or exclusive truck driver
  for (const log of fuelLogs) {
    const dist = Number(log.distance_driven) || 0;
    const liters = Number(log.liters) || 0;
    if (dist <= 0 || liters <= 0) continue;

    let targetKey = null;
    const resolved = resolveDriverKey(log);
    if (resolved && driverBuckets.has(resolved.key)) {
      targetKey = resolved.key;
    } else {
      const tn = normTruck(log.truck_number);
      const driversOnTruck = tn ? truckDriverSet.get(tn) : null;
      if (driversOnTruck && driversOnTruck.size === 1) {
        targetKey = Array.from(driversOnTruck)[0];
      }
    }

    if (targetKey && driverBuckets.has(targetKey)) {
      const bucket = driverBuckets.get(targetKey);
      bucket.fuel_valid_km += dist;
      bucket.fuel_valid_liters += liters;
    }
  }

  // 8. Attribute vehicle_accidents
  for (const acc of accidents) {
    const resolved = resolveDriverKey(acc);
    if (!resolved || !driverBuckets.has(resolved.key)) continue;
    const bucket = driverBuckets.get(resolved.key);
    const sev = normStr(acc.severity || 'minor');
    if (['moderate', 'major', 'total_loss', 'critical'].includes(sev)) {
      bucket.major_accidents += 1;
    } else {
      bucket.minor_accidents += 1;
    }
  }

  // 9. Compute unified 100-point scorecard + eligibility gates
  const standings = Array.from(driverBuckets.values()).map((b) => {
    let avgKmpl = 0;
    if (b.weighted_valid_liters > 0) {
      avgKmpl = round2(b.weighted_valid_km / b.weighted_valid_liters);
    } else if (b.fuel_valid_liters > 0) {
      avgKmpl = round2(b.fuel_valid_km / b.fuel_valid_liters);
    } else if (b.fallback_mileage_values.length > 0) {
      avgKmpl = round2(
        b.fallback_mileage_values.reduce((s, v) => s + v, 0) / b.fallback_mileage_values.length
      );
    }

    const onTimeRate = b.delivered_trips > 0 ? round2((b.on_time_trips / b.delivered_trips) * 100) : 0;
    const podRate = b.delivered_trips > 0 ? round2((b.pod_verified_trips / b.delivered_trips) * 100) : 0;

    // Strict zero-trip rule: 0 trips = 0/100 score (no fake baseline!)
    let fuelScore = 0;
    let ontimeScore = 0;
    let podScore = 0;
    let volumeScore = 0;
    let safetyScore = 0;

    if (b.total_trips > 0) {
      fuelScore = avgKmpl > 0 ? Math.min(30, Math.round((avgKmpl / policy.targetKmpl) * 30)) : 0;
      ontimeScore = b.delivered_trips > 0 ? Math.round((onTimeRate / 100) * 25) : 0;
      podScore = b.delivered_trips > 0 ? Math.round((podRate / 100) * 25) : 0;
      volumeScore = Math.min(10, Math.round((b.total_trips / policy.baseTripsThreshold) * 10));
      safetyScore = Math.max(0, 10 - b.major_accidents * 10 - b.minor_accidents * 3);
    }

    const totalScore = fuelScore + ontimeScore + podScore + volumeScore + safetyScore;

    const meetsTripThreshold = b.total_trips >= policy.baseTripsThreshold;
    const safetyClear = !policy.requireZeroMajorAccidents || b.major_accidents === 0;
    const podClear = b.delivered_trips === 0 ? false : podRate >= policy.minPodComplianceForPrize;
    const dlClear = !policy.requireValidDl || !b.dl_expired;

    const disqualificationReasons = [];
    if (!meetsTripThreshold) {
      disqualificationReasons.push(`Needs ${policy.baseTripsThreshold}+ trips (${b.total_trips}/${policy.baseTripsThreshold})`);
    }
    if (!safetyClear) {
      disqualificationReasons.push(`${b.major_accidents} major/moderate accident(s) in period`);
    }
    if (meetsTripThreshold && !podClear) {
      disqualificationReasons.push(`POD compliance ${podRate}% < ${policy.minPodComplianceForPrize}%`);
    }
    if (!dlClear) {
      disqualificationReasons.push('Driving license expired');
    }
    if (meetsTripThreshold && avgKmpl <= 0) {
      disqualificationReasons.push('No valid KMPL mileage data');
    }

    const isPrizeEligible = meetsTripThreshold && safetyClear && podClear && dlClear && avgKmpl > 0;

    return {
      driver_id: b.driver_id,
      name: b.name,
      phone: b.phone,
      badges: b.badges,
      dl_expired: b.dl_expired,
      total_trips: b.total_trips,
      delivered_trips: b.delivered_trips,
      total_kms: Math.round(b.total_kms),
      avg_kmpl: avgKmpl,
      on_time_rate: onTimeRate,
      pod_compliance: podRate,
      major_accidents: b.major_accidents,
      minor_accidents: b.minor_accidents,
      trucks: Array.from(b.truck_numbers),
      score_breakdown: {
        fuel: fuelScore,
        on_time: ontimeScore,
        pod: podScore,
        volume: volumeScore,
        safety: safetyScore,
      },
      total_score: totalScore,
      is_eligible: meetsTripThreshold,
      is_prize_eligible: isPrizeEligible,
      disqualification_reasons: disqualificationReasons,
      payroll_preview: buildPayrollObject(b.name, b.total_trips, avgKmpl, false, b.driver_id, policy),
    };
  });

  // 10. Deterministic ranking: prize-eligible -> trip-eligible -> total_score -> avg_kmpl -> total_kms -> on_time_rate -> name
  standings.sort((a, b) => {
    if (a.is_prize_eligible !== b.is_prize_eligible) return a.is_prize_eligible ? -1 : 1;
    if (a.is_eligible !== b.is_eligible) return a.is_eligible ? -1 : 1;
    if (b.total_score !== a.total_score) return b.total_score - a.total_score;
    if (b.avg_kmpl !== a.avg_kmpl) return b.avg_kmpl - a.avg_kmpl;
    if (b.total_kms !== a.total_kms) return b.total_kms - a.total_kms;
    if (b.on_time_rate !== a.on_time_rate) return b.on_time_rate - a.on_time_rate;
    return a.name.localeCompare(b.name);
  });

  // Mark #1 prize-eligible winner in payroll_preview
  const prizeEligible = standings.filter(d => d.is_prize_eligible);
  if (prizeEligible.length > 0) {
    const winnerId = prizeEligible[0].driver_id;
    const winnerRow = standings.find(d => d.driver_id === winnerId);
    if (winnerRow) {
      winnerRow.payroll_preview = buildPayrollObject(
        winnerRow.name,
        winnerRow.total_trips,
        winnerRow.avg_kmpl,
        true,
        winnerRow.driver_id,
        policy
      );
    }
  }

  standings.forEach((d, idx) => {
    d.rank = idx + 1;
  });

  // 11. Fleet summary (strictly from active drivers with >= 1 trip; 0 when empty)
  const activeDrivers = standings.filter(d => d.total_trips > 0);
  const kmplDrivers = activeDrivers.filter(d => d.avg_kmpl > 0);
  const fleetSummary = {
    total_drivers: standings.length,
    active_drivers: activeDrivers.length,
    eligible_drivers: standings.filter(d => d.is_eligible).length,
    prize_eligible_drivers: prizeEligible.length,
    total_trips: activeDrivers.reduce((s, d) => s + d.total_trips, 0),
    total_kms: activeDrivers.reduce((s, d) => s + d.total_kms, 0),
    avg_score: activeDrivers.length > 0
      ? round2(activeDrivers.reduce((s, d) => s + d.total_score, 0) / activeDrivers.length)
      : 0,
    avg_mileage: kmplDrivers.length > 0
      ? round2(kmplDrivers.reduce((s, d) => s + d.avg_kmpl, 0) / kmplDrivers.length)
      : 0,
    on_time_sla: activeDrivers.length > 0
      ? round2(activeDrivers.reduce((s, d) => s + d.on_time_rate, 0) / activeDrivers.length)
      : 0,
    pod_compliance: activeDrivers.length > 0
      ? round2(activeDrivers.reduce((s, d) => s + d.pod_compliance, 0) / activeDrivers.length)
      : 0,
  };

  return { policy, standings, prizeEligible, fleetSummary };
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /leaderboard/unified?month=6&year=2025
// Unified Scorecard + Leaderboard payload
// ─────────────────────────────────────────────────────────────────────────────
router.get('/unified', async (req, res) => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1;
    const year = parseInt(req.query.year, 10) || now.getFullYear();

    if (month < 1 || month > 12) {
      return res.status(400).json({ error: 'month must be 1–12' });
    }

    const payload = await withTtlCache(`leaderboard:unified:${year}:${month}`, 20_000, async () => {
      let snapshot = [];
      try {
        snapshot = await pb.collection('leaderboard_snapshots').getFullList({
          filter: pb.filter('month = {:month} && year = {:year}', { month, year }),
          sort: 'rank',
          $autoCancel: false,
        });
      } catch (_) {
        /* collection may not exist yet */
      }

      const { policy, standings, prizeEligible, fleetSummary } = await computeUnifiedDriverStandings(month, year);
      const isFinalized = snapshot.length > 0;
      const top3Source = isFinalized ? snapshot.slice(0, 3) : prizeEligible.slice(0, 3);

      const payoutSummary = standings
        .filter(d => d.total_trips > 0)
        .map(d => d.payroll_preview);

      return {
        success: true,
        source: isFinalized ? 'snapshot+live' : 'live',
        month,
        year,
        is_finalized: isFinalized,
        prize: policy.efficiencyGrandPrize,
        policy,
        fleetSummary,
        top3: top3Source,
        snapshot_top3: snapshot.slice(0, 3),
        standings,
        payoutSummary,
      };
    });

    return res.json(payload);
  } catch (err) {
    logger.error('GET /leaderboard/unified error:', err);
    return res.status(500).json({ error: err.message || 'Failed to compute unified driver scorecard & leaderboard' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /leaderboard?month=6&year=2025
// Backward-compatible Leaderboard endpoint backed by unified engine
// ─────────────────────────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1;
    const year = parseInt(req.query.year, 10) || now.getFullYear();

    if (month < 1 || month > 12) {
      return res.status(400).json({ error: 'month must be 1–12' });
    }

    let snapshot = null;
    try {
      const snaps = await pb.collection('leaderboard_snapshots').getFullList({
        filter: pb.filter('month = {:month} && year = {:year}', { month, year }),
        sort: 'rank',
        $autoCancel: false,
      });
      if (snaps.length > 0) snapshot = snaps;
    } catch (_) {
      /* collection may not exist yet */
    }

    if (snapshot && snapshot.length > 0) {
      return res.json({
        success: true,
        source: 'snapshot',
        month,
        year,
        is_finalized: true,
        top3: snapshot.slice(0, 3),
        prize: EFFICIENCY_GRAND_PRIZE,
      });
    }

    const { standings, prizeEligible } = await computeUnifiedDriverStandings(month, year);
    const top3 = prizeEligible.slice(0, 3).map((d, idx) => ({
      rank: idx + 1,
      driver_id: d.driver_id,
      name: d.name,
      avg_kmpl: d.avg_kmpl,
      total_trips: d.total_trips,
      total_score: d.total_score,
      on_time_rate: d.on_time_rate,
      pod_compliance: d.pod_compliance,
      is_eligible: d.is_eligible,
      is_prize_eligible: d.is_prize_eligible,
      badge: idx === 0 ? `${PRIZE_BADGE_PREFIX}_${year}_${String(month).padStart(2, '0')}` : null,
      prize_amount: idx === 0 ? EFFICIENCY_GRAND_PRIZE : 0,
    }));

    return res.json({
      success: true,
      source: 'live',
      month,
      year,
      is_finalized: false,
      top3,
      total_eligible: prizeEligible.length,
      total_drivers: standings.filter(d => d.total_trips > 0).length,
      prize: EFFICIENCY_GRAND_PRIZE,
    });
  } catch (err) {
    logger.error('GET /leaderboard error:', err);
    return res.status(500).json({ error: err.message || 'Failed to compute leaderboard' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /leaderboard/payroll-preview?month=6&year=2025
// Returns live payroll payout preview for ALL drivers in the selected month
// ─────────────────────────────────────────────────────────────────────────────
router.get('/payroll-preview', pocketbaseAuth, async (req, res) => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1;
    const year = parseInt(req.query.year, 10) || now.getFullYear();

    const { standings } = await computeUnifiedDriverStandings(month, year);
    const rows = standings
      .filter(d => d.total_trips > 0)
      .map(d => d.payroll_preview);

    return res.json({
      success: true,
      month,
      year,
      threshold: BASE_TRIPS_THRESHOLD,
      base_pay: BASE_PAY,
      extra_trip_bonus: EXTRA_TRIP_BONUS,
      grand_prize: EFFICIENCY_GRAND_PRIZE,
      drivers: rows,
    });
  } catch (err) {
    logger.error('GET /leaderboard/payroll-preview error:', err);
    return res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /leaderboard/finalize
// RBAC: ADMIN_ROLES only. Locks monthly leaderboard snapshot, awards badge,
// injects ₹10,000 bonus into payroll, and writes audit event.
// ─────────────────────────────────────────────────────────────────────────────
router.post('/finalize', requireVerifiedWorkforceAuth, requireWorkforceRoles(...ADMIN_ROLES), async (req, res) => {
  try {
    const now = new Date();
    const month = parseInt(req.body.month, 10) || now.getMonth() + 1;
    const year = parseInt(req.body.year, 10) || now.getFullYear();

    if (month < 1 || month > 12) {
      return res.status(400).json({ error: 'month must be 1–12' });
    }

    // 1. Check if already finalized
    try {
      const existing = await pb.collection('leaderboard_snapshots').getFullList({
        filter: pb.filter('month = {:month} && year = {:year}', { month, year }),
        $autoCancel: false,
      });
      if (existing.length > 0) {
        return res.status(409).json({
          error: `Leaderboard for ${month}/${year} is already finalized.`,
          snapshot: existing,
        });
      }
    } catch (_) {
      /* collection may not exist yet */
    }

    // 2. Compute unified standings with safety/POD/DL gates
    const { standings, prizeEligible } = await computeUnifiedDriverStandings(month, year);

    if (prizeEligible.length === 0) {
      return res.status(400).json({
        error: `No prize-eligible driver found for ${month}/${year} (requires >= ${BASE_TRIPS_THRESHOLD} trips, 0 major accidents, >= ${DEFAULT_POLICY.minPodComplianceForPrize}% POD, valid DL, and valid KMPL).`,
      });
    }

    const winner = prizeEligible[0];
    const badgeId = `${PRIZE_BADGE_PREFIX}_${year}_${String(month).padStart(2, '0')}`;

    // 3. Write leaderboard_snapshots (top 3)
    const top3 = prizeEligible.slice(0, 3);
    const snapshotResults = [];
    for (let i = 0; i < top3.length; i++) {
      const d = top3[i];
      const isFirst = i === 0;
      try {
        const snap = await pb.collection('leaderboard_snapshots').create({
          month,
          year,
          rank: i + 1,
          employee_id: d.driver_id,
          employee_name: d.name,
          avg_kmpl: d.avg_kmpl,
          total_trips: d.total_trips,
          total_score: d.total_score,
          badge_awarded: isFirst ? badgeId : '',
          prize_amount: isFirst ? EFFICIENCY_GRAND_PRIZE : 0,
        }, { $autoCancel: false });
        snapshotResults.push(snap);
      } catch (snapErr) {
        logger.error(`Failed to write leaderboard snapshot for rank ${i + 1}:`, snapErr.message);
      }
    }

    // 4. Resolve winner employee record by canonical driver_id first, then name fallback
    let employeeRecord = null;
    try {
      if (winner.driver_id && !String(winner.driver_id).startsWith('name:')) {
        employeeRecord = await pb.collection('employees').getOne(winner.driver_id, { $autoCancel: false });
      }
    } catch (_) {
      /* fallback to name lookup */
    }
    if (!employeeRecord) {
      try {
        const employees = await pb.collection('employees').getFullList({
          filter: pb.filter('name = {:name}', { name: winner.name }),
          $autoCancel: false,
        });
        if (employees.length > 0) employeeRecord = employees[0];
      } catch (empErr) {
        logger.warn(`Could not find employee record for "${winner.name}":`, empErr.message);
      }
    }
    const employeeId = employeeRecord?.id || null;

    // 5. Inject payroll record for winner (₹10,000 bonus)
    let payrollRecord = null;
    try {
      const lastDayISO = new Date(year, month, 0).toISOString().split('T')[0];
      payrollRecord = await pb.collection('payroll').create({
        payroll_month: month,
        payroll_year: year,
        employee_id: employeeId || winner.name,
        employee_name: winner.name,
        employee_id_relation: employeeId || undefined,
        designation: 'Driver',
        base_salary: BASE_PAY,
        trip_bonus: EFFICIENCY_GRAND_PRIZE,
        net_salary: EFFICIENCY_GRAND_PRIZE,
        gross_salary: EFFICIENCY_GRAND_PRIZE,
        payment_status: 'pending',
        description: `FUEL_LEADERBOARD_SUPER_BONUS - ${winner.name} won Unified Driver Leaderboard for ${month}/${year} (Score ${winner.total_score}/100, ${winner.avg_kmpl} KMPL)`,
        remarks: `Fuel Champion Badge: ${badgeId}. Score: ${winner.total_score}/100. Avg KMPL: ${winner.avg_kmpl}. Trips: ${winner.total_trips}.`,
        date: lastDayISO,
        status: 'Approved',
      }, { $autoCancel: false });

      logger.info(`[Leaderboard] Payroll record created: ${payrollRecord.id} for ${winner.name}`);
    } catch (payrollErr) {
      logger.error(`Failed to inject payroll for winner "${winner.name}":`, payrollErr.message);
    }

    // 6. Award badge on employee profile
    let badgeResult = null;
    if (employeeRecord) {
      try {
        let badges = [];
        try {
          badges = JSON.parse(employeeRecord.badges || '[]');
        } catch (_) {
          badges = [];
        }
        if (!badges.includes(badgeId)) badges.push(badgeId);
        badgeResult = await pb.collection('employees').update(employeeRecord.id, {
          badges: JSON.stringify(badges),
        }, { $autoCancel: false });
        logger.info(`[Leaderboard] Badge ${badgeId} awarded to ${winner.name}`);
      } catch (badgeErr) {
        logger.warn(`Badge award failed for "${winner.name}" (non-fatal):`, badgeErr.message);
      }
    }

    // 7. Write monthly_payroll_snapshots for ALL trip-eligible drivers
    const tripEligibleDrivers = standings.filter(d => d.is_eligible);
    for (const d of tripEligibleDrivers) {
      const isWinnerDriver = d.driver_id === winner.driver_id;
      const payrollObj = buildPayrollObject(d.name, d.total_trips, d.avg_kmpl, isWinnerDriver, d.driver_id);
      try {
        await pb.collection('monthly_payroll_snapshots').create({
          payroll_month: month,
          payroll_year: year,
          employee_id: d.driver_id,
          employee_name: d.name,
          total_trips: payrollObj.total_trips,
          extra_trips: payrollObj.extra_trips,
          base_pay: payrollObj.base_pay,
          extra_trips_pay: payrollObj.extra_trips_pay,
          efficiency_grand_prize: payrollObj.efficiency_grand_prize,
          gross_monthly_payout: payrollObj.gross_monthly_payout,
          avg_kmpl: payrollObj.avg_kmpl,
          total_score: d.total_score,
          is_leaderboard_winner: isWinnerDriver,
          is_eligible: true,
          status: 'finalized',
        }, { $autoCancel: false });
      } catch (snapErr) {
        logger.warn(`Failed to write monthly_payroll_snapshot for ${d.name}:`, snapErr.message);
      }
    }

    // 8. Audit trail
    try {
      await ingestEvent({
        actor_id: req.workforceUser?.id || req.user?.id || 'system',
        actor_name: req.workforceUser?.name || req.workforceUser?.email || 'Admin',
        actor_role: req.workforceUser?.role || 'admin',
        entity_type: 'leaderboard_snapshots',
        entity_id: `${year}-${String(month).padStart(2, '0')}`,
        action: 'LEADERBOARD_FINALIZED',
        outcome: 'SUCCESS',
        details: {
          month,
          year,
          winner_driver_id: winner.driver_id,
          winner_name: winner.name,
          winner_score: winner.total_score,
          winner_kmpl: winner.avg_kmpl,
          badge_id: badgeId,
          payroll_record_id: payrollRecord?.id || null,
        },
      });
    } catch (auditErr) {
      logger.warn(`[Leaderboard] Audit event skipped: ${auditErr.message}`);
    }

    invalidateTtlPrefix('leaderboard:');
    logger.info(`[Leaderboard] Month-end finalization complete for ${month}/${year}. Winner: ${winner.name}`);

    return res.json({
      success: true,
      message: `Leaderboard finalized for ${month}/${year}`,
      winner: {
        driver_id: winner.driver_id,
        name: winner.name,
        avg_kmpl: winner.avg_kmpl,
        total_trips: winner.total_trips,
        total_score: winner.total_score,
        badge_id: badgeId,
        prize_amount: EFFICIENCY_GRAND_PRIZE,
        payroll_object: buildPayrollObject(winner.name, winner.total_trips, winner.avg_kmpl, true, winner.driver_id),
      },
      top3: snapshotResults,
      payroll_record_id: payrollRecord?.id || null,
      badge_awarded: !!badgeResult,
    });
  } catch (err) {
    logger.error('POST /leaderboard/finalize error:', err);
    return res.status(500).json({ error: err.message || 'Finalization failed' });
  }
});

export default router;
