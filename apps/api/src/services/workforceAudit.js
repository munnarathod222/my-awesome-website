/**
 * workforceAudit.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Dual immutable audit logging for Workforce & Biometric Attendance:
 *  1. Appends to Supabase `attendance_audit_logs` (immutable trigger-enforced).
 *  2. Mirrors to backend `auditService` tamper-evident hash chain.
 */

import getWorkforceDb from './supabaseWorkforceClient.js';
import * as auditService from './auditService.js';

export async function recordWorkforceAudit({
  actor = {},
  action,
  entityType,
  entityId,
  employeeId = null,
  beforeState = null,
  afterState = null,
  reason = '',
  ipAddress = '',
}) {
  const actorId = String(actor.userId || actor.id || 'system');
  const actorName = String(actor.fullName || actor.name || 'System');
  const actorRole = String(actor.role || 'system');

  try {
    auditService.ingestEvent(
      {
        module: 'HR_ATTENDANCE',
        entity_type: entityType,
        entity_id: String(entityId || ''),
        action,
        outcome: 'SUCCESS',
        severity: action.includes('OVERRIDE') || action.includes('FINALIZE') ? 'WARN' : 'INFO',
        details: `${action} on ${entityType} (${entityId})${reason ? ` | Reason: ${reason}` : ''}`,
        previous_values: beforeState,
        new_values: afterState,
      },
      { actorId, actorRole, ip: ipAddress }
    );
  } catch (_) {}

  try {
    const db = getWorkforceDb();
    if (!db.isConfigured()) return null;
    const rows = await db.insert('attendance_audit_logs', {
      actor_id: actorId,
      actor_name: actorName,
      actor_role: actorRole,
      action,
      entity_type: entityType,
      entity_id: String(entityId || ''),
      employee_id: employeeId || null,
      before_state: beforeState,
      after_state: afterState,
      reason: String(reason || ''),
      ip_address: String(ipAddress || ''),
    });
    return Array.isArray(rows) ? rows[0] : rows;
  } catch (_) {
    return null;
  }
}
