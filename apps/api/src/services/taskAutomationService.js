/**
 * taskAutomationService.js (91. Task Auto-Creation)
 * ─────────────────────────────────────────────────────────────────────────────
 * Event-driven & rule-driven task creation with Postgres unique-partial-index
 * deduplication (`event_dedup_key`) and live PocketBase `operations_tasks` sync.
 */

import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import getWorkforceDb from './supabaseWorkforceClient.js';
import * as productivityService from './productivityService.js';
import * as auditService from './auditService.js';

function makeErr(message, status = 400, code = 'TASK_AUTOMATION_ERROR') {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

async function resolveDefaultAssigneeForRole(assignedRole = 'fleet_manager') {
  const cleanRole = String(assignedRole || 'fleet_manager').toLowerCase();
  try {
    const users = await pb.collection('users').getFullList({ $autoCancel: false }).catch(() => []);
    const active = (users || []).filter((u) => u.active !== false);
    const match = active.find((u) => String(u.role || '').toLowerCase().includes(cleanRole))
      || active.find((u) => ['manager', 'admin', 'super_admin'].includes(String(u.role || '').toLowerCase()))
      || active[0];
    if (match) {
      return {
        id: match.id,
        name: match.full_name || match.name || 'Jai Bhavani Operations',
        phone: match.phone || '',
      };
    }
  } catch (_) {}
  return { id: 'usr_pb_usr_ops_superadmin', name: 'Jai Bhavani Operations', phone: '' };
}

/**
 * Creates an automated operational task exactly once per active `eventDedupKey`.
 * Subsequent invocations while an open task with the same key exists return `{ created: false, task }`.
 */
export async function createDeduplicatedTask({
  eventDedupKey,
  ruleCode = '',
  sourceType = 'business_rule',
  entityType,
  entityId,
  entityLabel = '',
  title,
  description = '',
  category = 'Maintenance & Workshop',
  priority = 'High',
  assignedRole = 'fleet_manager',
  assignedToId = '',
  assignedToName = '',
  dueHours = 24,
  escalatedToOwner = false,
  ownerName = 'Jai Bhavani Operations',
}) {
  if (!eventDedupKey || !entityType || !entityId || !title) {
    throw makeErr('eventDedupKey, entityType, entityId, and title are required');
  }

  const db = getWorkforceDb();
  if (!db.isConfigured()) {
    throw makeErr('Supabase workforce DB is not configured.', 503, 'SUPABASE_NOT_CONFIGURED');
  }

  const existing = await db.select('ops_tasks_ledger', {
    select: '*',
    event_dedup_key: `eq.${eventDedupKey}`,
    status: 'not.in.(Completed,Cancelled)',
    limit: '1',
  }).catch(() => []);

  if (Array.isArray(existing) && existing.length > 0) {
    return { created: false, task: existing[0] };
  }

  const resolvedAssignee = (!assignedToId || !assignedToName)
    ? await resolveDefaultAssigneeForRole(assignedRole)
    : { id: assignedToId, name: assignedToName, phone: '' };

  const dueAtIso = new Date(Date.now() + Math.max(0.5, Number(dueHours || 24)) * 3600000).toISOString();

  // Mirror cleanly into PocketBase operations_tasks so TaskManagerPage displays it live
  let pbTaskId = '';
  try {
    const pbRecord = await pb.collection('operations_tasks').create({
      title,
      description,
      assigned_to: resolvedAssignee.id || '',
      assigned_to_name: resolvedAssignee.name || 'Operations Team',
      assigned_to_phone: resolvedAssignee.phone || '',
      priority: ['Critical', 'High', 'Medium', 'Low'].includes(priority) ? priority : 'High',
      category,
      status: 'To Do',
      due_date: dueAtIso.slice(0, 10),
      related_entity_type: entityType,
      related_entity_id: String(entityId),
      escalation_level: escalatedToOwner ? 'Level 3' : '',
      accountable_owner_name: ownerName,
    }, { $autoCancel: false });
    pbTaskId = pbRecord?.id || '';
  } catch (pbErr) {
    logger.warn(`[TaskAutomation] PocketBase mirror warning: ${pbErr.message}`);
  }

  const payload = {
    event_dedup_key: eventDedupKey,
    pb_task_id: pbTaskId,
    rule_code: ruleCode,
    source_type: sourceType,
    entity_type: entityType,
    entity_id: String(entityId),
    entity_label: entityLabel,
    title,
    description,
    category,
    priority: ['Critical', 'High', 'Medium', 'Low'].includes(priority) ? priority : 'High',
    status: 'To Do',
    assigned_role: assignedRole,
    assigned_to_id: resolvedAssignee.id || '',
    assigned_to_name: resolvedAssignee.name || 'Operations Team',
    due_at: dueAtIso,
    escalation_level: escalatedToOwner ? 3 : 1,
    escalated_to_owner: Boolean(escalatedToOwner),
    escalated_to_name: ownerName,
  };

  let inserted;
  try {
    inserted = await db.insert('ops_tasks_ledger', payload);
  } catch (insertErr) {
    if (insertErr.code === 'CONFLICT' || insertErr.status === 409) {
      const retry = await db.select('ops_tasks_ledger', {
        select: '*',
        event_dedup_key: `eq.${eventDedupKey}`,
        status: 'not.in.(Completed,Cancelled)',
        limit: '1',
      }).catch(() => []);
      if (pbTaskId) {
        await pb.collection('operations_tasks').delete(pbTaskId, { $autoCancel: false }).catch(() => {});
      }
      return { created: false, task: retry?.[0] || null };
    }
    throw insertErr;
  }

  const createdRow = Array.isArray(inserted) ? inserted[0] : inserted;

  try {
    productivityService.createReminder({
      title: `🤖 Auto-Task [${priority}]: ${title}`,
      notes: `${description || entityLabel} | Assigned: ${payload.assigned_to_name} | Rule: ${ruleCode || 'System'}`,
      priority: priority === 'Critical' ? 'CRITICAL' : priority === 'High' ? 'HIGH' : 'MEDIUM',
      trigger_time: new Date().toISOString(),
      related_entity_type: entityType,
      related_entity_id: String(entityId),
    }, { id: 'system', name: 'Workflow Automation Engine', role: 'system' });
  } catch (_) {}

  auditService.ingestEvent({
    module: 'AUTOMATION',
    entity_type: 'ops_tasks_ledger',
    entity_id: createdRow?.id || eventDedupKey,
    action: 'TASK_AUTO_CREATED',
    outcome: 'SUCCESS',
    severity: priority === 'Critical' ? 'HIGH' : 'MEDIUM',
    details: { ruleCode, eventDedupKey, entityType, entityId, title },
  });

  return { created: true, task: createdRow };
}

export async function listOpsTasks({ status = 'all', priority = 'all', escalatedOnly = false, limit = 150 } = {}) {
  const db = getWorkforceDb();
  if (!db.isConfigured()) throw makeErr('Supabase workforce DB is not configured.', 503);

  const query = {
    select: '*',
    order: 'created_at.desc',
    limit: String(Math.min(500, Math.max(1, Number(limit) || 150))),
  };
  if (status && status !== 'all') {
    if (status === 'open') query.status = 'not.in.(Completed,Cancelled)';
    else query.status = `eq.${status}`;
  }
  if (priority && priority !== 'all') query.priority = `eq.${priority}`;
  if (escalatedOnly) query.escalated_to_owner = 'eq.true';

  return (await db.select('ops_tasks_ledger', query)) || [];
}

export async function updateOpsTaskStatus(id, { status, assigned_to_name, priority }, actor = {}) {
  const db = getWorkforceDb();
  if (!db.isConfigured()) throw makeErr('Supabase workforce DB is not configured.', 503);

  const rows = await db.select('ops_tasks_ledger', { select: '*', id: `eq.${id}`, limit: '1' });
  const existing = rows?.[0];
  if (!existing) throw makeErr('Automated task not found', 404, 'TASK_NOT_FOUND');

  const patch = {};
  if (status) {
    patch.status = status;
    if (status === 'Completed') patch.completed_at = new Date().toISOString();
  }
  if (assigned_to_name) patch.assigned_to_name = assigned_to_name;
  if (priority) patch.priority = priority;

  const updatedRows = await db.update('ops_tasks_ledger', { id: `eq.${id}` }, patch);
  const updated = updatedRows?.[0] || existing;

  if (existing.pb_task_id) {
    await pb.collection('operations_tasks').update(existing.pb_task_id, {
      ...(status ? { status } : {}),
      ...(assigned_to_name ? { assigned_to_name } : {}),
      ...(priority ? { priority } : {}),
    }, { $autoCancel: false }).catch(() => {});
  }

  // If completed, auto-resolve linked escalation events cleanly
  if (status === 'Completed' && existing.event_dedup_key) {
    await db.update('escalation_events', {
      escalation_key: `eq.ESC:${existing.event_dedup_key}`,
      status: 'in.(open,acknowledged)',
    }, {
      status: 'resolved',
      resolved_by: actor.name || 'Operations',
      resolved_at: new Date().toISOString(),
      resolution_notes: 'Auto-resolved upon linked task completion.',
    }).catch(() => {});
  }

  auditService.ingestEvent({
    module: 'AUTOMATION',
    entity_type: 'ops_tasks_ledger',
    entity_id: id,
    action: 'TASK_UPDATED',
    outcome: 'SUCCESS',
    details: { patch, actor: actor.name || 'System' },
  });

  return updated;
}
