/**
 * attendanceEngine.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure, configurable Attendance & Workforce Calculation Engine (Asia/Kolkata).
 *
 * ZERO hardcoded office hours — all shift timings, grace periods, thresholds,
 * weekly offs, holidays, break deductions, and debounce intervals are driven by
 * configurable `employee_shifts`, `company_holidays`, and `employee_leaves`.
 *
 * SAFETY: Unverified `MISSING_PUNCH` days NEVER trigger automatic salary deductions.
 */

const IST_OFFSET_MS = 330 * 60 * 1000;

export function toIstDateStr(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

/**
 * Parses a date string (`YYYY-MM-DD`) + local IST time (`HH:mm` or `HH:mm:ss`)
 * into an exact UTC Date instant.
 */
export function istDateTimeToDate(dateStr, timeStr = '00:00:00') {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  const [hh = 0, mm = 0, ss = 0] = String(timeStr || '00:00:00').split(':').map(Number);
  const utcMs = Date.UTC(y, m - 1, d, hh, mm, ss, 0) - IST_OFFSET_MS;
  return new Date(utcMs);
}

export function addDaysToDateStr(dateStr, deltaDays) {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
  return dt.toISOString().slice(0, 10);
}

export function getIstWeekday(dateStr) {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay(); // 0=Sun..6=Sat
}

export function parseShiftWindow(attendanceDate, shift) {
  if (!shift || !shift.start_time || !shift.end_time) return null;
  const startDate = istDateTimeToDate(attendanceDate, shift.start_time);
  let endDateStr = attendanceDate;
  if (shift.is_overnight || String(shift.end_time) <= String(shift.start_time)) {
    endDateStr = addDaysToDateStr(attendanceDate, 1);
  }
  const endDate = istDateTimeToDate(endDateStr, shift.end_time);
  return {
    startAt: startDate,
    endAt: endDate,
    windowStartAt: new Date(startDate.getTime() - 4 * 3600 * 1000),
    windowEndAt: new Date(endDate.getTime() + 6 * 3600 * 1000),
  };
}

export function debouncePunches(events = [], debounceSeconds = 120) {
  const sorted = [...events]
    .filter(e => e && e.punch_time)
    .sort((a, b) => new Date(a.punch_time).getTime() - new Date(b.punch_time).getTime());

  if (sorted.length <= 1 || debounceSeconds <= 0) return sorted;

  const kept = [];
  for (const ev of sorted) {
    if (kept.length === 0) {
      kept.push(ev);
      continue;
    }
    const prev = kept[kept.length - 1];
    const diffSec = (new Date(ev.punch_time).getTime() - new Date(prev.punch_time).getTime()) / 1000;
    // Keep if beyond debounce threshold OR if explicit opposite punch direction (e.g. IN then OUT)
    const explicitOpposite =
      (prev.punch_type === 'IN' && ev.punch_type === 'OUT') ||
      (prev.punch_type === 'OUT' && ev.punch_type === 'IN');
    if (diffSec >= debounceSeconds || (explicitOpposite && diffSec >= 15)) {
      kept.push(ev);
    }
  }
  return kept;
}

/**
 * Computes a single day's normalized `daily_attendance` row for one employee.
 */
export function evaluateDailyAttendance({
  employee,
  attendanceDate,
  shift = null,
  rawEvents = [],
  holiday = null,
  approvedLeave = null,
  approvedAdjustments = [],
  existingRow = null,
}) {
  if (existingRow?.locked_for_payroll) {
    return { ...existingRow, skippedLocked: true };
  }

  const weekday = getIstWeekday(attendanceDate);
  const weeklyOffDays = Array.isArray(shift?.weekly_off_days) ? shift.weekly_off_days : [0];
  const isWeeklyOff = weeklyOffDays.includes(weekday);

  const debounceSec = Number(shift?.punch_debounce_seconds ?? 120);
  const cleanedEvents = debouncePunches(rawEvents, debounceSec);
  const sourceEventIds = cleanedEvents.map(e => e.id).filter(Boolean);

  let firstInAt = cleanedEvents.length >= 1 ? new Date(cleanedEvents[0].punch_time) : null;
  let lastOutAt = cleanedEvents.length >= 2 ? new Date(cleanedEvents[cleanedEvents.length - 1].punch_time) : null;
  let punchCount = cleanedEvents.length;
  let sourceMode = 'BIOMETRIC';
  let statusOverride = null;
  let remarksParts = [];

  // Apply chronological approved adjustments (latest approved overrides take priority)
  const sortedAdj = [...(approvedAdjustments || [])]
    .filter(a => a && a.status === 'APPROVED')
    .sort((a, b) => new Date(a.reviewed_at || a.created_at || 0) - new Date(b.reviewed_at || b.created_at || 0));

  for (const adj of sortedAdj) {
    sourceMode = 'MANUAL_CORRECTION';
    if (adj.requested_in_at) firstInAt = new Date(adj.requested_in_at);
    if (adj.requested_out_at) lastOutAt = new Date(adj.requested_out_at);
    if (adj.adjustment_type === 'ON_DUTY') {
      statusOverride = 'PRESENT';
    } else if (adj.adjustment_type === 'STATUS_OVERRIDE' && adj.requested_status) {
      statusOverride = adj.requested_status;
    }
    if (adj.requested_in_at || adj.requested_out_at) {
      punchCount = [firstInAt, lastOutAt].filter(Boolean).length;
    }
    if (adj.reason) remarksParts.push(`Correction: ${adj.reason}`);
  }

  if (firstInAt && lastOutAt && lastOutAt.getTime() < firstInAt.getTime()) {
    const tmp = firstInAt;
    firstInAt = lastOutAt;
    lastOutAt = tmp;
  }

  // Compute work minutes (only when both IN & OUT exist)
  let totalWorkMinutes = 0;
  if (firstInAt && lastOutAt) {
    const grossMinutes = Math.max(0, Math.round((lastOutAt.getTime() - firstInAt.getTime()) / 60000));
    const breakMinutes = Number(shift?.break_minutes || 0);
    totalWorkMinutes = grossMinutes > breakMinutes ? grossMinutes - breakMinutes : grossMinutes;
  }

  // Evaluate late arrival, early departure, overtime using configurable shift rules
  let lateMinutes = 0;
  let earlyExitMinutes = 0;
  let overtimeMinutes = 0;
  let isLate = false;
  let isEarlyDeparture = false;

  const shiftWindow = parseShiftWindow(attendanceDate, shift);
  if (shiftWindow && firstInAt) {
    const graceLate = Number(shift?.grace_late_minutes ?? 0);
    const diffLate = Math.round((firstInAt.getTime() - shiftWindow.startAt.getTime()) / 60000);
    if (diffLate > graceLate) {
      isLate = true;
      lateMinutes = diffLate;
    }
  }
  if (shiftWindow && lastOutAt) {
    const graceEarly = Number(shift?.grace_early_minutes ?? 0);
    const diffEarly = Math.round((shiftWindow.endAt.getTime() - lastOutAt.getTime()) / 60000);
    if (diffEarly > graceEarly) {
      isEarlyDeparture = true;
      earlyExitMinutes = diffEarly;
    }
  }
  if (totalWorkMinutes > 0 && shift?.overtime_threshold_minutes) {
    const otThreshold = Number(shift.overtime_threshold_minutes);
    if (totalWorkMinutes > otThreshold) {
      overtimeMinutes = totalWorkMinutes - otThreshold;
    }
  }

  const halfDayMin = Number(shift?.half_day_threshold_minutes ?? 240);
  const fullDayMin = Number(shift?.full_day_threshold_minutes ?? 480);

  let status = 'ABSENT';
  let hasMissingPunch = false;

  if (statusOverride) {
    status = statusOverride;
    if (status === 'PRESENT' && totalWorkMinutes === 0 && shiftWindow) {
      totalWorkMinutes = fullDayMin;
    }
  } else if (firstInAt && lastOutAt) {
    if (totalWorkMinutes >= fullDayMin) status = 'PRESENT';
    else if (totalWorkMinutes >= halfDayMin) status = 'HALF_DAY';
    else status = 'ABSENT';
    if (approvedLeave?.is_half_day && status === 'HALF_DAY') {
      remarksParts.push(`Half-day ${approvedLeave.leave_type_name || approvedLeave.leave_code}`);
    }
    if (holiday || isWeeklyOff) {
      overtimeMinutes = totalWorkMinutes; // Holiday / Weekly-off work counts toward overtime tracking
    }
  } else if (firstInAt && !lastOutAt) {
    status = 'MISSING_PUNCH';
    hasMissingPunch = true;
    remarksParts.push('Single biometric punch detected without checkout; pending correction.');
  } else if (approvedLeave && approvedLeave.status === 'APPROVED') {
    status = approvedLeave.is_half_day ? 'HALF_DAY' : 'LEAVE';
    sourceMode = 'LEAVE';
    remarksParts.push(`${approvedLeave.leave_type_name || approvedLeave.leave_code}`);
  } else if (holiday) {
    status = 'HOLIDAY';
    sourceMode = 'HOLIDAY';
    remarksParts.push(holiday.name || 'Company Holiday');
  } else if (isWeeklyOff) {
    status = 'WEEKLY_OFF';
    sourceMode = 'WEEKLY_OFF';
  } else {
    status = 'ABSENT';
  }

  return {
    employee_id: employee.id,
    attendance_date: attendanceDate,
    shift_id: shift?.id || employee?.default_shift_id || null,
    first_in_at: firstInAt ? firstInAt.toISOString() : null,
    last_out_at: lastOutAt ? lastOutAt.toISOString() : null,
    total_work_minutes: totalWorkMinutes,
    overtime_minutes: overtimeMinutes,
    late_minutes: lateMinutes,
    early_exit_minutes: earlyExitMinutes,
    status,
    is_late: isLate,
    is_early_departure: isEarlyDeparture,
    has_missing_punch: hasMissingPunch,
    punch_count: punchCount,
    source_event_ids: sourceEventIds,
    source_mode: sourceMode,
    remarks: remarksParts.join(' • '),
    locked_for_payroll: false,
    computed_at: new Date().toISOString(),
  };
}

/**
 * Aggregates monthly `daily_attendance` + approved leaves into `payroll_attendance`.
 * IMPORTANT: Unverified `MISSING_PUNCH` days are NEVER auto-deducted as `absent_days`.
 */
export function aggregateMonthlyPayrollSummary({
  employee,
  dailyRows = [],
  approvedLeaves = [],
  month,
  year,
  cycleStart,
  cycleEnd,
  generatedBy = 'system',
}) {
  const start = new Date(`${cycleStart}T00:00:00Z`);
  const end = new Date(`${cycleEnd}T00:00:00Z`);
  const totalCalendarDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1);

  let presentDays = 0;
  let halfDays = 0;
  let paidLeaveDays = 0;
  let unpaidLeaveDays = 0;
  let absentDays = 0;
  let weeklyOffDays = 0;
  let holidayDays = 0;
  let missingPunchDays = 0;
  let totalWorkMinutes = 0;
  let overtimeMinutes = 0;
  let lateCount = 0;
  let earlyExitCount = 0;

  const leaveByDate = new Map();
  for (const lv of approvedLeaves || []) {
    if (!lv || lv.status !== 'APPROVED') continue;
    let cur = lv.start_date;
    while (cur && cur <= lv.end_date) {
      leaveByDate.set(cur, lv);
      cur = addDaysToDateStr(cur, 1);
    }
  }

  for (const row of dailyRows || []) {
    totalWorkMinutes += Number(row.total_work_minutes || 0);
    overtimeMinutes += Number(row.overtime_minutes || 0);
    if (row.is_late) lateCount++;
    if (row.is_early_departure) earlyExitCount++;

    switch (row.status) {
      case 'PRESENT':
      case 'ON_TRIP':
        presentDays += 1;
        break;
      case 'HALF_DAY':
        halfDays += 1;
        {
          const lv = leaveByDate.get(row.attendance_date);
          if (lv?.is_half_day && lv.is_paid) paidLeaveDays += 0.5;
          else if (lv?.is_half_day && !lv.is_paid) unpaidLeaveDays += 0.5;
        }
        break;
      case 'LEAVE':
        {
          const lv = leaveByDate.get(row.attendance_date);
          if (lv && lv.is_paid === false) unpaidLeaveDays += 1;
          else paidLeaveDays += 1;
        }
        break;
      case 'WEEKLY_OFF':
        weeklyOffDays += 1;
        break;
      case 'HOLIDAY':
        holidayDays += 1;
        break;
      case 'MISSING_PUNCH':
        // Flagged for HR/Admin review — explicitly NOT counted into absentDays (no auto deduction)
        missingPunchDays += 1;
        break;
      case 'ABSENT':
      default:
        absentDays += 1;
        break;
    }
  }

  // Unverified missing_punch_days are held out of deduction until adjudicated; payableDays includes review-pending days safely without deduction.
  const payableDays = Number(
    (presentDays + halfDays * 0.5 + paidLeaveDays + weeklyOffDays + holidayDays + missingPunchDays).toFixed(2)
  );

  return {
    employee_id: employee.id,
    payroll_month: Number(month),
    payroll_year: Number(year),
    cycle_start: cycleStart,
    cycle_end: cycleEnd,
    total_calendar_days: totalCalendarDays,
    present_days: Number(presentDays.toFixed(2)),
    half_days: Number(halfDays.toFixed(2)),
    paid_leave_days: Number(paidLeaveDays.toFixed(2)),
    unpaid_leave_days: Number(unpaidLeaveDays.toFixed(2)),
    absent_days: Number(absentDays.toFixed(2)),
    weekly_off_days: weeklyOffDays,
    holiday_days: holidayDays,
    missing_punch_days: missingPunchDays,
    payable_days: payableDays,
    total_work_hours: Number((totalWorkMinutes / 60).toFixed(2)),
    overtime_hours: Number((overtimeMinutes / 60).toFixed(2)),
    late_count: lateCount,
    early_exit_count: earlyExitCount,
    is_finalized: false,
    generated_by: String(generatedBy),
    generated_at: new Date().toISOString(),
  };
}
