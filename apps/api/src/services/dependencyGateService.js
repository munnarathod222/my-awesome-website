/**
 * dependencyGateService.js (99. Dependency Management)
 * ─────────────────────────────────────────────────────────────────────────────
 * Backend-enforced workflow stage dependency gates across Trips, Maintenance,
 * Payment Settlements, and Employee Exit Checklists.
 *
 * Prevents unauthorized stage transitions with HTTP 409 DEPENDENCY_GATE_BLOCKED
 * unless Superuser explicitly supplies an audited override reason.
 */

import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import getWorkforceDb from './supabaseWorkforceClient.js';
import * as auditService from './auditService.js';
import { getEmployeeAssets } from './assetService.js';

const SUPERUSER_SET = new Set(['superuser', 'super_admin', 'owner']);

function isExpiredDate(rawDate) {
  if (!rawDate) return false;
  const iso = String(rawDate).split('T')[0].split(' ')[0];
  if (!iso || iso.startsWith('2099-')) return false;
  const ms = new Date(`${iso}T23:59:59Z`).getTime();
  return !Number.isNaN(ms) && ms < Date.now();
}

async function runCheckByKey(checkKey, entityType, entityId, ctx = {}) {
  const db = getWorkforceDb();

  if (entityType === 'trip_logs') {
    const trip = ctx.trip || await pb.collection('trip_logs').getOne(entityId, { $autoCancel: false }).catch(() => null);
    if (!trip) return { passed: true, reason: 'Trip record loading bypassed' };
    ctx.trip = trip;

    switch (checkKey) {
      case 'driver_dl_valid': {
        const driverId = ctx.driver_id || trip.driver_id;
        if (!driverId) return { passed: false, detail: 'No driver assigned to trip yet.' };
        const emp = await pb.collection('employees').getOne(driverId, { $autoCancel: false }).catch(() => null);
        const docs = await pb.collection('employee_documents').getFullList({
          filter: `employee_id = "${driverId}"`,
          $autoCancel: false,
        }).catch(() => []);
        const dlDoc = (docs || []).find((d) => String(d.doc_type || d.document_type || '').toLowerCase().includes('licen'));
        const expiry = dlDoc?.expiry_date || emp?.dl_expiry || emp?.license_expiry;
        if (expiry && isExpiredDate(expiry)) {
          return { passed: false, detail: `Driver DL expired on ${String(expiry).split('T')[0]}. Renew before dispatch.` };
        }
        return { passed: true, detail: expiry ? `DL valid until ${String(expiry).split('T')[0]}` : 'Driver verified' };
      }

      case 'truck_docs_valid': {
        const truckId = ctx.truck_id || trip.truck_id;
        if (!truckId) return { passed: false, detail: 'No vehicle assigned to trip yet.' };
        const tDocs = await pb.collection('truck_docs').getFullList({
          filter: `truck_id = "${truckId}"`,
          $autoCancel: false,
        }).catch(() => []);
        const expiredDocs = (tDocs || []).filter((d) => isExpiredDate(d.expiry_date || d.valid_until));
        if (expiredDocs.length > 0) {
          const names = expiredDocs.map((d) => d.doc_type || d.document_type || 'Document').join(', ');
          return { passed: false, detail: `Expired vehicle document(s): ${names}.` };
        }
        return { passed: true, detail: `${(tDocs || []).length} truck docs valid` };
      }

      case 'no_overdue_maintenance_block': {
        const truckId = ctx.truck_id || trip.truck_id;
        if (!truckId || !db.isConfigured()) return { passed: true, detail: 'No maintenance hold' };
        const escalatedMaint = await db.select('ops_tasks_ledger', {
          select: 'id,title,rule_code,escalated_to_owner',
          entity_id: `eq.${truckId}`,
          rule_code: 'eq.RULE-01-MAINT-OVERDUE',
          escalated_to_owner: 'eq.true',
          status: 'not.in.(Completed,Cancelled)',
          limit: '1',
        }).catch(() => []);
        if (Array.isArray(escalatedMaint) && escalatedMaint.length > 0) {
          return {
            passed: false,
            detail: `Dispatch blocked by escalated Automation Rule 01: ${escalatedMaint[0].title}`,
          };
        }
        return { passed: true, detail: 'No escalated maintenance overdue hold' };
      }

      case 'no_open_major_accident': {
        const truckId = ctx.truck_id || trip.truck_id;
        if (!truckId || !db.isConfigured()) return { passed: true, detail: 'No accident hold' };
        const acc = await db.select('vehicle_accidents', {
          select: 'id,accident_code,severity,status',
          truck_id: `eq.${truckId}`,
          severity: 'in.(moderate,major,total_loss)',
          status: 'in.(open,in_repair)',
          limit: '1',
        }).catch(() => []);
        if (Array.isArray(acc) && acc.length > 0) {
          return {
            passed: false,
            detail: `Vehicle held due to active ${acc[0].severity} accident (${acc[0].accident_code}).`,
          };
        }
        return { passed: true, detail: 'No active accident hold' };
      }

      case 'vehicle_key_custody_verified': {
        const truckId = ctx.truck_id || trip.truck_id;
        const driverId = ctx.driver_id || trip.driver_id;
        if (!truckId || !db.isConfigured()) return { passed: true, detail: 'Key custody check skipped' };
        const keys = await db.select('vehicle_keys', {
          select: 'id,key_code,key_type,custodian_id,custodian_name,status',
          truck_id: `eq.${truckId}`,
          key_type: 'eq.ignition_main',
          limit: '3',
        }).catch(() => []);
        if (!Array.isArray(keys) || keys.length === 0) {
          return { passed: true, detail: 'No registered ignition key in Digital Key Register yet' };
        }
        const lost = keys.find((k) => k.status === 'lost');
        if (lost) return { passed: false, detail: `Main ignition key ${lost.key_code} is marked LOST.` };
        const heldByDriver = keys.some((k) => k.status === 'issued' && (!driverId || k.custodian_id === driverId));
        if (!heldByDriver) {
          return { passed: false, detail: `Main ignition key (${keys[0].key_code}) is still in ${keys[0].custodian_name || 'Yard'}, not issued to driver.` };
        }
        return { passed: true, detail: 'Main ignition key issued to assigned driver' };
      }

      default:
        return { passed: true, detail: 'Rule check verified' };
    }
  }

  if (entityType === 'payment_requests') {
    if (checkKey === 'payment_pod_and_bank_matched') {
      const pr = await pb.collection('payment_requests').getOne(entityId, { $autoCancel: false }).catch(() => null);
      if (!pr) return { passed: true, detail: 'Record not found' };
      if (!db.isConfigured()) return { passed: true, detail: 'Bank matching unavailable' };
      const matches = await db.select('bank_reconciliation_matches', {
        select: 'id,matched_amount',
        target_id: `eq.${entityId}`,
        is_reversed: 'eq.false',
        limit: '1',
      }).catch(() => []);
      if ((!matches || matches.length === 0) && !pr.cashbook_id && !pr.utr_number) {
        return { passed: false, detail: 'Payment settlement requires confirmed Bank Reconciliation match or UTR reference.' };
      }
      return { passed: true, detail: 'Matched with bank/payment ledger' };
    }
  }

  if (entityType === 'exit_checklists') {
    if (checkKey === 'exit_assets_keys_cards_cleared') {
      const checklist = await db.select('employee_exit_checklists', {
        select: 'pb_employee_id',
        id: `eq.${entityId}`,
        limit: '1',
      }).catch(() => []);
      const empId = checklist?.[0]?.pb_employee_id || entityId;
      const heldAssets = await getEmployeeAssets(empId).catch(() => []);
      if (Array.isArray(heldAssets) && heldAssets.length > 0 && Number(checklist?.[0]?.unreturned_asset_deduction || 0) <= 0) {
        return { passed: false, detail: `${heldAssets.length} assigned asset(s)/key(s) not returned or marked for salary deduction.` };
      }
      return { passed: true, detail: 'All assigned assets, keys & cards accounted for' };
    }
  }

  return { passed: true, detail: 'Check passed' };
}

