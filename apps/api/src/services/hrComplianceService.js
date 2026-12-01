import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import getWorkforceDb from './supabaseWorkforceClient.js';
import * as productivityService from './productivityService.js';

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const SEVERITY_RANK = {
  expired: 5,
  critical_7d: 4,
  warning_15d: 3,
  upcoming_30d: 2,
  upcoming_60d: 1,
  missing_doc: 3,
};

function todayIstIso() {
  return new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

function daysBetweenIst(expiryDateStr, todayIso) {
  if (!expiryDateStr) return null;
  const iso = String(expiryDateStr).split('T')[0].split(' ')[0];
  if (!iso || iso.startsWith('2099-')) return null;
  const expMs = new Date(`${iso}T00:00:00Z`).getTime();
  const todayMs = new Date(`${todayIso}T00:00:00Z`).getTime();
  if (Number.isNaN(expMs) || Number.isNaN(todayMs)) return null;
  return Math.round((expMs - todayMs) / 86400000);
}

function classifyDays(days) {
  if (days === null) return null;
  if (days < 0) return 'expired';
  if (days <= 7) return 'critical_7d';
  if (days <= 15) return 'warning_15d';
  if (days <= 30) return 'upcoming_30d';
  if (days <= 60) return 'upcoming_60d';
  return null;
}

function normalizeDocType(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s.includes('licen')) return 'driving_license';
  if (s.includes('aadha')) return 'aadhaar';
  if (s === 'pan' || s.includes('pan card')) return 'pan';
  if (s.includes('contract') || s.includes('offer')) return 'contract';
  if (s.includes('police')) return 'police_verification';
  if (s.includes('medical')) return 'medical';
  return s || 'other';
}

function buildHumanMessage(item) {
  if (item.severity === 'missing_doc') {
    return `${item.employee_name} (${item.employee_type}): Missing mandatory ${item.doc_type}`;
  }
  if (item.days_remaining < 0) {
    return `${item.employee_name} — ${item.doc_type} EXPIRED ${Math.abs(item.days_remaining)} day(s) ago (${item.expiry_date})`;
  }
  if (item.days_remaining === 0) {
    return `${item.employee_name} — ${item.doc_type} EXPIRES TODAY (${item.expiry_date})`;
  }
  return `${item.employee_name} — ${item.doc_type} expires in ${item.days_remaining} day(s) (${item.expiry_date})`;
}

/**
 * Computes live document compliance alerts from PocketBase employees + employee_documents
 * and optionally syncs them into Supabase hr_document_alerts + Notification Centre.
 */
