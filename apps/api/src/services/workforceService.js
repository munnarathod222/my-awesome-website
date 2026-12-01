/**
 * workforceService.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Domain orchestrator for Jai Bhavani Cargo Workforce & Attendance:
 *  - Shifts, Policies & Holidays
 *  - Daily Attendance Recalculation (Asia/Kolkata)
 *  - Two-Tier Leave Management (Manager -> Admin) & Leave Balances
 *  - Missing Punch & Attendance Corrections with Mandatory Audit Trail
 *  - Monthly Payroll Attendance Reconciliation & PocketBase Payroll Bridge
 *  - 7 Enterprise Attendance Reports
 */

import pb from '../utils/pocketbaseClient.js';
import getWorkforceDb from './supabaseWorkforceClient.js';
import {
  addDaysToDateStr,
  aggregateMonthlyPayrollSummary,
  evaluateDailyAttendance,
  istDateTimeToDate,
  parseShiftWindow,
  toIstDateStr,
} from './attendanceEngine.js';
import { recordWorkforceAudit } from './workforceAudit.js';

function errWithStatus(message, status = 400, code = 'VALIDATION_ERROR') {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

export function enumerateDates(startDate, endDate) {
  const dates = [];
  let cur = startDate;
  let guard = 0;
  while (cur <= endDate && guard < 90) {
    dates.push(cur);
    cur = addDaysToDateStr(cur, 1);
    guard++;
  }
  return dates;
}

export async function recalculateEmployeeDay(employeeId, attendanceDate) {
  const db = getWorkforceDb();
  const [empRows, existingRows, holidayRows] = await Promise.all([
    db.select('employees', { id: `eq.${employeeId}`, select: '*', limit: '1' }),
    db.select('daily_attendance', { employee_id: `eq.${employeeId}`, attendance_date: `eq.${attendanceDate}`, select: '*', limit: '1' }),
    db.select('company_holidays', { holiday_date: `eq.${attendanceDate}`, select: '*', limit: '1' }),
  ]);

  const employee = empRows?.[0];
  if (!employee) throw errWithStatus('Employee not found', 404, 'NOT_FOUND');

  const existingRow = existingRows?.[0] || null;
  if (existingRow?.locked_for_payroll) {
    return { ...existingRow, skippedLocked: true };
  }

  let shift = null;
  if (employee.default_shift_id) {
    const sRows = await db.select('employee_shifts', { id: `eq.${employee.default_shift_id}`, select: '*', limit: '1' });
    shift = sRows?.[0] || null;
  }
  if (!shift) {
    const activeShifts = await db.select('employee_shifts', { is_active: 'eq.true', select: '*', order: 'created_at.asc', limit: '1' }).catch(() => []);
    shift = activeShifts?.[0] || null;
  }

  // Query raw events spanning the shift window (or IST calendar day +/- buffer for overnight shifts)
  const win = parseShiftWindow(attendanceDate, shift);
  const queryStart = win ? win.windowStartAt.toISOString() : istDateTimeToDate(attendanceDate, '00:00:00').toISOString();
  const queryEnd = win ? win.windowEndAt.toISOString() : istDateTimeToDate(addDaysToDateStr(attendanceDate, 1), '04:00:00').toISOString();

  const [rawEvents, leaveRows, adjRows] = await Promise.all([
    db.select('attendance_events', {
      employee_id: `eq.${employeeId}`,
      and: `(punch_time.gte.${queryStart},punch_time.lte.${queryEnd})`,
      order: 'punch_time.asc',
      select: '*',
    }),
    db.select('employee_leaves', {
      employee_id: `eq.${employeeId}`,
      status: 'eq.APPROVED',
      start_date: `lte.${attendanceDate}`,
      end_date: `gte.${attendanceDate}`,
      select: '*',
      limit: '1',
    }),
    db.select('attendance_adjustments', {
      employee_id: `eq.${employeeId}`,
      attendance_date: `eq.${attendanceDate}`,
      status: 'eq.APPROVED',
      order: 'reviewed_at.asc',
      select: '*',
    }),
  ]);

  // If shift is standard daytime (not overnight), constrain punches to IST punch_date_ist = attendanceDate unless window spans overnight
  const relevantEvents = shift?.is_overnight
    ? rawEvents
    : (rawEvents || []).filter(ev => (ev.punch_date_ist || toIstDateStr(ev.punch_time)) === attendanceDate);

  const holiday = holidayRows?.[0] || null;
  const holidayApplies = holiday && (!holiday.applicable_departments?.length || holiday.applicable_departments.includes(employee.department));

  const computed = evaluateDailyAttendance({
    employee,
    attendanceDate,
    shift,
    rawEvents: relevantEvents,
    holiday: holidayApplies ? holiday : null,
    approvedLeave: leaveRows?.[0] || null,
    approvedAdjustments: adjRows || [],
    existingRow,
  });

  const saved = await db.upsert('daily_attendance', computed, 'employee_id,attendance_date');
  return Array.isArray(saved) ? saved[0] : computed;
}

export async function recalculateAttendanceRange({ startDate, endDate, employeeId = null }) {
  const db = getWorkforceDb();
  const dates = enumerateDates(startDate, endDate || startDate);
  if (dates.length === 0) throw errWithStatus('Invalid date range');

  const employees = employeeId
    ? await db.select('employees', { id: `eq.${employeeId}`, select: '*' })
    : await db.select('employees', { employment_status: 'in.(active,on_leave)', select: '*' });

  let processed = 0;
  let skippedLocked = 0;
  for (const emp of employees || []) {
    for (const dt of dates) {
      const res = await recalculateEmployeeDay(emp.id, dt);
      if (res?.skippedLocked) skippedLocked++;
      else processed++;
    }
  }
  return { processed, skippedLocked, employeesCount: (employees || []).length, datesCount: dates.length };
}

export async function ensureEmployeeLeaveBalance(employeeId, leaveCode, year) {
  const db = getWorkforceDb();
  const existing = await db.select('employee_leave_balances', {
    employee_id: `eq.${employeeId}`,
    leave_code: `eq.${leaveCode}`,
    leave_year: `eq.${year}`,
    select: '*',
    limit: '1',
  });
  if (existing?.length) return existing[0];

  const polRows = await db.select('leave_policies', { leave_code: `eq.${leaveCode}`, select: '*', limit: '1' });
  const policy = polRows?.[0];
  if (!policy) throw errWithStatus(`Leave category "${leaveCode}" does not exist`, 404);

  const created = await db.upsert(
    'employee_leave_balances',
    {
      employee_id: employeeId,
      leave_code: leaveCode,
      leave_year: Number(year),
      allocated_days: Number(policy.annual_quota || 0),
      used_days: 0,
      pending_days: 0,
    },
    'employee_id,leave_code,leave_year'
  );
  return Array.isArray(created) ? created[0] : created;
}

export async function applyForLeave({ employeeId, leaveCode, startDate, endDate, isHalfDay = false, reason, actor, ipAddress }) {
  const db = getWorkforceDb();
  if (!reason || !String(reason).trim()) throw errWithStatus('Leave reason is required');
  if (!startDate || !endDate || endDate < startDate) throw errWithStatus('Valid start and end dates are required');

  const polRows = await db.select('leave_policies', { leave_code: `eq.${leaveCode}`, is_active: 'eq.true', select: '*', limit: '1' });
  const policy = polRows?.[0];
  if (!policy) throw errWithStatus('Selected leave category is invalid or inactive');

  if (isHalfDay && startDate !== endDate) throw errWithStatus('Half-day leave must have matching start and end date');
  if (isHalfDay && !policy.allow_half_day) throw errWithStatus(`Half-day is not permitted for ${policy.name}`);

  const totalDays = isHalfDay
    ? 0.5
    : enumerateDates(startDate, endDate).length;

  const year = Number(startDate.slice(0, 4));
  const bal = await ensureEmployeeLeaveBalance(employeeId, leaveCode, year);
  const available = Number(bal.allocated_days) - Number(bal.used_days) - Number(bal.pending_days);
  if (policy.is_paid && available < totalDays) {
    throw errWithStatus(`Insufficient ${policy.name} balance (${available} days remaining, requested ${totalDays})`, 400, 'INSUFFICIENT_BALANCE');
  }

  // Overlap guard against pending/approved leaves
  const overlaps = await db.select('employee_leaves', {
    employee_id: `eq.${employeeId}`,
    status: 'in.(PENDING_MANAGER,PENDING_ADMIN,APPROVED)',
    start_date: `lte.${endDate}`,
    end_date: `gte.${startDate}`,
    select: 'id,start_date,end_date,status',
  });
  if (overlaps?.length) {
    throw errWithStatus('Leave dates overlap with an existing pending or approved leave request', 409, 'LEAVE_OVERLAP');
  }

  const initialStatus = policy.requires_manager_approval
    ? 'PENDING_MANAGER'
    : policy.requires_admin_approval
      ? 'PENDING_ADMIN'
      : 'APPROVED';

  const inserted = await db.insert('employee_leaves', {
    employee_id: employeeId,
    leave_code: policy.leave_code,
    leave_type_name: policy.name,
    start_date: startDate,
    end_date: endDate,
    total_days: totalDays,
    is_half_day: Boolean(isHalfDay),
    is_paid: Boolean(policy.is_paid),
    reason: String(reason).trim(),
    status: initialStatus,
    applied_by: String(actor.userId || actor.id || employeeId),
  });
  const leaveRow = Array.isArray(inserted) ? inserted[0] : inserted;

  // Track pending or immediately used balance
  if (initialStatus === 'APPROVED') {
    await db.update('employee_leave_balances', { id: `eq.${bal.id}` }, { used_days: Number(bal.used_days) + totalDays });
    await recalculateAttendanceRange({ startDate, endDate, employeeId });
  } else {
    await db.update('employee_leave_balances', { id: `eq.${bal.id}` }, { pending_days: Number(bal.pending_days) + totalDays });
  }

  await recordWorkforceAudit({
    actor,
    action: 'LEAVE_APPLY',
    entityType: 'employee_leaves',
    entityId: leaveRow.id,
    employeeId,
    afterState: leaveRow,
    reason,
    ipAddress,
  });

  return leaveRow;
}

export async function reviewLeaveRequest({ leaveId, decision, stage, remarks = '', actor, ipAddress }) {
  const db = getWorkforceDb();
  const rows = await db.select('employee_leaves', { id: `eq.${leaveId}`, select: '*', limit: '1' });
  const leave = rows?.[0];
  if (!leave) throw errWithStatus('Leave application not found', 404, 'NOT_FOUND');

  if (['APPROVED', 'REJECTED', 'CANCELLED'].includes(leave.status)) {
    throw errWithStatus(`Leave request is already ${leave.status}`, 409);
  }

  const cleanDecision = String(decision || '').toUpperCase();
  if (!['APPROVE', 'REJECT'].includes(cleanDecision)) throw errWithStatus('Decision must be APPROVE or REJECT');

  const isAdmin = ['superuser', 'super_admin', 'owner', 'admin'].includes(actor.role);
  const isManager = isAdmin || ['manager', 'fleet_manager', 'supervisor'].includes(actor.role);
  if (!isManager) throw errWithStatus('Forbidden', 403, 'FORBIDDEN');

  const nowIso = new Date().toISOString();
  const year = Number(String(leave.start_date).slice(0, 4));
  const bal = await ensureEmployeeLeaveBalance(leave.employee_id, leave.leave_code, year);

  let patch = {};
  if (cleanDecision === 'REJECT') {
    patch = {
      status: 'REJECTED',
      ...(leave.status === 'PENDING_MANAGER'
        ? { manager_reviewed_by: actor.userId, manager_reviewed_name: actor.fullName, manager_reviewed_at: nowIso, manager_remarks: remarks }
        : { admin_reviewed_by: actor.userId, admin_reviewed_name: actor.fullName, admin_reviewed_at: nowIso, admin_remarks: remarks }),
    };
    await db.update('employee_leave_balances', { id: `eq.${bal.id}` }, {
      pending_days: Math.max(0, Number(bal.pending_days) - Number(leave.total_days)),
    });
  } else if (leave.status === 'PENDING_MANAGER') {
    if (stage === 'ADMIN_FINAL' && isAdmin) {
      // Admin direct final approval
      patch = {
        status: 'APPROVED',
        manager_reviewed_by: actor.userId,
        manager_reviewed_name: actor.fullName,
        manager_reviewed_at: nowIso,
        manager_remarks: remarks || 'Direct Admin Approval',
        admin_reviewed_by: actor.userId,
        admin_reviewed_name: actor.fullName,
        admin_reviewed_at: nowIso,
        admin_remarks: remarks,
      };
    } else {
      patch = {
        status: 'PENDING_ADMIN',
        manager_reviewed_by: actor.userId,
        manager_reviewed_name: actor.fullName,
        manager_reviewed_at: nowIso,
        manager_remarks: remarks,
      };
    }
  } else if (leave.status === 'PENDING_ADMIN') {
    if (!isAdmin) throw errWithStatus('Final leave approval requires Admin authorization', 403, 'FORBIDDEN');
    patch = {
      status: 'APPROVED',
      admin_reviewed_by: actor.userId,
      admin_reviewed_name: actor.fullName,
      admin_reviewed_at: nowIso,
      admin_remarks: remarks,
    };
  }

  const updatedRows = await db.update('employee_leaves', { id: `eq.${leaveId}` }, patch);
  const updated = Array.isArray(updatedRows) ? updatedRows[0] : { ...leave, ...patch };

  if (updated.status === 'APPROVED') {
    await db.update('employee_leave_balances', { id: `eq.${bal.id}` }, {
      pending_days: Math.max(0, Number(bal.pending_days) - Number(leave.total_days)),
      used_days: Number(bal.used_days) + Number(leave.total_days),
    });
    await recalculateAttendanceRange({
      startDate: leave.start_date,
      endDate: leave.end_date,
      employeeId: leave.employee_id,
    });
  }

  await recordWorkforceAudit({
    actor,
    action: `LEAVE_${updated.status}`,
    entityType: 'employee_leaves',
    entityId: leaveId,
    employeeId: leave.employee_id,
    beforeState: leave,
    afterState: updated,
    reason: remarks || cleanDecision,
    ipAddress,
  });

  return updated;
}

export async function reviewAttendanceCorrection({ adjustmentId, decision, reviewNotes = '', actor, ipAddress }) {
  const db = getWorkforceDb();
  const rows = await db.select('attendance_adjustments', { id: `eq.${adjustmentId}`, select: '*', limit: '1' });
  const adj = rows?.[0];
  if (!adj) throw errWithStatus('Correction request not found', 404, 'NOT_FOUND');
  if (adj.status !== 'PENDING') throw errWithStatus(`Correction request is already ${adj.status}`, 409);

  const cleanDecision = String(decision || '').toUpperCase();
  if (!['APPROVE', 'REJECT'].includes(cleanDecision)) throw errWithStatus('Decision must be APPROVE or REJECT');

  const beforeDaily = (await db.select('daily_attendance', {
    employee_id: `eq.${adj.employee_id}`,
    attendance_date: `eq.${adj.attendance_date}`,
    select: '*',
    limit: '1',
  }))?.[0] || null;

  if (beforeDaily?.locked_for_payroll && cleanDecision === 'APPROVE') {
    throw errWithStatus('This attendance date is locked for finalized payroll. Unlock payroll first.', 409, 'PAYROLL_LOCKED');
  }

  const newStatus = cleanDecision === 'APPROVE' ? 'APPROVED' : 'REJECTED';
  const updatedAdjRows = await db.update('attendance_adjustments', { id: `eq.${adjustmentId}` }, {
    status: newStatus,
    reviewed_by: actor.userId,
    reviewed_by_name: actor.fullName,
    reviewed_at: new Date().toISOString(),
    review_notes: String(reviewNotes || ''),
  });
  const updatedAdj = Array.isArray(updatedAdjRows) ? updatedAdjRows[0] : { ...adj, status: newStatus };

  let afterDaily = beforeDaily;
  if (newStatus === 'APPROVED') {
    afterDaily = await recalculateEmployeeDay(adj.employee_id, adj.attendance_date);
  }

  await recordWorkforceAudit({
    actor,
    action: `CORRECTION_${newStatus}`,
    entityType: 'attendance_adjustments',
    entityId: adjustmentId,
    employeeId: adj.employee_id,
    beforeState: { adjustment: adj, daily_attendance: beforeDaily },
    afterState: { adjustment: updatedAdj, daily_attendance: afterDaily },
    reason: reviewNotes || adj.reason,
    ipAddress,
  });

  return { adjustment: updatedAdj, daily_attendance: afterDaily };
}

export async function directAdminOverrideAttendance({ employeeId, attendanceDate, requestedInAt, requestedOutAt, requestedStatus, reason, actor, ipAddress }) {
  if (!reason || !String(reason).trim()) throw errWithStatus('Audit reason is mandatory for manual attendance edits');
  const db = getWorkforceDb();

  const beforeDaily = (await db.select('daily_attendance', {
    employee_id: `eq.${employeeId}`,
    attendance_date: `eq.${attendanceDate}`,
    select: '*',
    limit: '1',
  }))?.[0] || null;

  if (beforeDaily?.locked_for_payroll) {
    throw errWithStatus('Attendance date is locked by finalized payroll', 409, 'PAYROLL_LOCKED');
  }

  const adjRows = await db.insert('attendance_adjustments', {
    daily_attendance_id: beforeDaily?.id || null,
    employee_id: employeeId,
    attendance_date: attendanceDate,
    adjustment_type: requestedStatus ? 'STATUS_OVERRIDE' : 'TIME_CORRECTION',
    requested_in_at: requestedInAt || null,
    requested_out_at: requestedOutAt || null,
    requested_status: requestedStatus || null,
    reason: String(reason).trim(),
    status: 'APPROVED',
    requested_by: actor.userId,
    requested_by_name: actor.fullName,
    reviewed_by: actor.userId,
    reviewed_by_name: actor.fullName,
    reviewed_at: new Date().toISOString(),
    review_notes: 'Direct Admin Correction',
  });
  const adj = Array.isArray(adjRows) ? adjRows[0] : adjRows;
  const afterDaily = await recalculateEmployeeDay(employeeId, attendanceDate);

  await recordWorkforceAudit({
    actor,
    action: 'ADMIN_ATTENDANCE_OVERRIDE',
    entityType: 'daily_attendance',
    entityId: afterDaily?.id || `${employeeId}:${attendanceDate}`,
    employeeId,
    beforeState: beforeDaily,
    afterState: afterDaily,
    reason,
    ipAddress,
  });

  return { adjustment: adj, daily_attendance: afterDaily };
}

export async function generatePayrollAttendance({ month, year, finalize = false, syncToPocketBase = false, actor, ipAddress }) {
  const m = Number(month);
  const y = Number(year);
  if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(y) || y < 2020) {
    throw errWithStatus('Valid month (1-12) and year are required');
  }
  const cycleStart = `${y}-${String(m).padStart(2, '0')}-01`;
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cycleEnd = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

  const db = getWorkforceDb();
  const [employees, dailyRows, leaves] = await Promise.all([
    db.select('employees', { employment_status: 'in.(active,on_leave)', order: 'full_name.asc', select: '*' }),
    db.select('daily_attendance', {
      and: `(attendance_date.gte.${cycleStart},attendance_date.lte.${cycleEnd})`,
      select: '*',
    }),
    db.select('employee_leaves', {
      status: 'eq.APPROVED',
      start_date: `lte.${cycleEnd}`,
      end_date: `gte.${cycleStart}`,
      select: '*',
    }),
  ]);

  const dailyByEmp = new Map();
  (dailyRows || []).forEach(r => {
    if (!dailyByEmp.has(r.employee_id)) dailyByEmp.set(r.employee_id, []);
    dailyByEmp.get(r.employee_id).push(r);
  });

  const leaveByEmp = new Map();
  (leaves || []).forEach(l => {
    if (!leaveByEmp.has(l.employee_id)) leaveByEmp.set(l.employee_id, []);
    leaveByEmp.get(l.employee_id).push(l);
  });

  const summaries = [];
  let totalUnresolvedMissingPunches = 0;

  for (const emp of employees || []) {
    const sumRow = aggregateMonthlyPayrollSummary({
      employee: emp,
      dailyRows: dailyByEmp.get(emp.id) || [],
      approvedLeaves: leaveByEmp.get(emp.id) || [],
      month: m,
      year: y,
      cycleStart,
      cycleEnd,
      generatedBy: actor?.userId || 'system',
    });
    totalUnresolvedMissingPunches += sumRow.missing_punch_days;
    summaries.push({ employee: emp, summary: sumRow });
  }

  if (finalize && totalUnresolvedMissingPunches > 0) {
    throw errWithStatus(
      `Cannot finalize payroll while ${totalUnresolvedMissingPunches} unresolved missing-punch day(s) exist. Review Attendance Corrections first.`,
      409,
      'UNRESOLVED_MISSING_PUNCHES'
    );
  }

  const savedRows = [];
  for (const { employee, summary } of summaries) {
    summary.is_finalized = Boolean(finalize);

    if (syncToPocketBase && employee.pb_employee_id) {
      try {
        const baseSalary = Number(employee.base_monthly_salary || 0);
        const dailyRate = summary.total_calendar_days > 0 ? baseSalary / summary.total_calendar_days : 0;
        const deductionDays = Number(summary.absent_days) + Number(summary.unpaid_leave_days);
        const attDeduction = Number((deductionDays * dailyRate).toFixed(2));
        const gross = Number(Math.max(0, baseSalary - attDeduction).toFixed(2));

        let existingPb = null;
        try {
          existingPb = await pb.collection('payroll').getFirstListItem(
            `employee_id = "${employee.pb_employee_id}" && payroll_month = ${m} && payroll_year = ${y}`,
            { $autoCancel: false }
          );
        } catch (_) {}

        const pbPayload = {
          employee_id: employee.pb_employee_id,
          employee_id_relation: employee.pb_employee_id,
          employee_name: employee.full_name,
          designation: employee.designation,
          payroll_month: m,
          payroll_year: y,
          base_salary: baseSalary,
          daily_rate: Number(dailyRate.toFixed(2)),
          attendance_days: summary.payable_days,
          present_days: summary.present_days,
          absent_days: summary.absent_days,
          leave_days: summary.paid_leave_days + summary.unpaid_leave_days,
          attendance_deduction: attDeduction,
          gross_salary: gross,
          net_salary: gross,
          total_salary: gross,
          status: finalize ? 'Processed' : 'Pending',
          remarks: `Biometric Workforce Sync (${m}/${y}) • Work: ${summary.total_work_hours}h, OT: ${summary.overtime_hours}h`,
        };

        const pbRes = existingPb
          ? await pb.collection('payroll').update(existingPb.id, pbPayload, { $autoCancel: false })
          : await pb.collection('payroll').create(pbPayload, { $autoCancel: false });
        summary.synced_to_pb_payroll = true;
        summary.pb_payroll_id = pbRes?.id || '';
      } catch (_) {}
    }

    const up = await db.upsert('payroll_attendance', summary, 'employee_id,payroll_year,payroll_month');
    const saved = Array.isArray(up) ? up[0] : summary;
    savedRows.push({ ...saved, employee_name: employee.full_name, employee_code: employee.employee_code, department: employee.department });
  }

  if (finalize) {
    await db.update(
      'daily_attendance',
      { and: `(attendance_date.gte.${cycleStart},attendance_date.lte.${cycleEnd})` },
      { locked_for_payroll: true }
    );
    await recordWorkforceAudit({
      actor,
      action: 'PAYROLL_ATTENDANCE_FINALIZED',
      entityType: 'payroll_attendance',
      entityId: `${y}-${String(m).padStart(2, '0')}`,
      afterState: { month: m, year: y, count: savedRows.length, syncedToPocketBase: syncToPocketBase },
      reason: `Finalized attendance summary for ${m}/${y}`,
      ipAddress,
    });
  }

  return {
    month: m,
    year: y,
    cycleStart,
    cycleEnd,
    unresolvedMissingPunches: totalUnresolvedMissingPunches,
    finalized: Boolean(finalize),
    records: savedRows,
  };
}

