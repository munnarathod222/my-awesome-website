/**
 * escalationLedgerService.js (100. Owner Escalation)
 * ─────────────────────────────────────────────────────────────────────────────
 * Dynamic owner resolution (Jai Bhavani Operations root superuser), SLA breach
 * detection, and Owner Inbox escalation lifecycle management.
 */

import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import getWorkforceDb from './supabaseWorkforceClient.js';
import * as productivityService from './productivityService.js';
import * as auditService from './auditService.js';

export async function resolvePrimaryOwner() {
  try {
    const db = getWorkforceDb();
    if (db.isConfigured()) {
      const owners = await db.select('org_users', {
        select: 'id,full_name,email,role_slug,hierarchy_level,is_active',
        is_active: 'eq.true',
        order: 'hierarchy_level.asc',
        limit: '5',
      }).catch(() => []);
      const superOwner = (owners || []).find((o) =>
        ['super_admin', 'superuser', 'owner'].includes(String(o.role_slug || '').toLowerCase())
      ) || owners?.[0];
      if (superOwner) {
        return {
          id: superOwner.id,
          name: superOwner.full_name || 'Jai Bhavani Operations',
          email: superOwner.email || 'operations@jaibhavanicargo.com',
        };
      }
    }
  } catch (_) {}

  return {
    id: 'usr_pb_usr_ops_superadmin',
    name: 'Jai Bhavani Operations',
    email: 'operations@jaibhavanicargo.com',
  };
}

export async function escalateToOwner({
  escalationKey,
  sourceModule,
  entityType,
  entityId,
  entityLabel = '',
  title,
  summary = '',
  severity = 'Critical',
  tier = 3,
  slaDueAt = null,
}) {
  const db = getWorkforceDb();
  if (!db.isConfigured()) {
    throw Object.assign(new Error('Supabase workforce DB is not configured.'), { status: 503 });
  }
  const owner = await resolvePrimaryOwner();

  const existing = await db.select('escalation_events', {
    select: '*',
    escalation_key: `eq.${escalationKey}`,
    limit: '1',
  }).catch(() => []);

  if (Array.isArray(existing) && existing.length > 0 && existing[0].status === 'open') {
    return { created: false, escalation: existing[0] };
  }

  const payload = {
    escalation_key: escalationKey,
    source_module: sourceModule,
    entity_type: entityType,
    entity_id: String(entityId),
    entity_label: entityLabel,
    title,
    summary,
    severity: ['High', 'Critical', 'Emergency'].includes(severity) ? severity : 'Critical',
    tier: Number(tier) || 3,
    owner_user_id: owner.id,
    owner_name: owner.name,
    status: 'open',
    sla_due_at: slaDueAt || null,
    escalated_at: new Date().toISOString(),
  };

  const rows = await db.upsert('escalation_events', payload, 'escalation_key');
  const saved = Array.isArray(rows) ? rows[0] : rows;

  try {
    productivityService.createReminder({
      title: `🚨 OWNER ESCALATION: ${title}`,
      notes: `${summary || entityLabel} | Escalated to ${owner.name}`,
      priority: 'CRITICAL',
      trigger_time: new Date().toISOString(),
      related_entity_type: entityType,
      related_entity_id: String(entityId),
    }, { id: 'system', name: 'Owner Escalation Watchdog', role: 'system' });
  } catch (_) {}

  auditService.ingestEvent({
    module: 'ESCALATION',
    entity_type: entityType,
    entity_id: String(entityId),
    action: 'ESCALATED_TO_OWNER',
    outcome: 'WARNING',
    severity: 'HIGH',
    details: { escalationKey, title, owner: owner.name },
  });

  return { created: true, escalation: saved };
}

/**
 * Scans open tasks whose SLA due_at has passed and promotes them to Level 3 Owner Escalation.
 */