export async function scanEmployeeDocumentCompliance({ notify = true } = {}) {
  const todayIso = todayIstIso();
  const [employees, docs] = await Promise.all([
    pb.collection('employees').getFullList({ $autoCancel: false }).catch(() => []),
    pb.collection('employee_documents').getFullList({ $autoCancel: false }).catch(() => []),
  ]);

  const activeEmployees = (employees || []).filter(
    (e) => !['relieved', 'terminated', 'inactive', 'exited'].includes(String(e.active_status || 'active').toLowerCase())
  );
  const empMap = new Map(activeEmployees.map((e) => [e.id, e]));
  const docsByEmp = new Map();
  for (const d of docs || []) {
    if (!d.employee_id) continue;
    if (!docsByEmp.has(d.employee_id)) docsByEmp.set(d.employee_id, []);
    docsByEmp.get(d.employee_id).push(d);
  }

  const computed = [];

  // 1. Expiring or Expired uploaded documents (including Driving Licenses, IDs, Contracts, Medical, Police Verification)
  for (const doc of docs || []) {
    const emp = empMap.get(doc.employee_id);
    if (!emp) continue; // Ignore already exited employees

    const iso = doc.expiry_date ? String(doc.expiry_date).split('T')[0].split(' ')[0] : null;
    const days = daysBetweenIst(iso, todayIso);
    const severity = classifyDays(days);
    if (!severity) continue;

    computed.push({
      alert_key: `doc:${doc.id}`,
      pb_employee_id: emp.id,
      employee_name: emp.name || emp.full_name || 'Employee',
      employee_type: emp.employee_type || 'staff',
      pb_doc_id: doc.id,
      doc_type: doc.document_type || 'Document',
      doc_number: doc.document_number || '',
      expiry_date: iso,
      days_remaining: days,
      severity,
    });
  }

  // 2. Check Driving License expiry directly on employee profile if stored there cleanly (drivers)
  for (const emp of activeEmployees) {
    const roleType = String(emp.employee_type || '').toLowerCase();
    const empDocs = docsByEmp.get(emp.id) || [];
    const normalizedTypes = new Set(empDocs.map((d) => normalizeDocType(d.document_type)));

    const dlIso = emp.license_expiry ? String(emp.license_expiry).split('T')[0].split(' ')[0] : null;
    if (dlIso && !empDocs.some((d) => normalizeDocType(d.document_type) === 'driving_license' && d.expiry_date)) {
      const days = daysBetweenIst(dlIso, todayIso);
      const sev = classifyDays(days);
      if (sev) {
        computed.push({
          alert_key: `emp_dl:${emp.id}`,
          pb_employee_id: emp.id,
          employee_name: emp.name || 'Driver',
          employee_type: emp.employee_type || 'driver',
          pb_doc_id: '',
          doc_type: 'Driving License',
          doc_number: emp.license_number || '',
          expiry_date: dlIso,
          days_remaining: days,
          severity: sev,
        });
      }
    }

    // Missing mandatory Driving License for drivers
    if (roleType === 'driver' && !normalizedTypes.has('driving_license') && !emp.license_number) {
      computed.push({
        alert_key: `missing:${emp.id}:driving_license`,
        pb_employee_id: emp.id,
        employee_name: emp.name || 'Driver',
        employee_type: 'driver',
        pb_doc_id: '',
        doc_type: 'Driving License',
        doc_number: '',
        expiry_date: null,
        days_remaining: null,
        severity: 'missing_doc',
      });
    }

    // Missing core ID Proof / Aadhaar for active staff
    if (!normalizedTypes.has('aadhaar') && !normalizedTypes.has('pan') && !normalizedTypes.has('id proof') && empDocs.length === 0) {
      computed.push({
        alert_key: `missing:${emp.id}:id_proof`,
        pb_employee_id: emp.id,
        employee_name: emp.name || 'Employee',
        employee_type: emp.employee_type || 'staff',
        pb_doc_id: '',
        doc_type: 'ID Proof / Contract',
        doc_number: '',
        expiry_date: null,
        days_remaining: null,
        severity: 'missing_doc',
      });
    }
  }

  const computedMap = new Map(computed.map((c) => [c.alert_key, c]));
  let newNotifications = 0;

  // Persist / reconcile with Supabase hr_document_alerts if migrated
  const db = getWorkforceDb();
  let dbReady = false;
  if (db.isConfigured()) {
    try {
      const existing = await db.select('hr_document_alerts', { select: '*', limit: '1000' });
      dbReady = true;
      const existingMap = new Map((existing || []).map((r) => [r.alert_key, r]));
      const nowIso = new Date().toISOString();

      // Auto-resolve previously open alerts that are no longer expiring or missing
      for (const oldRow of existing || []) {
        if (oldRow.status === 'open' && !computedMap.has(oldRow.alert_key)) {
          await db.update('hr_document_alerts', { id: `eq.${oldRow.id}` }, {
            status: 'renewed',
            resolved_by: 'System Auto-Scan',
            resolved_at: nowIso,
            updated_at: nowIso,
          }).catch(() => {});
        }
      }

      // Upsert current alerts and trigger Notification Centre reminder only when newly detected or severity escalated
      for (const item of computed) {
        const prev = existingMap.get(item.alert_key);
        const isSnoozed = prev?.status === 'snoozed' && prev.snooze_until && prev.snooze_until > todayIso;
        const isDismissedSameSeverity = prev?.status === 'dismissed' && prev.severity === item.severity;

        if (isSnoozed || isDismissedSameSeverity) {
          await db.update('hr_document_alerts', { id: `eq.${prev.id}` }, {
            days_remaining: item.days_remaining,
            expiry_date: item.expiry_date,
            updated_at: nowIso,
          }).catch(() => {});
          continue;
        }

        const prevRank = SEVERITY_RANK[prev?.last_notified_severity] || 0;
        const curRank = SEVERITY_RANK[item.severity] || 1;
        const shouldNotify = notify && (!prev || curRank > prevRank || prev.status === 'snoozed');

        if (shouldNotify) {
          newNotifications++;
          try {
            const prefix = item.severity === 'expired' ? '🔴' : item.severity === 'critical_7d' ? '🚨' : '⚠️';
            productivityService.createReminder({
              title: `${prefix} HR Doc Alert: ${buildHumanMessage(item)}`,
              notes: `Role: ${item.employee_type} | Action: Review & upload renewed copy in Staff & HR -> Employee Docs.`,
              priority: curRank >= 4 ? 'CRITICAL' : curRank >= 3 ? 'HIGH' : 'MEDIUM',
              trigger_time: nowIso,
              related_entity_type: 'hr_document_alert',
              related_entity_id: item.alert_key,
            }, { id: 'system', name: 'HR Compliance Watchdog', role: 'system' });
          } catch (_) {}
        }

        await db.upsert('hr_document_alerts', {
          alert_key: item.alert_key,
          pb_employee_id: item.pb_employee_id,
          employee_name: item.employee_name,
          employee_type: item.employee_type,
          pb_doc_id: item.pb_doc_id,
          doc_type: item.doc_type,
          doc_number: item.doc_number,
          expiry_date: item.expiry_date,
          days_remaining: item.days_remaining,
          severity: item.severity,
          status: 'open',
          last_notified_severity: shouldNotify ? item.severity : (prev?.last_notified_severity || ''),
          last_notified_at: shouldNotify ? nowIso : (prev?.last_notified_at || null),
          updated_at: nowIso,
        }, { onConflict: 'alert_key' }).catch((err) => {
          logger.warn(`[HRCompliance] upsert warning: ${err.message}`);
        });
      }
    } catch (err) {
      if (!(err.code === '42P01' || String(err.message).includes('does not exist'))) {
        logger.warn(`[HRCompliance] DB sync warning: ${err.message}`);
      }
    }
  }

  return {
    scannedAt: new Date().toISOString(),
    dbReady,
    totalAlerts: computed.length,
    newNotifications,
    alerts: computed.sort((a, b) => (a.days_remaining ?? 999) - (b.days_remaining ?? 999)),
  };
}