export async function generateAttendanceReport({ type = 'DAILY', date, month, year, department = 'ALL' }) {
  const db = getWorkforceDb();
  const targetDate = date || toIstDateStr(new Date());
  const y = Number(year || targetDate.slice(0, 4));
  const m = Number(month || targetDate.slice(5, 7));
  const cycleStart = `${y}-${String(m).padStart(2, '0')}-01`;
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cycleEnd = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

  const empQuery = department && department !== 'ALL'
    ? { department: `eq.${department}`, order: 'full_name.asc', select: '*' }
    : { order: 'full_name.asc', select: '*' };
  const employees = await db.select('employees', empQuery);
  const empMap = new Map((employees || []).map(e => [e.id, e]));

  const cleanType = String(type || 'DAILY').toUpperCase();
  if (cleanType === 'DAILY' || cleanType === 'LATE_ARRIVAL' || cleanType === 'ABSENTEE') {
    const dailyRows = await db.select('daily_attendance', { attendance_date: `eq.${targetDate}`, select: '*' });
    const filtered = (dailyRows || [])
      .filter(r => empMap.has(r.employee_id))
      .filter(r => {
        if (cleanType === 'LATE_ARRIVAL') return r.is_late === true;
        if (cleanType === 'ABSENTEE') return r.status === 'ABSENT' || r.status === 'MISSING_PUNCH';
        return true;
      })
      .map(r => {
        const emp = empMap.get(r.employee_id);
        return {
          employee_code: emp.employee_code,
          employee_name: emp.full_name,
          department: emp.department,
          designation: emp.designation,
          attendance_date: r.attendance_date,
          status: r.status,
          first_in_at: r.first_in_at,
          last_out_at: r.last_out_at,
          work_hours: Number(((r.total_work_minutes || 0) / 60).toFixed(2)),
          late_minutes: r.late_minutes || 0,
          early_exit_minutes: r.early_exit_minutes || 0,
          overtime_hours: Number(((r.overtime_minutes || 0) / 60).toFixed(2)),
          remarks: r.remarks || '',
        };
      });
    return { reportType: cleanType, date: targetDate, department, rows: filtered };
  }

  // Monthly, Working Hours, Department-Wise, or Payroll Statement
  const dailyRows = await db.select('daily_attendance', {
    and: `(attendance_date.gte.${cycleStart},attendance_date.lte.${cycleEnd})`,
    select: '*',
  });
  const byEmp = new Map();
  for (const r of dailyRows || []) {
    if (!empMap.has(r.employee_id)) continue;
    if (!byEmp.has(r.employee_id)) byEmp.set(r.employee_id, []);
    byEmp.get(r.employee_id).push(r);
  }

  if (cleanType === 'DEPARTMENT_SUMMARY') {
    const deptAgg = new Map();
    for (const emp of employees || []) {
      const rows = byEmp.get(emp.id) || [];
      if (!deptAgg.has(emp.department)) {
        deptAgg.set(emp.department, { department: emp.department, headcount: 0, present_days: 0, absent_days: 0, leave_days: 0, late_count: 0, missing_punch_days: 0, total_work_hours: 0 });
      }
      const d = deptAgg.get(emp.department);
      d.headcount += 1;
      for (const r of rows) {
        if (r.status === 'PRESENT' || r.status === 'ON_TRIP') d.present_days += 1;
        else if (r.status === 'HALF_DAY') d.present_days += 0.5;
        else if (r.status === 'ABSENT') d.absent_days += 1;
        else if (r.status === 'LEAVE') d.leave_days += 1;
        else if (r.status === 'MISSING_PUNCH') d.missing_punch_days += 1;
        if (r.is_late) d.late_count += 1;
        d.total_work_hours = Number((d.total_work_hours + (r.total_work_minutes || 0) / 60).toFixed(2));
      }
    }
    return { reportType: cleanType, month: m, year: y, department, rows: Array.from(deptAgg.values()) };
  }

  const rows = (employees || []).map(emp => {
    const sum = aggregateMonthlyPayrollSummary({
      employee: emp,
      dailyRows: byEmp.get(emp.id) || [],
      month: m,
      year: y,
      cycleStart,
      cycleEnd,
    });
    return {
      employee_code: emp.employee_code,
      employee_name: emp.full_name,
      department: emp.department,
      designation: emp.designation,
      ...sum,
    };
  });

  return { reportType: cleanType, month: m, year: y, department, cycleStart, cycleEnd, rows };
}