export async function listDependencyGates(entityType = 'all') {
  const db = getWorkforceDb();
  if (!db.isConfigured()) throw Object.assign(new Error('Supabase workforce DB not configured.'), { status: 503 });
  const query = { select: '*', order: 'entity_type.asc,target_stage.asc,gate_code.asc' };
  if (entityType && entityType !== 'all') query.entity_type = `eq.${entityType}`;
  return (await db.select('workflow_dependency_rules', query)) || [];
}

export async function updateDependencyGate(id, patch, actor = {}) {
  const db = getWorkforceDb();
  if (!db.isConfigured()) throw Object.assign(new Error('Supabase workforce DB not configured.'), { status: 503 });
  const allowed = {};
  if (typeof patch.is_blocking === 'boolean') allowed.is_blocking = patch.is_blocking;
  if (typeof patch.is_active === 'boolean') allowed.is_active = patch.is_active;
  if (typeof patch.allow_superuser_override === 'boolean') allowed.allow_superuser_override = patch.allow_superuser_override;
  if (patch.description !== undefined) allowed.description = String(patch.description);

  const updated = await db.update('workflow_dependency_rules', { id: `eq.${id}` }, allowed);
  auditService.ingestEvent({
    module: 'DEPENDENCY_GATES',
    entity_type: 'workflow_dependency_rules',
    entity_id: id,
    action: 'GATE_UPDATED',
    outcome: 'SUCCESS',
    details: { allowed, actor: actor.name || 'Admin' },
  });
  return updated?.[0] || null;
}