export async function listDocumentAlerts({ status = 'open', severity = 'all' } = {}) {
  const todayIso = todayIstIso();
  const db = getWorkforceDb();
  if (db.isConfigured()) {
    try {
      const query = { select: '*', order: 'days_remaining.asc.nullslast', limit: '500' };
      if (status && status !== 'all') query.status = `eq.${status}`;
      if (severity && severity !== 'all') query.severity = `eq.${severity}`;
      let rows = await db.select('hr_document_alerts', query);
      if (Array.isArray(rows) && rows.length > 0) {
        // Reactivate expired snoozes dynamically in response view
        rows = rows.filter((r) => !(r.status === 'snoozed' && r.snooze_until && r.snooze_until <= todayIso && status === 'snoozed'));
        return { source: 'supabase', alerts: rows };
      }
    } catch (_) {}
  }

  // Fallback live scan from PocketBase if table empty or not migrated yet
  const live = await scanEmployeeDocumentCompliance({ notify: false });
  let alerts = live.alerts;
  if (severity && severity !== 'all') {
    alerts = alerts.filter((a) => a.severity === severity);
  }
  return { source: 'live_pb', alerts };
}

export async function updateAlertAction(alertIdOrKey, { action, snoozeDays = 7, notes = '' }, actor = {}) {
  const db = getWorkforceDb();
  if (!db.isConfigured()) {
    throw new Error('Supabase is not configured');
  }
  const nowIso = new Date().toISOString();
  const isUuid = /^[0-9a-f-]{36}$/i.test(String(alertIdOrKey));
  const match = isUuid ? { id: `eq.${alertIdOrKey}` } : { alert_key: `eq.${alertIdOrKey}` };

  const patch = { updated_at: nowIso };
  if (action === 'snooze') {
    const snoozeDate = new Date(Date.now() + IST_OFFSET_MS + Math.max(1, Number(snoozeDays)) * 86400000)
      .toISOString()
      .slice(0, 10);
    patch.status = 'snoozed';
    patch.snooze_until = snoozeDate;
    patch.notes = notes || `Snoozed for ${snoozeDays} days by ${actor.name || 'HR'}`;
  } else if (action === 'mark_renewed') {
    patch.status = 'renewed';
    patch.resolved_by = actor.name || 'HR';
    patch.resolved_at = nowIso;
    patch.notes = notes || 'Marked renewed by HR';
  } else if (action === 'dismiss') {
    patch.status = 'dismissed';
    patch.resolved_by = actor.name || 'HR';
    patch.resolved_at = nowIso;
    patch.notes = notes || 'Dismissed by HR';
  } else if (action === 'reopen') {
    patch.status = 'open';
    patch.snooze_until = null;
  } else {
    throw new Error('Unsupported alert action');
  }

  const updated = await db.update('hr_document_alerts', match, patch);
  return updated?.[0] || null;
}
