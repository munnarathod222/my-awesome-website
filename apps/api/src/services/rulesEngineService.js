/**
 * rulesEngineService.js (97. Business Rules Builder & Automation Rule 01)
 * ─────────────────────────────────────────────────────────────────────────────
 * Safe, deterministic IF/THEN condition interpreter with zero eval/dynamic code.
 * Supports scheduled evaluations, real-time triggers, live Dry-Run previews,
 * and automatic Rule 01 Truck Maintenance Overdue enforcement.
 */

import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import getWorkforceDb from './supabaseWorkforceClient.js';
import * as productivityService from './productivityService.js';
import * as auditService from './auditService.js';
import { createDeduplicatedTask } from './taskAutomationService.js';
import { escalateToOwner, resolvePrimaryOwner } from './escalationLedgerService.js';

function makeErr(message, status = 400, code = 'RULES_ENGINE_ERROR') {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

const VALID_OPERATORS = new Set(['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'not_in', 'contains', 'days_until_lte']);

export function evaluateCondition(snapshot, cond) {
  if (!cond || !cond.field || !VALID_OPERATORS.has(cond.operator)) return false;
  const left = snapshot?.[cond.field];
  const right = cond.value_field ? snapshot?.[cond.value_field] : cond.value;

  switch (cond.operator) {
    case 'eq': return left === right || String(left) === String(right);
    case 'neq': return left !== right && String(left) !== String(right);
    case 'gt': return Number(left) > Number(right);
    case 'gte': return Number(left) >= Number(right);
    case 'lt': return Number(left) < Number(right);
    case 'lte': return Number(left) <= Number(right);
    case 'in': return Array.isArray(right) && right.map(String).includes(String(left));
    case 'not_in': return Array.isArray(right) && !right.map(String).includes(String(left));
    case 'contains': return String(left || '').toLowerCase().includes(String(right || '').toLowerCase());
    case 'days_until_lte': {
      if (!left) return false;
      const ms = new Date(left).getTime() - Date.now();
      return !Number.isNaN(ms) && Math.round(ms / 86400000) <= Number(right);
    }
    default: return false;
  }
}

export function evaluateRuleSnapshot(rule, snapshot) {
  const conditions = Array.isArray(rule.conditions_json) ? rule.conditions_json : [];
  if (conditions.length === 0) return false;
  if (String(rule.condition_logic || 'AND').toUpperCase() === 'OR') {
    return conditions.some((c) => evaluateCondition(snapshot, c));
  }
  return conditions.every((c) => evaluateCondition(snapshot, c));
}

/**
 * Builds live per-truck / per-interval operational snapshots combining
 * trucks.base_odometer, fuel_tracker, trip_logs, and service_intervals.
 */
async function collectTruckMaintenanceSnapshots() {
  const [trucks, intervals, fuelLogs, trips] = await Promise.all([
    pb.collection('trucks').getFullList({ $autoCancel: false }).catch(() => []),
    pb.collection('service_intervals').getFullList({ $autoCancel: false }).catch(() => []),
    pb.collection('fuel_tracker').getFullList({ sort: '-date', $autoCancel: false }).catch(() => []),
    pb.collection('trip_logs').getFullList({ sort: '-date', $autoCancel: false }).catch(() => []),
  ]);

  const maxOdoByTruck = new Map();
  for (const t of trucks || []) {
    maxOdoByTruck.set(t.id, Number(t.base_odometer || t.current_odometer || 0));
  }
  for (const f of fuelLogs || []) {
    const tid = f.truck_id;
    const odo = Number(f.odometer || f.kms || 0);
    if (tid && odo > (maxOdoByTruck.get(tid) || 0)) maxOdoByTruck.set(tid, odo);
  }
  for (const tr of trips || []) {
    const tid = tr.truck_id;
    const odo = Number(tr.end_odometer || tr.start_odometer || 0);
    if (tid && odo > (maxOdoByTruck.get(tid) || 0)) maxOdoByTruck.set(tid, odo);
  }

  const intervalsByTruck = new Map();
  for (const iv of intervals || []) {
    if (!iv.truck_id) continue;
    if (!intervalsByTruck.has(iv.truck_id)) intervalsByTruck.set(iv.truck_id, []);
    intervalsByTruck.get(iv.truck_id).push(iv);
  }

  const snapshots = [];
  for (const truck of trucks || []) {
    if (truck.is_active === false || truck.status === 'Sold' || truck.status === 'Retired') continue;
    const currentOdo = maxOdoByTruck.get(truck.id) || 0;
    const truckIntervals = intervalsByTruck.get(truck.id) || [];

    if (truckIntervals.length === 0) {
      // Fallback 10,000 km standard service baseline if truck uses base_odometer without custom interval rows
      const lastServiced = Number(truck.last_serviced_odometer || truck.base_odometer || 0);
      const targetKm = Number(truck.service_interval_km || 10000);
      const kmsSince = Math.max(0, currentOdo - lastServiced);
      if (currentOdo > 0) {
        snapshots.push({
          entity_type: 'trucks',
          entity_id: truck.id,
          entity_label: truck.truck_number || truck.registration_number || truck.id,
          truck_id: truck.id,
          truck_number: truck.truck_number || truck.registration_number || truck.id,
          component_name: 'General Periodic Service',
          current_odometer: currentOdo,
          last_serviced_odometer: lastServiced,
          kms_since_service: kmsSince,
          service_target_km: targetKm,
          overdue_by_km: kmsSince - targetKm,
          dedup_token: `${truck.id}:general:${lastServiced}`,
        });
      }
      continue;
    }

    for (const iv of truckIntervals) {
      const targetKm = Number(iv.target_km || iv.interval_km || 10000);
      const lastServiced = Number(iv.last_serviced_odometer || 0);
      const kmsSince = Math.max(0, currentOdo - lastServiced);
      snapshots.push({
        entity_type: 'trucks',
        entity_id: truck.id,
        entity_label: `${truck.truck_number || truck.id} (${iv.component_name || 'Service'})`,
        truck_id: truck.id,
        truck_number: truck.truck_number || truck.id,
        component_name: iv.component_name || 'Scheduled Service',
        current_odometer: currentOdo,
        last_serviced_odometer: lastServiced,
        kms_since_service: kmsSince,
        service_target_km: targetKm,
        overdue_by_km: kmsSince - targetKm,
        dedup_token: `${truck.id}:${iv.id}:${lastServiced}`,
      });
    }
  }
  return snapshots;
}

async function collectCleaningSnapshots() {
  const db = getWorkforceDb();
  const schedules = await db.select('vehicle_cleaning_schedules', { select: '*' }).catch(() => []);
  const nowMs = Date.now();
  return (schedules || []).map((s) => {
    const daysSince = s.last_cleaned_at
      ? Math.floor((nowMs - new Date(s.last_cleaned_at).getTime()) / 86400000)
      : Number(s.interval_days || 15);
    return {
      entity_type: 'vehicle_cleaning',
      entity_id: s.truck_id || s.truck_number,
      entity_label: s.truck_number,
      truck_id: s.truck_id,
      truck_number: s.truck_number,
      trips_since_clean: Number(s.trips_since_clean || 0),
      interval_trips: Number(s.interval_trips || 3),
      days_since_clean: daysSince,
      interval_days: Number(s.interval_days || 15),
      dedup_token: `${s.truck_number}:${s.last_cleaned_at || 'never'}`,
    };
  });
}

async function collectAgedBankExceptionSnapshots() {
  const db = getWorkforceDb();
  const rows = await db.select('bank_transactions', {
    select: '*',
    status: 'in.(unmatched,exception)',
    limit: '300',
  }).catch(() => []);
  const nowMs = Date.now();
  return (rows || []).map((tx) => ({
    entity_type: 'bank_transactions',
    entity_id: tx.id,
    entity_label: `${tx.direction?.toUpperCase()} ₹${tx.amount} (${tx.extracted_utr || tx.txn_date})`,
    status: tx.status,
    amount: Number(tx.amount || 0),
    direction: tx.direction,
    age_hours: Math.round((nowMs - new Date(tx.created_at).getTime()) / 3600000),
    dedup_token: tx.id,
  }));
}

export async function loadSnapshotsForTrigger(triggerEvent) {
  switch (triggerEvent) {
    case 'truck.odometer_check':
      return collectTruckMaintenanceSnapshots();
    case 'vehicle.cleaning_check':
      return collectCleaningSnapshots();
    case 'bank.exception_check':
      return collectAgedBankExceptionSnapshots();
    default:
      return [];
  }
}

export async function listBusinessRules() {
  const db = getWorkforceDb();
  if (!db.isConfigured()) throw makeErr('Supabase workforce DB is not configured.', 503);
  return (await db.select('business_rules', { select: '*', order: 'created_at.asc' })) || [];
}

export async function createOrUpdateRule(payload, actor = {}) {
  const db = getWorkforceDb();
  if (!db.isConfigured()) throw makeErr('Supabase workforce DB is not configured.', 503);

  const ruleCode = String(payload.rule_code || `RULE-${Date.now().toString(36).toUpperCase()}`).trim();
  const cleanConditions = Array.isArray(payload.conditions_json) ? payload.conditions_json : [];
  for (const c of cleanConditions) {
    if (!c.field || !VALID_OPERATORS.has(c.operator)) {
      throw makeErr(`Invalid condition operator "${c.operator}".`);
    }
  }

  const rowPayload = {
    rule_code: ruleCode,
    name: String(payload.name || '').trim(),
    description: String(payload.description || '').trim(),
    category: payload.category || 'custom',
    is_active: payload.is_active !== false,
    trigger_mode: payload.trigger_mode || 'schedule',
    trigger_event: payload.trigger_event || 'truck.odometer_check',
    condition_logic: String(payload.condition_logic || 'AND').toUpperCase() === 'OR' ? 'OR' : 'AND',
    conditions_json: cleanConditions,
    actions_json: Array.isArray(payload.actions_json) ? payload.actions_json : [],
    sla_hours: Math.max(0.5, Number(payload.sla_hours || 24)),
    escalate_to_owner_on_sla: payload.escalate_to_owner_on_sla !== false,
    block_dispatch_on_breach: Boolean(payload.block_dispatch_on_breach),
    cooldown_hours: Math.max(1, Number(payload.cooldown_hours || 12)),
    created_by: actor.name || actor.email || 'Admin',
  };

  if (!rowPayload.name) throw makeErr('Rule name is required.');

  let saved;
  if (payload.id) {
    const updated = await db.update('business_rules', { id: `eq.${payload.id}` }, rowPayload);
    saved = updated?.[0];
  } else {
    const inserted = await db.upsert('business_rules', rowPayload, 'rule_code');
    saved = inserted?.[0];
  }

  auditService.ingestEvent({
    module: 'RULES_ENGINE',
    entity_type: 'business_rules',
    entity_id: saved?.id || ruleCode,
    action: payload.id ? 'RULE_UPDATED' : 'RULE_CREATED',
    outcome: 'SUCCESS',
    details: { ruleCode, name: rowPayload.name, actor: actor.name || 'Admin' },
  });

  return saved;
}

export async function dryRunRule(rulePayload) {
  const snapshots = await loadSnapshotsForTrigger(rulePayload.trigger_event || 'truck.odometer_check');
  const matches = [];
  for (const snap of snapshots) {
    if (evaluateRuleSnapshot(rulePayload, snap)) {
      matches.push(snap);
    }
  }
  return {
    trigger_event: rulePayload.trigger_event,
    evaluated_count: snapshots.length,
    matched_count: matches.length,
    matches: matches.slice(0, 50),
  };
}

/**
 * Evaluates a single ad-hoc event snapshot immediately (e.g. accident.reported).
 */
export async function evaluateEventTrigger(triggerEvent, snapshot) {
  const db = getWorkforceDb();
  if (!db.isConfigured()) return { triggered: 0 };

  const rules = await db.select('business_rules', {
    select: '*',
    is_active: 'eq.true',
    trigger_event: `eq.${triggerEvent}`,
  }).catch(() => []);

  let triggered = 0;
  const owner = await resolvePrimaryOwner();
  for (const rule of rules || []) {
    if (!evaluateRuleSnapshot(rule, snapshot)) continue;
    triggered++;
    const dedupKey = `${rule.rule_code}:${snapshot.dedup_token || snapshot.entity_id}`;
    await executeRuleActions(rule, snapshot, dedupKey, owner, db);
  }
  return { triggered };
}

async function executeRuleActions(rule, snap, dedupKey, owner, db) {
  const actions = Array.isArray(rule.actions_json) ? rule.actions_json : [];
  const taken = [];

  for (const act of actions) {
    if (act.type === 'CREATE_TASK') {
      const desc = snap.component_name
        ? `${snap.truck_number} (${snap.component_name}): ${snap.kms_since_service} km since service (limit ${snap.service_target_km} km, current odo ${snap.current_odometer} km).`
        : `${rule.description} — Entity: ${snap.entity_label}`;
      const res = await createDeduplicatedTask({
        eventDedupKey: dedupKey,
        ruleCode: rule.rule_code,
        sourceType: 'business_rule',
        entityType: snap.entity_type,
        entityId: snap.entity_id,
        entityLabel: snap.entity_label,
        title: `${rule.name}: ${snap.entity_label}`,
        description: desc,
        category: act.category || 'Maintenance & Workshop',
        priority: act.priority || 'Critical',
        assignedRole: act.assigned_role || 'fleet_manager',
        dueHours: rule.sla_hours || 24,
        escalatedToOwner: false,
        ownerName: owner.name,
      });
      taken.push({ action: 'CREATE_TASK', created: res.created, task_id: res.task?.id });
    } else if (act.type === 'NOTIFY_BELL') {
      try {
        productivityService.createReminder({
          title: `⚙️ ${rule.name}: ${snap.entity_label}`,
          notes: rule.description,
          priority: act.priority || 'HIGH',
          trigger_time: new Date().toISOString(),
          related_entity_type: snap.entity_type,
          related_entity_id: String(snap.entity_id),
        }, { id: 'system', name: 'Business Rules Engine', role: 'system' });
        taken.push({ action: 'NOTIFY_BELL' });
      } catch (_) {}
    } else if (act.type === 'FLAG_ENTITY' && snap.entity_type === 'trucks') {
      await pb.collection('trucks').update(snap.entity_id, {
        maintenance_flag: act.flag || 'OVERDUE_INSPECTION',
      }, { $autoCancel: false }).catch(() => {});
      taken.push({ action: 'FLAG_ENTITY', flag: act.flag || 'OVERDUE_INSPECTION' });
    } else if (act.type === 'ESCALATE_OWNER' && Number(act.after_hours || 0) === 0) {
      await escalateToOwner({
        escalationKey: `ESC:${dedupKey}`,
        sourceModule: rule.rule_code,
        entityType: snap.entity_type,
        entityId: snap.entity_id,
        entityLabel: snap.entity_label,
        title: `${rule.name}: ${snap.entity_label}`,
        summary: rule.description,
        severity: 'Critical',
        tier: 3,
      });
      taken.push({ action: 'ESCALATE_OWNER' });
    }
  }

  await db.insert('rule_execution_logs', {
    rule_id: rule.id,
    rule_code: rule.rule_code,
    entity_type: snap.entity_type,
    entity_id: String(snap.entity_id),
    entity_label: snap.entity_label || '',
    matched: true,
    actions_taken_json: taken,
    created_task_dedup_key: dedupKey,
  }).catch(() => {});
}

export async function evaluateAllScheduledRules({ triggerEvent = null } = {}) {
  const db = getWorkforceDb();
  if (!db.isConfigured()) return { evaluatedRules: 0, totalMatches: 0 };

  const query = { select: '*', is_active: 'eq.true', trigger_mode: 'in.(schedule,both)' };
  if (triggerEvent) query.trigger_event = `eq.${triggerEvent}`;
  const rules = await db.select('business_rules', query).catch(() => []);
  const owner = await resolvePrimaryOwner();

  const snapshotCache = new Map();
  let totalMatches = 0;

  for (const rule of rules || []) {
    try {
      if (!snapshotCache.has(rule.trigger_event)) {
        snapshotCache.set(rule.trigger_event, await loadSnapshotsForTrigger(rule.trigger_event));
      }
      const snapshots = snapshotCache.get(rule.trigger_event) || [];
      let ruleMatchCount = 0;

      for (const snap of snapshots) {
        if (!evaluateRuleSnapshot(rule, snap)) continue;
        ruleMatchCount++;
        totalMatches++;
        const dedupKey = `${rule.rule_code}:${snap.dedup_token || snap.entity_id}`;
        await executeRuleActions(rule, snap, dedupKey, owner, db);
      }

      await db.update('business_rules', { id: `eq.${rule.id}` }, {
        last_evaluated_at: new Date().toISOString(),
        last_triggered_count: ruleMatchCount,
      }).catch(() => {});
    } catch (err) {
      logger.warn(`[RulesEngine] Rule ${rule.rule_code} evaluation warning: ${err.message}`);
    }
  }

  return { evaluatedRules: (rules || []).length, totalMatches };
}