export async function scanSlaBreaches() {
  const db = getWorkforceDb();
  if (!db.isConfigured()) return { scanned: 0, newlyEscalated: 0 };

  const nowIso = new Date().toISOString();
  const overdueTasks = await db.select('ops_tasks_ledger', {
    select: '*',
    status: 'not.in.(Completed,Cancelled)',
    escalated_to_owner: 'eq.false',
    due_at: `lt.${nowIso}`,
    limit: '200',
  }).catch(() => []);

  let newlyEscalated = 0;
  const owner = await resolvePrimaryOwner();

  for (const task of overdueTasks || []) {
    try {
      await db.update('ops_tasks_ledger', { id: `eq.${task.id}` }, {
        escalation_level: 3,
        escalated_to_owner: true,
        escalated_to_name: owner.name,
        sla_breached_at: nowIso,
        priority: 'Critical',
      });

      if (task.pb_task_id) {
        await pb.collection('operations_tasks').update(task.pb_task_id, {
          escalation_level: 'Level 3',
          priority: 'Critical',
          accountable_owner_name: owner.name,
        }, { $autoCancel: false }).catch(() => {});
      }

      const res = await escalateToOwner({
        escalationKey: `ESC:${task.event_dedup_key}`,
        sourceModule: task.rule_code || task.source_type || 'SLA_WATCHDOG',
        entityType: task.entity_type,
        entityId: task.entity_id,
        entityLabel: task.entity_label,
        title: `SLA Breached: ${task.title}`,
        summary: `Assigned to ${task.assigned_to_name || task.assigned_role} and unresolved past due SLA (${task.due_at}).`,
        severity: 'Critical',
        tier: 3,
        slaDueAt: task.due_at,
      });

      if (res.created) newlyEscalated++;
    } catch (err) {
      logger.warn(`[EscalationLedger] Failed escalating task ${task.id}: ${err.message}`);
    }
  }

  return { scanned: (overdueTasks || []).length, newlyEscalated };
}

export async function listEscalations({ status = 'open', limit = 100 } = {}) {
  const db = getWorkforceDb();
  if (!db.isConfigured()) throw Object.assign(new Error('Supabase not configured.'), { status: 503 });

  const query = {
    select: '*',
    order: 'escalated_at.desc',
    limit: String(Math.min(300, Math.max(1, Number(limit) || 100))),
  };
  if (status && status !== 'all') query.status = `eq.${status}`;
  return (await db.select('escalation_events', query)) || [];
}

export async function actOnEscalation(id, { action, notes = '' }, actor = {}) {
  const db = getWorkforceDb();
  if (!db.isConfigured()) throw Object.assign(new Error('Supabase not configured.'), { status: 503 });

  const rows = await db.select('escalation_events', { select: '*', id: `eq.${id}`, limit: '1' });
  const existing = rows?.[0];
  if (!existing) throw Object.assign(new Error('Escalation event not found'), { status: 404 });

  const nowIso = new Date().toISOString();
  const patch = {};
  if (action === 'acknowledge') {
    patch.status = 'acknowledged';
    patch.acknowledged_by = actor.name || 'Jai Bhavani Operations';
    patch.acknowledged_at = nowIso;
    patch.resolution_notes = notes || existing.resolution_notes;
  } else if (action === 'resolve') {
    patch.status = 'resolved';
    patch.resolved_by = actor.name || 'Jai Bhavani Operations';
    patch.resolved_at = nowIso;
    patch.resolution_notes = notes || 'Resolved by Owner';
  } else if (action === 'override') {
    patch.status = 'overridden';
    patch.resolved_by = actor.name || 'Jai Bhavani Operations';
    patch.resolved_at = nowIso;
    patch.resolution_notes = notes || 'Superuser override granted';
  } else {
    throw Object.assign(new Error('Unsupported escalation action'), { status: 400 });
  }

  const updated = await db.update('escalation_events', { id: `eq.${id}` }, patch);

  auditService.ingestEvent({
    module: 'ESCALATION',
    entity_type: 'escalation_events',
    entity_id: id,
    action: `ESCALATION_${action.toUpperCase()}`,
    outcome: 'SUCCESS',
    details: { notes, actor: actor.name || 'Owner' },
  });

  return updated?.[0] || existing;
}