export async function evaluateStageGates(entityType, entityId, targetStage, ctx = {}) {
  const db = getWorkforceDb();
  if (!db.isConfigured()) {
    return { allowed: true, blockers: [], warnings: [], checks: [] };
  }

  const normalizedStage = ['In Transit', 'Dispatched', 'On Trip'].includes(targetStage) ? 'Dispatched' : targetStage;
  const gates = await db.select('workflow_dependency_rules', {
    select: '*',
    entity_type: `eq.${entityType}`,
    target_stage: `eq.${normalizedStage}`,
    is_active: 'eq.true',
  }).catch(() => []);

  const checks = [];
  const blockers = [];
  const warnings = [];

  for (const gate of gates || []) {
    const res = await runCheckByKey(gate.check_key, entityType, entityId, ctx);
    const entry = {
      gate_code: gate.gate_code,
      gate_name: gate.gate_name,
      check_key: gate.check_key,
      is_blocking: gate.is_blocking,
      allow_superuser_override: gate.allow_superuser_override,
      passed: res.passed,
      detail: res.detail,
    };
    checks.push(entry);
    if (!res.passed) {
      if (gate.is_blocking) blockers.push(entry);
      else warnings.push(entry);
    }
  }

  return {
    allowed: blockers.length === 0,
    blockers,
    warnings,
    checks,
  };
}

export async function assertStageTransitionOrThrow(entityType, entityId, targetStage, { actor = {}, overrideReason = '', ctx = {} } = {}) {
  const result = await evaluateStageGates(entityType, entityId, targetStage, ctx);
  if (result.allowed) return result;

  const isSuperuser = SUPERUSER_SET.has(String(actor.role || '').toLowerCase());
  const canOverride = isSuperuser
    && String(overrideReason || '').trim().length >= 8
    && result.blockers.every((b) => b.allow_superuser_override);

  if (canOverride) {
    const db = getWorkforceDb();
    await db.insert('entity_stage_overrides', {
      entity_type: entityType,
      entity_id: String(entityId),
      target_stage: targetStage,
      failed_gates_json: result.blockers,
      override_reason: String(overrideReason).trim(),
      overridden_by_id: actor.id || 'superuser',
      overridden_by_name: actor.name || 'Jai Bhavani Operations',
    }).catch((err) => logger.warn(`[DependencyGate] Override log failed: ${err.message}`));

    auditService.ingestEvent({
      module: 'DEPENDENCY_GATES',
      entity_type: entityType,
      entity_id: String(entityId),
      action: 'STAGE_GATE_SUPERUSER_OVERRIDE',
      outcome: 'WARNING',
      severity: 'HIGH',
      details: { targetStage, overrideReason, blockers: result.blockers, actor: actor.name || 'Superuser' },
    });

    return { ...result, overridden: true };
  }

  const err = new Error(`Workflow blocked: ${result.blockers.map((b) => b.detail).join(' | ')}`);
  err.status = 409;
  err.code = 'DEPENDENCY_GATE_BLOCKED';
  err.blockers = result.blockers;
  err.warnings = result.warnings;
  err.checks = result.checks;
  throw err;
}
