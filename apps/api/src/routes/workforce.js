/**
 * workforce.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Biometric Attendance & Workforce Management Express API Router.
 * Mounted at `/api/workforce` and `/hcgi/api/workforce`.
 */

import express from 'express';
import crypto from 'node:crypto';
import getWorkforceDb from '../services/supabaseWorkforceClient.js';
import {
  ADMIN_ROLES,
  MANAGER_ROLES,
  requireVerifiedWorkforceAuth,
  requireWorkforceRoles,
  resolveCallerEmployee,
} from '../middleware/workforceAuth.js';
import { syncPocketBaseEmployeesToSupabase } from '../services/workforceEmployeeSync.js';
import {
  applyForLeave,
  directAdminOverrideAttendance,
  ensureEmployeeLeaveBalance,
  generateAttendanceReport,
  generatePayrollAttendance,
  recalculateAttendanceRange,
  reviewAttendanceCorrection,
  reviewLeaveRequest,
} from '../services/workforceService.js';
import {
  findActiveDeviceBySerial,
  hashDeviceSecret,
  ingestCanonicalPunches,
  parseWebhookEvents,
  queueDeviceCommand,
  resolveUnmappedEvents,
  sanitizeDevice,
  simulateSandboxPunch,
  verifyDeviceSecret,
} from '../services/biometricIngestionService.js';
import { toIstDateStr } from '../services/attendanceEngine.js';
import { recordWorkforceAudit } from '../services/workforceAudit.js';

const router = express.Router();

function handleErr(res, err) {
  const status = err.status || 500;
  return res.status(status).json({
    success: false,
    code: err.code || 'WORKFORCE_ERROR',
    error: err.message || 'Workforce operation failed',
  });
}

function clientIp(req) {
  return req.headers['x-forwarded-for']?.split(',')?.[0]?.trim() || req.ip || '';
}

// ── 0. Public Device Secret Ingestion Endpoints (No user session; verified by device secret) ──
router.post('/biometric/webhook/:deviceCode', async (req, res) => {
  try {
    const db = getWorkforceDb();
    const devs = await db.select('attendance_devices', {
      device_code: `eq.${String(req.params.deviceCode || '').trim()}`,
      is_active: 'eq.true',
      select: '*',
      limit: '1',
    });
    const device = devs?.[0];
    if (!device) return res.status(404).json({ success: false, error: 'Registered device not found' });

    const presentedSecret = req.headers['x-device-secret'] || req.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!device.api_secret_hash || !verifyDeviceSecret(presentedSecret, device.api_secret_hash)) {
      return res.status(401).json({ success: false, error: 'Invalid device credentials' });
    }

    const events = parseWebhookEvents(req.body, device.serial_number);
    const result = await ingestCanonicalPunches({ device, events, syncSource: 'VENDOR_API' });
    return res.json({ success: true, ...result });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/biometric/connector-sync', async (req, res) => {
  try {
    const sn = String(req.body?.serial_number || req.headers['x-device-sn'] || '').trim();
    const device = await findActiveDeviceBySerial(sn);
    if (!device) return res.status(403).json({ success: false, error: 'Unregistered biometric device serial' });

    const presentedSecret = req.headers['x-device-secret'] || req.body?.device_secret;
    if (!device.api_secret_hash || !verifyDeviceSecret(presentedSecret, device.api_secret_hash)) {
      return res.status(401).json({ success: false, error: 'Invalid LAN connector secret' });
    }

    const events = parseWebhookEvents(req.body?.events || [], device.serial_number);
    const result = await ingestCanonicalPunches({ device, events, syncSource: 'LAN_CONNECTOR' });
    return res.json({ success: true, ...result });
  } catch (err) {
    return handleErr(res, err);
  }
});

// ── Authenticated Middleware for all Portal & Admin Endpoints ─────────────────
router.use(requireVerifiedWorkforceAuth);

router.get('/health', async (req, res) => {
  try {
    const db = getWorkforceDb();
    if (!db.isConfigured()) {
      return res.json({
        success: true,
        configured: false,
        schemaReady: false,
        message: 'Supabase service key not configured in environment.',
        role: req.workforceAuth.role,
      });
    }
    try {
      const devices = await db.select('attendance_devices', { select: 'id,status,is_active' });
      return res.json({
        success: true,
        configured: true,
        schemaReady: true,
        devicesCount: (devices || []).length,
        onlineDevices: (devices || []).filter(d => d.is_active && d.status === 'online').length,
        role: req.workforceAuth.role,
      });
    } catch (schemaErr) {
      return res.json({
        success: true,
        configured: true,
        schemaReady: false,
        code: schemaErr.code || 'SCHEMA_NOT_MIGRATED',
        message: schemaErr.message,
        role: req.workforceAuth.role,
      });
    }
  } catch (err) {
    return handleErr(res, err);
  }
});

// ══════════════════════════════════════════════════════════════════════════════
// SECTION A: EMPLOYEE SELF-SERVICE PORTAL (/me/*)
// Strictly scoped to verified caller's own employee record (`403` on any other)
// ══════════════════════════════════════════════════════════════════════════════
async function requireSelfEmployee(req) {
  const emp = await resolveCallerEmployee(req.workforceAuth);
  if (!emp) {
    const err = new Error('Your login is not linked to an employee profile yet. Ask HR/Admin to link your email or Employee ID.');
    err.status = 403;
    err.code = 'EMPLOYEE_PROFILE_NOT_LINKED';
    throw err;
  }
  return emp;
}

router.get('/me/profile', async (req, res) => {
  try {
    const emp = await requireSelfEmployee(req);
    const db = getWorkforceDb();
    const year = new Date().getFullYear();
    const [shifts, balances, policies] = await Promise.all([
      emp.default_shift_id ? db.select('employee_shifts', { id: `eq.${emp.default_shift_id}`, select: '*', limit: '1' }) : Promise.resolve([]),
      db.select('employee_leave_balances', { employee_id: `eq.${emp.id}`, leave_year: `eq.${year}`, select: '*' }),
      db.select('leave_policies', { is_active: 'eq.true', select: '*' }),
    ]);
    return res.json({
      success: true,
      employee: emp,
      shift: shifts?.[0] || null,
      leaveBalances: balances || [],
      leavePolicies: policies || [],
    });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.get('/me/attendance', async (req, res) => {
  try {
    const emp = await requireSelfEmployee(req);
    // Strict anti-IDOR check: reject explicit attempt to query another employeeId
    if (req.query.employeeId && req.query.employeeId !== emp.id) {
      return res.status(403).json({ success: false, code: 'FORBIDDEN', error: 'Employees can only view their own attendance records.' });
    }
    const todayIst = toIstDateStr(new Date());
    const y = Number(req.query.year || todayIst.slice(0, 4));
    const m = Number(req.query.month || todayIst.slice(5, 7));
    const startDate = `${y}-${String(m).padStart(2, '0')}-01`;
    const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const endDate = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

    const db = getWorkforceDb();
    const [daily, events, holidays] = await Promise.all([
      db.select('daily_attendance', {
        employee_id: `eq.${emp.id}`,
        and: `(attendance_date.gte.${startDate},attendance_date.lte.${endDate})`,
        order: 'attendance_date.desc',
        select: '*',
      }),
      db.select('attendance_events', {
        employee_id: `eq.${emp.id}`,
        and: `(punch_date_ist.gte.${startDate},punch_date_ist.lte.${endDate})`,
        order: 'punch_time.desc',
        select: 'id,device_serial,punch_time,punch_date_ist,punch_type,verify_mode,sync_source',
      }),
      db.select('company_holidays', {
        and: `(holiday_date.gte.${startDate},holiday_date.lte.${endDate})`,
        order: 'holiday_date.asc',
        select: '*',
      }),
    ]);

    return res.json({
      success: true,
      employee: emp,
      month: m,
      year: y,
      startDate,
      endDate,
      daily: daily || [],
      punches: events || [],
      holidays: holidays || [],
    });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.get('/me/leaves', async (req, res) => {
  try {
    const emp = await requireSelfEmployee(req);
    const db = getWorkforceDb();
    const year = Number(req.query.year || new Date().getFullYear());
    const [leaves, policies, balances] = await Promise.all([
      db.select('employee_leaves', { employee_id: `eq.${emp.id}`, order: 'created_at.desc', select: '*' }),
      db.select('leave_policies', { is_active: 'eq.true', select: '*' }),
      db.select('employee_leave_balances', { employee_id: `eq.${emp.id}`, leave_year: `eq.${year}`, select: '*' }),
    ]);
    return res.json({ success: true, leaves: leaves || [], policies: policies || [], balances: balances || [] });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/me/leaves', async (req, res) => {
  try {
    const emp = await requireSelfEmployee(req);
    const leave = await applyForLeave({
      employeeId: emp.id,
      leaveCode: req.body.leave_code,
      startDate: req.body.start_date,
      endDate: req.body.end_date,
      isHalfDay: Boolean(req.body.is_half_day),
      reason: req.body.reason,
      actor: req.workforceAuth,
      ipAddress: clientIp(req),
    });
    return res.status(201).json({ success: true, leave });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/me/leaves/:id/cancel', async (req, res) => {
  try {
    const emp = await requireSelfEmployee(req);
    const db = getWorkforceDb();
    const rows = await db.select('employee_leaves', { id: `eq.${req.params.id}`, select: '*', limit: '1' });
    const leave = rows?.[0];
    if (!leave) return res.status(404).json({ success: false, error: 'Leave request not found' });
    if (leave.employee_id !== emp.id) {
      return res.status(403).json({ success: false, code: 'FORBIDDEN', error: 'Cannot cancel another employee\'s leave request' });
    }
    if (!['PENDING_MANAGER', 'PENDING_ADMIN'].includes(leave.status)) {
      return res.status(409).json({ success: false, error: `Cannot cancel leave in status ${leave.status}` });
    }
    const year = Number(String(leave.start_date).slice(0, 4));
    const bal = await ensureEmployeeLeaveBalance(emp.id, leave.leave_code, year);
    await db.update('employee_leave_balances', { id: `eq.${bal.id}` }, {
      pending_days: Math.max(0, Number(bal.pending_days) - Number(leave.total_days)),
    });
    const updated = await db.update('employee_leaves', { id: `eq.${leave.id}` }, { status: 'CANCELLED' });
    await recordWorkforceAudit({
      actor: req.workforceAuth,
      action: 'LEAVE_CANCELLED',
      entityType: 'employee_leaves',
      entityId: leave.id,
      employeeId: emp.id,
      beforeState: leave,
      afterState: updated?.[0] || { status: 'CANCELLED' },
      reason: 'Self cancelled by employee',
      ipAddress: clientIp(req),
    });
    return res.json({ success: true, leave: updated?.[0] || { ...leave, status: 'CANCELLED' } });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.get('/me/corrections', async (req, res) => {
  try {
    const emp = await requireSelfEmployee(req);
    const db = getWorkforceDb();
    const corrections = await db.select('attendance_adjustments', {
      employee_id: `eq.${emp.id}`,
      order: 'created_at.desc',
      select: '*',
    });
    return res.json({ success: true, corrections: corrections || [] });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/me/corrections', async (req, res) => {
  try {
    const emp = await requireSelfEmployee(req);
    if (req.body.employee_id && req.body.employee_id !== emp.id) {
      return res.status(403).json({ success: false, code: 'FORBIDDEN', error: 'Cannot submit correction for another employee' });
    }
    const { attendance_date, adjustment_type, requested_in_at, requested_out_at, requested_status, reason } = req.body;
    if (!attendance_date || !adjustment_type || !String(reason || '').trim()) {
      return res.status(400).json({ success: false, error: 'attendance_date, adjustment_type, and reason are required' });
    }
    const db = getWorkforceDb();
    const dailyRows = await db.select('daily_attendance', {
      employee_id: `eq.${emp.id}`,
      attendance_date: `eq.${attendance_date}`,
      select: 'id,locked_for_payroll',
      limit: '1',
    });
    if (dailyRows?.[0]?.locked_for_payroll) {
      return res.status(409).json({ success: false, error: 'Attendance for this date is locked for payroll' });
    }
    const created = await db.insert('attendance_adjustments', {
      daily_attendance_id: dailyRows?.[0]?.id || null,
      employee_id: emp.id,
      attendance_date,
      adjustment_type,
      requested_in_at: requested_in_at || null,
      requested_out_at: requested_out_at || null,
      requested_status: requested_status || null,
      reason: String(reason).trim(),
      status: 'PENDING',
      requested_by: req.workforceAuth.userId,
      requested_by_name: emp.full_name,
    });
    const row = Array.isArray(created) ? created[0] : created;
    await recordWorkforceAudit({
      actor: req.workforceAuth,
      action: 'CORRECTION_REQUESTED',
      entityType: 'attendance_adjustments',
      entityId: row.id,
      employeeId: emp.id,
      afterState: row,
      reason,
      ipAddress: clientIp(req),
    });
    return res.status(201).json({ success: true, correction: row });
  } catch (err) {
    return handleErr(res, err);
  }
});

// ══════════════════════════════════════════════════════════════════════════════
// SECTION B: ADMIN & MANAGER ROUTES
// ══════════════════════════════════════════════════════════════════════════════
router.use(requireWorkforceRoles(MANAGER_ROLES));

// 1. Live Overview Dashboard Cards & Table
router.get('/overview', async (req, res) => {
  try {
    const db = getWorkforceDb();
    const targetDate = String(req.query.date || toIstDateStr(new Date()));
    const department = String(req.query.department || 'ALL');
    const [employees, dailyRows, devices, pendingLeaves, pendingAdjustments, shifts] = await Promise.all([
      db.select('employees', { order: 'full_name.asc', select: '*' }),
      db.select('daily_attendance', { attendance_date: `eq.${targetDate}`, select: '*' }),
      db.select('attendance_devices', { is_active: 'eq.true', select: 'id,device_name,serial_number,status,last_seen_at,location,integration_mode' }),
      db.select('employee_leaves', { status: 'in.(PENDING_MANAGER,PENDING_ADMIN)', select: 'id' }),
      db.select('attendance_adjustments', { status: 'eq.PENDING', select: 'id' }),
      db.select('employee_shifts', { select: 'id,name,shift_code,start_time,end_time' }),
    ]);

    const activeEmployees = (employees || []).filter(e =>
      e.employment_status === 'active' || e.employment_status === 'on_leave'
    ).filter(e => department === 'ALL' || e.department === department);

    const dailyMap = new Map((dailyRows || []).map(r => [r.employee_id, r]));
    const shiftMap = new Map((shifts || []).map(s => [s.id, s]));

    let presentToday = 0;
    let absentToday = 0;
    let lateToday = 0;
    let onLeaveToday = 0;
    let currentlyInOffice = 0;
    let missingPunchToday = 0;

    const rows = activeEmployees.map(emp => {
      const rec = dailyMap.get(emp.id) || null;
      const status = rec?.status || (emp.employment_status === 'on_leave' ? 'LEAVE' : 'ABSENT');
      if (status === 'PRESENT' || status === 'HALF_DAY' || status === 'ON_TRIP') presentToday++;
      else if (status === 'LEAVE') onLeaveToday++;
      else if (status === 'MISSING_PUNCH') {
        missingPunchToday++;
        if (rec?.first_in_at && !rec?.last_out_at) currentlyInOffice++;
      } else if (status === 'ABSENT') {
        absentToday++;
      }
      if (rec?.is_late) lateToday++;
      if (rec?.first_in_at && !rec?.last_out_at && status !== 'ABSENT') {
        if (status !== 'MISSING_PUNCH') currentlyInOffice++;
      }
      return {
        employee_id: emp.id,
        employee_code: emp.employee_code,
        full_name: emp.full_name,
        department: emp.department,
        designation: emp.designation,
        biometric_pin: emp.biometric_pin,
        shift_name: shiftMap.get(emp.default_shift_id)?.name || 'Unassigned',
        attendance_date: targetDate,
        status,
        first_in_at: rec?.first_in_at || null,
        last_out_at: rec?.last_out_at || null,
        total_work_minutes: rec?.total_work_minutes || 0,
        late_minutes: rec?.late_minutes || 0,
        overtime_minutes: rec?.overtime_minutes || 0,
        is_late: Boolean(rec?.is_late),
        has_missing_punch: Boolean(rec?.has_missing_punch),
        in_office_now: Boolean(rec?.first_in_at && !rec?.last_out_at),
      };
    });

    const devs = devices || [];
    return res.json({
      success: true,
      date: targetDate,
      department,
      cards: {
        totalActiveEmployees: activeEmployees.length,
        presentToday,
        absentToday,
        lateToday,
        onLeaveToday,
        currentlyInOffice,
        missingPunchToday,
        onlineDevices: devs.filter(d => d.status === 'online').length,
        offlineDevices: devs.filter(d => d.status !== 'online').length,
        totalDevices: devs.length,
        pendingLeaves: (pendingLeaves || []).length,
        pendingCorrections: (pendingAdjustments || []).length,
      },
      devices: devs,
      rows,
    });
  } catch (err) {
    return handleErr(res, err);
  }
});

// 2. Live Attendance Punch Stream
router.get('/live', async (req, res) => {
  try {
    const db = getWorkforceDb();
    const targetDate = String(req.query.date || toIstDateStr(new Date()));
    const [events, employees, devices] = await Promise.all([
      db.select('attendance_events', {
        punch_date_ist: `eq.${targetDate}`,
        order: 'punch_time.desc',
        limit: '200',
        select: '*',
      }),
      db.select('employees', { select: 'id,employee_code,full_name,department,designation,biometric_pin' }),
      db.select('attendance_devices', { select: 'id,device_name,serial_number,location,status,last_seen_at' }),
    ]);
    const empMap = new Map((employees || []).map(e => [e.id, e]));
    const devMap = new Map((devices || []).map(d => [d.serial_number, d]));

    const enriched = (events || []).map(ev => {
      const emp = ev.employee_id ? empMap.get(ev.employee_id) : null;
      const dev = devMap.get(ev.device_serial);
      return {
        ...ev,
        employee_name: emp?.full_name || null,
        employee_code: emp?.employee_code || null,
        department: emp?.department || null,
        device_name: dev?.device_name || ev.device_serial,
        device_location: dev?.location || '',
      };
    });

    return res.json({ success: true, date: targetDate, events: enriched, devices: devices || [] });
  } catch (err) {
    return handleErr(res, err);
  }
});

// 3. Employee Management & PocketBase Sync
router.get('/employees', async (req, res) => {
  try {
    const db = getWorkforceDb();
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(200, Math.max(1, Number(req.query.limit || 50)));
    const offset = (page - 1) * limit;
    const query = {
      select: '*',
      order: `${req.query.sortBy || 'full_name'}.${req.query.sortDir === 'desc' ? 'desc' : 'asc'}`,
      limit: String(limit),
      offset: String(offset),
    };
    if (req.query.department && req.query.department !== 'ALL') query.department = `eq.${req.query.department}`;
    if (req.query.status && req.query.status !== 'ALL') query.employment_status = `eq.${req.query.status}`;
    if (req.query.search) {
      const q = String(req.query.search).trim();
      query.or = `(full_name.ilike.*${q}*,employee_code.ilike.*${q}*,biometric_pin.ilike.*${q}*,phone.ilike.*${q}*)`;
    }
    const { rows, total } = await db.selectWithCount('employees', query);
    return res.json({ success: true, employees: rows, total: total ?? rows.length, page, limit });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/employees', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    const { employee_code, full_name, department, designation, employee_type, phone, email, joining_date, employment_status, default_shift_id, primary_device_id, biometric_pin, base_monthly_salary } = req.body;
    if (!employee_code || !full_name) {
      return res.status(400).json({ success: false, error: 'employee_code and full_name are required' });
    }
    const db = getWorkforceDb();
    const inserted = await db.insert('employees', {
      employee_code: String(employee_code).trim().toUpperCase(),
      full_name: String(full_name).trim(),
      department: department || 'Operations',
      designation: designation || 'Staff',
      employee_type: employee_type || 'staff',
      phone: phone || '',
      email: String(email || '').trim().toLowerCase(),
      joining_date: joining_date || null,
      employment_status: employment_status || 'active',
      default_shift_id: default_shift_id || null,
      primary_device_id: primary_device_id || null,
      biometric_pin: biometric_pin ? String(biometric_pin).trim() : null,
      is_biometric_enrolled: Boolean(biometric_pin),
      base_monthly_salary: Number(base_monthly_salary || 0),
    });
    const emp = Array.isArray(inserted) ? inserted[0] : inserted;
    if (emp.biometric_pin) {
      await resolveUnmappedEvents({ employeeId: emp.id, biometricPin: emp.biometric_pin, actor: req.workforceAuth, ipAddress: clientIp(req) }).catch(() => {});
    }
    await recordWorkforceAudit({
      actor: req.workforceAuth,
      action: 'EMPLOYEE_CREATE',
      entityType: 'employees',
      entityId: emp.id,
      employeeId: emp.id,
      afterState: emp,
      reason: 'Created workforce profile',
      ipAddress: clientIp(req),
    });
    return res.status(201).json({ success: true, employee: emp });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.patch('/employees/:id', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    const db = getWorkforceDb();
    const beforeRows = await db.select('employees', { id: `eq.${req.params.id}`, select: '*', limit: '1' });
    const before = beforeRows?.[0];
    if (!before) return res.status(404).json({ success: false, error: 'Employee not found' });

    const allowed = ['employee_code', 'full_name', 'department', 'designation', 'employee_type', 'phone', 'email', 'joining_date', 'employment_status', 'default_shift_id', 'primary_device_id', 'biometric_pin', 'is_biometric_enrolled', 'base_monthly_salary'];
    const patch = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) patch[k] = req.body[k] === '' && ['joining_date', 'default_shift_id', 'primary_device_id', 'biometric_pin'].includes(k) ? null : req.body[k];
    }
    if (patch.biometric_pin) patch.is_biometric_enrolled = true;

    const updated = await db.update('employees', { id: `eq.${req.params.id}` }, patch);
    const emp = Array.isArray(updated) ? updated[0] : { ...before, ...patch };
    if (emp.biometric_pin) {
      await resolveUnmappedEvents({ employeeId: emp.id, biometricPin: emp.biometric_pin, actor: req.workforceAuth, ipAddress: clientIp(req) }).catch(() => {});
    }
    await recordWorkforceAudit({
      actor: req.workforceAuth,
      action: 'EMPLOYEE_UPDATE',
      entityType: 'employees',
      entityId: emp.id,
      employeeId: emp.id,
      beforeState: before,
      afterState: emp,
      reason: req.body.reason || 'Updated employee profile',
      ipAddress: clientIp(req),
    });
    return res.json({ success: true, employee: emp });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/employees/sync-pocketbase', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    const result = await syncPocketBaseEmployeesToSupabase(req.workforceAuth);
    await recordWorkforceAudit({
      actor: req.workforceAuth,
      action: 'SYNC_POCKETBASE_EMPLOYEES',
      entityType: 'employees',
      entityId: 'bulk_sync',
      afterState: { synced: result.synced, skipped: result.skipped },
      reason: 'Synced PocketBase directory to Supabase',
      ipAddress: clientIp(req),
    });
    return res.json({ success: true, ...result });
  } catch (err) {
    return handleErr(res, err);
  }
});

// 4. Attendance Records, Calendar & Recalculation
router.get('/records', async (req, res) => {
  try {
    const db = getWorkforceDb();
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(2000, Math.max(1, Number(req.query.limit || 100)));
    const offset = (page - 1) * limit;
    const todayIst = toIstDateStr(new Date());
    const startDate = req.query.startDate || `${todayIst.slice(0, 7)}-01`;
    const endDate = req.query.endDate || todayIst;

    const empFilter = {};
    if (req.query.department && req.query.department !== 'ALL') empFilter.department = `eq.${req.query.department}`;
    if (req.query.search) {
      const q = String(req.query.search).trim();
      empFilter.or = `(full_name.ilike.*${q}*,employee_code.ilike.*${q}*)`;
    }
    const emps = await db.select('employees', { ...empFilter, select: 'id,employee_code,full_name,department,designation,default_shift_id' });
    const empMap = new Map((emps || []).map(e => [e.id, e]));

    const query = {
      and: `(attendance_date.gte.${startDate},attendance_date.lte.${endDate})`,
      order: `${req.query.sortBy || 'attendance_date'}.${req.query.sortDir === 'asc' ? 'asc' : 'desc'}`,
      limit: String(limit),
      offset: String(offset),
      select: '*',
    };
    if (req.query.employeeId && req.query.employeeId !== 'ALL') query.employee_id = `eq.${req.query.employeeId}`;
    else if (emps && emps.length > 0 && (req.query.department && req.query.department !== 'ALL' || req.query.search)) {
      query.employee_id = `in.(${emps.map(e => e.id).join(',')})`;
    } else if (emps && emps.length === 0 && (req.query.department && req.query.department !== 'ALL' || req.query.search)) {
      return res.json({ success: true, records: [], total: 0, page, limit });
    }
    if (req.query.status && req.query.status !== 'ALL') query.status = `eq.${req.query.status}`;

    const { rows, total } = await db.selectWithCount('daily_attendance', query);
    const enriched = (rows || []).map(r => {
      const emp = empMap.get(r.employee_id);
      return {
        ...r,
        employee_code: emp?.employee_code || '',
        employee_name: emp?.full_name || 'Employee',
        department: emp?.department || '',
        designation: emp?.designation || '',
      };
    });
    return res.json({ success: true, records: enriched, total: total ?? enriched.length, page, limit, startDate, endDate });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.get('/records/:employeeId/:date/punches', async (req, res) => {
  try {
    const db = getWorkforceDb();
    const punches = await db.select('attendance_events', {
      employee_id: `eq.${req.params.employeeId}`,
      punch_date_ist: `eq.${req.params.date}`,
      order: 'punch_time.asc',
      select: '*',
    });
    return res.json({ success: true, punches: punches || [] });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/recalculate', async (req, res) => {
  try {
    const startDate = req.body.start_date || toIstDateStr(new Date());
    const endDate = req.body.end_date || startDate;
    const result = await recalculateAttendanceRange({
      startDate,
      endDate,
      employeeId: req.body.employee_id || null,
    });
    return res.json({ success: true, ...result });
  } catch (err) {
    return handleErr(res, err);
  }
});

// 5. Shifts & Holidays
router.get('/shifts', async (req, res) => {
  try {
    const rows = await getWorkforceDb().select('employee_shifts', { order: 'name.asc', select: '*' });
    return res.json({ success: true, shifts: rows || [] });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/shifts', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    const b = req.body;
    if (!b.shift_code || !b.name || !b.start_time || !b.end_time) {
      return res.status(400).json({ success: false, error: 'shift_code, name, start_time, end_time are required' });
    }
    const created = await getWorkforceDb().insert('employee_shifts', {
      shift_code: String(b.shift_code).trim().toUpperCase(),
      name: String(b.name).trim(),
      description: b.description || '',
      start_time: b.start_time,
      end_time: b.end_time,
      is_overnight: Boolean(b.is_overnight),
      timezone: 'Asia/Kolkata',
      grace_late_minutes: Number(b.grace_late_minutes ?? 15),
      grace_early_minutes: Number(b.grace_early_minutes ?? 10),
      half_day_threshold_minutes: Number(b.half_day_threshold_minutes ?? 240),
      full_day_threshold_minutes: Number(b.full_day_threshold_minutes ?? 480),
      overtime_threshold_minutes: Number(b.overtime_threshold_minutes ?? 540),
      break_minutes: Number(b.break_minutes ?? 0),
      punch_debounce_seconds: Number(b.punch_debounce_seconds ?? 120),
      weekly_off_days: Array.isArray(b.weekly_off_days) ? b.weekly_off_days.map(Number) : [0],
      is_active: b.is_active !== false,
      created_by: req.workforceAuth.userId,
    });
    const shift = Array.isArray(created) ? created[0] : created;
    await recordWorkforceAudit({ actor: req.workforceAuth, action: 'SHIFT_CREATE', entityType: 'employee_shifts', entityId: shift.id, afterState: shift, ipAddress: clientIp(req) });
    return res.status(201).json({ success: true, shift });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.patch('/shifts/:id', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    const db = getWorkforceDb();
    const before = (await db.select('employee_shifts', { id: `eq.${req.params.id}`, select: '*', limit: '1' }))?.[0];
    if (!before) return res.status(404).json({ success: false, error: 'Shift not found' });
    const fields = ['name', 'description', 'start_time', 'end_time', 'is_overnight', 'grace_late_minutes', 'grace_early_minutes', 'half_day_threshold_minutes', 'full_day_threshold_minutes', 'overtime_threshold_minutes', 'break_minutes', 'punch_debounce_seconds', 'weekly_off_days', 'is_active'];
    const patch = {};
    for (const f of fields) if (req.body[f] !== undefined) patch[f] = req.body[f];
    const updated = await db.update('employee_shifts', { id: `eq.${req.params.id}` }, patch);
    const shift = Array.isArray(updated) ? updated[0] : { ...before, ...patch };
    await recordWorkforceAudit({ actor: req.workforceAuth, action: 'SHIFT_UPDATE', entityType: 'employee_shifts', entityId: shift.id, beforeState: before, afterState: shift, ipAddress: clientIp(req) });
    return res.json({ success: true, shift });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.get('/holidays', async (req, res) => {
  try {
    const rows = await getWorkforceDb().select('company_holidays', { order: 'holiday_date.asc', select: '*' });
    return res.json({ success: true, holidays: rows || [] });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/holidays', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    if (!req.body.holiday_date || !req.body.name) return res.status(400).json({ success: false, error: 'holiday_date and name are required' });
    const created = await getWorkforceDb().upsert('company_holidays', {
      holiday_date: req.body.holiday_date,
      name: String(req.body.name).trim(),
      holiday_type: req.body.holiday_type || 'PUBLIC',
      applicable_departments: Array.isArray(req.body.applicable_departments) ? req.body.applicable_departments : [],
      is_paid: req.body.is_paid !== false,
      notes: req.body.notes || '',
      created_by: req.workforceAuth.userId,
    }, 'holiday_date');
    const holiday = Array.isArray(created) ? created[0] : created;
    await recordWorkforceAudit({ actor: req.workforceAuth, action: 'HOLIDAY_UPSERT', entityType: 'company_holidays', entityId: holiday.id, afterState: holiday, ipAddress: clientIp(req) });
    return res.status(201).json({ success: true, holiday });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.delete('/holidays/:id', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    await getWorkforceDb().remove('company_holidays', { id: `eq.${req.params.id}` });
    await recordWorkforceAudit({ actor: req.workforceAuth, action: 'HOLIDAY_DELETE', entityType: 'company_holidays', entityId: req.params.id, ipAddress: clientIp(req) });
    return res.json({ success: true });
  } catch (err) {
    return handleErr(res, err);
  }
});

// 6. Leave Policies & Approvals
router.get('/leave-policies', async (req, res) => {
  try {
    const rows = await getWorkforceDb().select('leave_policies', { order: 'leave_code.asc', select: '*' });
    return res.json({ success: true, policies: rows || [] });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/leave-policies', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    const b = req.body;
    if (!b.leave_code || !b.name) return res.status(400).json({ success: false, error: 'leave_code and name are required' });
    const created = await getWorkforceDb().upsert('leave_policies', {
      leave_code: String(b.leave_code).trim().toUpperCase(),
      name: String(b.name).trim(),
      annual_quota: Number(b.annual_quota ?? 12),
      is_paid: b.is_paid !== false,
      allow_half_day: b.allow_half_day !== false,
      requires_manager_approval: b.requires_manager_approval !== false,
      requires_admin_approval: b.requires_admin_approval !== false,
      is_active: b.is_active !== false,
    }, 'leave_code');
    return res.status(201).json({ success: true, policy: Array.isArray(created) ? created[0] : created });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.get('/leaves', async (req, res) => {
  try {
    const db = getWorkforceDb();
    const query = { order: 'created_at.desc', select: '*', limit: '250' };
    if (req.query.status && req.query.status !== 'ALL') query.status = `eq.${req.query.status}`;
    if (req.query.employeeId && req.query.employeeId !== 'ALL') query.employee_id = `eq.${req.query.employeeId}`;
    const [leaves, employees, balances] = await Promise.all([
      db.select('employee_leaves', query),
      db.select('employees', { select: 'id,employee_code,full_name,department,designation' }),
      db.select('employee_leave_balances', { leave_year: `eq.${req.query.year || new Date().getFullYear()}`, select: '*' }),
    ]);
    const empMap = new Map((employees || []).map(e => [e.id, e]));
    const enriched = (leaves || []).map(l => {
      const emp = empMap.get(l.employee_id);
      return { ...l, employee_name: emp?.full_name || 'Employee', employee_code: emp?.employee_code || '', department: emp?.department || '' };
    });
    return res.json({ success: true, leaves: enriched, balances: balances || [] });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/leaves/:id/review', async (req, res) => {
  try {
    const updated = await reviewLeaveRequest({
      leaveId: req.params.id,
      decision: req.body.decision,
      stage: req.body.stage,
      remarks: req.body.remarks || '',
      actor: req.workforceAuth,
      ipAddress: clientIp(req),
    });
    return res.json({ success: true, leave: updated });
  } catch (err) {
    return handleErr(res, err);
  }
});

// 7. Biometric Device Management, Unmapped PINs & Isolated Test Simulator
router.get('/devices', async (req, res) => {
  try {
    const rows = await getWorkforceDb().select('attendance_devices', { order: 'created_at.desc', select: '*' });
    return res.json({ success: true, devices: (rows || []).map(sanitizeDevice) });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/devices', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    const b = req.body;
    if (!b.serial_number || !b.device_name) {
      return res.status(400).json({ success: false, error: 'serial_number and device_name are required' });
    }
    const rawSecret = b.api_secret ? String(b.api_secret).trim() : crypto.randomBytes(18).toString('hex');
    const created = await getWorkforceDb().insert('attendance_devices', {
      device_code: String(b.device_code || `DEV-${Date.now().toString(36).toUpperCase()}`).trim(),
      serial_number: String(b.serial_number).trim(),
      device_name: String(b.device_name).trim(),
      location: b.location || 'Main Office',
      vendor: b.vendor || 'ZKTeco',
      model: b.model || 'TBD (Future Ready)',
      firmware_version: b.firmware_version || '',
      integration_mode: b.integration_mode || 'ADMS_PUSH',
      ip_address: b.ip_address || '',
      port: Number(b.port || 4370),
      api_secret_hash: hashDeviceSecret(rawSecret),
      timezone: 'Asia/Kolkata',
      heartbeat_interval_sec: Number(b.heartbeat_interval_sec || 60),
      status: 'offline',
      is_active: true,
      created_by: req.workforceAuth.userId,
    });
    const dev = Array.isArray(created) ? created[0] : created;
    await recordWorkforceAudit({ actor: req.workforceAuth, action: 'DEVICE_REGISTER', entityType: 'attendance_devices', entityId: dev.id, afterState: sanitizeDevice(dev), ipAddress: clientIp(req) });
    return res.status(201).json({ success: true, device: sanitizeDevice(dev), provisioned_secret_once: rawSecret });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.patch('/devices/:id', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    const db = getWorkforceDb();
    const before = (await db.select('attendance_devices', { id: `eq.${req.params.id}`, select: '*', limit: '1' }))?.[0];
    if (!before) return res.status(404).json({ success: false, error: 'Device not found' });

    const allowed = ['device_name', 'location', 'vendor', 'model', 'firmware_version', 'integration_mode', 'ip_address', 'port', 'heartbeat_interval_sec', 'status', 'is_active'];
    const patch = {};
    for (const k of allowed) if (req.body[k] !== undefined) patch[k] = req.body[k];
    let rotatedSecret = null;
    if (req.body.rotate_secret) {
      rotatedSecret = crypto.randomBytes(18).toString('hex');
      patch.api_secret_hash = hashDeviceSecret(rotatedSecret);
    }
    const updated = await db.update('attendance_devices', { id: `eq.${req.params.id}` }, patch);
    const dev = Array.isArray(updated) ? updated[0] : { ...before, ...patch };
    await recordWorkforceAudit({ actor: req.workforceAuth, action: 'DEVICE_UPDATE', entityType: 'attendance_devices', entityId: dev.id, beforeState: sanitizeDevice(before), afterState: sanitizeDevice(dev), ipAddress: clientIp(req) });
    return res.json({ success: true, device: sanitizeDevice(dev), ...(rotatedSecret ? { provisioned_secret_once: rotatedSecret } : {}) });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/devices/:id/command', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    const dev = (await getWorkforceDb().select('attendance_devices', { id: `eq.${req.params.id}`, select: '*', limit: '1' }))?.[0];
    if (!dev) return res.status(404).json({ success: false, error: 'Device not found' });
    const cmd = String(req.body.command || 'INFO').trim().toUpperCase();
    if (!['INFO', 'CHECK', 'REBOOT', 'CLEAR DATA'].includes(cmd)) {
      return res.status(400).json({ success: false, error: 'Unsupported device command' });
    }
    const queued = queueDeviceCommand(dev.serial_number, cmd);
    await recordWorkforceAudit({ actor: req.workforceAuth, action: `DEVICE_CMD_${cmd}`, entityType: 'attendance_devices', entityId: dev.id, afterState: queued, ipAddress: clientIp(req) });
    return res.json({ success: true, queued });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.get('/biometric/lan-connector-script', requireWorkforceRoles(ADMIN_ROLES), (req, res) => {
  const sn = String(req.query.serial_number || 'ZK_SERIAL_NUMBER').replace(/[^a-zA-Z0-9_-]/g, '');
  const origin = `${req.protocol}://${req.get('host')}`;
  const script = `/**
 * Jai Bhavani Cargo - Offline-Resilient Local LAN Biometric Connector
 * Serial Number: ${sn}
 * Usage: DEVICE_SECRET=<secret> node jbc_lan_connector.mjs
 * Zero external dependencies on Node 22+ (uses node:sqlite offline queue).
 */
import net from 'node:net';
import { DatabaseSync } from 'node:sqlite';

const SERVER_URL = '${origin}/api/workforce/biometric/connector-sync';
const DEVICE_SN = process.env.DEVICE_SN || '${sn}';
const DEVICE_SECRET = process.env.DEVICE_SECRET || '';
const DEVICE_IP = process.env.DEVICE_IP || '192.168.1.201';
const DEVICE_PORT = Number(process.env.DEVICE_PORT || 4370);

if (!DEVICE_SECRET) {
  console.error('Set DEVICE_SECRET environment variable from Device Management before starting.');
  process.exit(1);
}

const db = new DatabaseSync('./jbc_offline_punches.db');
db.exec('CREATE TABLE IF NOT EXISTS queue (id INTEGER PRIMARY KEY AUTOINCREMENT, payload TEXT NOT NULL, created_at TEXT NOT NULL)');

export function queueOfflinePunch(ev) {
  db.prepare('INSERT INTO queue (payload, created_at) VALUES (?, ?)').run(JSON.stringify(ev), new Date().toISOString());
}

async function flushQueue() {
  const rows = db.prepare('SELECT id, payload FROM queue ORDER BY id ASC LIMIT 100').all();
  if (!rows.length) return;
  const events = rows.map(r => JSON.parse(r.payload));
  const res = await fetch(SERVER_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-device-sn': DEVICE_SN, 'x-device-secret': DEVICE_SECRET },
    body: JSON.stringify({ serial_number: DEVICE_SN, events }),
  });
  if (res.ok) {
    const ids = rows.map(r => r.id);
    db.exec('DELETE FROM queue WHERE id IN (' + ids.join(',') + ')');
    console.log('[JBC-LAN] Synced buffered events:', ids.length);
  }
}

setInterval(() => flushQueue().catch(e => console.warn('[JBC-LAN] Retry pending:', e.message)), 30000);
console.log('[JBC-LAN] Offline relay armed for', DEVICE_SN, 'at', DEVICE_IP + ':' + DEVICE_PORT);
`;
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="jbc_lan_connector_${sn}.mjs"`);
  res.send(script);
});

router.get('/unmapped-events', async (req, res) => {
  try {
    const rows = await getWorkforceDb().select('attendance_events', {
      mapping_status: 'eq.unmapped_pin',
      order: 'punch_time.desc',
      limit: '100',
      select: '*',
    });
    return res.json({ success: true, events: rows || [] });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/unmapped-events/resolve', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    const result = await resolveUnmappedEvents({
      employeeId: req.body.employee_id,
      biometricPin: req.body.biometric_pin,
      actor: req.workforceAuth,
      ipAddress: clientIp(req),
    });
    return res.json({ success: true, ...result });
  } catch (err) {
    return handleErr(res, err);
  }
});

// Isolated Test Sandbox Routes (Strict separation from production attendance)
router.get('/sandbox/events', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    const rows = await getWorkforceDb().select('sandbox_attendance_events', { order: 'created_at.desc', limit: '50', select: '*' });
    return res.json({ success: true, sandbox: true, warning: 'TEST ENVIRONMENT ONLY — NOT REAL ATTENDANCE', events: rows || [] });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/sandbox/simulate-punch', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    const ev = await simulateSandboxPunch({
      deviceSerial: req.body.device_serial,
      biometricPin: req.body.biometric_pin,
      employeeId: req.body.employee_id,
      punchTime: req.body.punch_time,
      punchType: req.body.punch_type,
      verifyMode: req.body.verify_mode,
      actor: req.workforceAuth,
    });
    return res.status(201).json({ success: true, sandbox: true, event: ev });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.delete('/sandbox/clear', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    await getWorkforceDb().remove('sandbox_attendance_events', { is_simulated: 'eq.true' });
    return res.json({ success: true });
  } catch (err) {
    return handleErr(res, err);
  }
});

// 8. Corrections, Admin Overrides & Immutable Audit Logs
router.get('/corrections', async (req, res) => {
  try {
    const db = getWorkforceDb();
    const query = { order: 'created_at.desc', select: '*', limit: '250' };
    if (req.query.status && req.query.status !== 'ALL') query.status = `eq.${req.query.status}`;
    const [corrections, employees] = await Promise.all([
      db.select('attendance_adjustments', query),
      db.select('employees', { select: 'id,employee_code,full_name,department' }),
    ]);
    const empMap = new Map((employees || []).map(e => [e.id, e]));
    const enriched = (corrections || []).map(c => {
      const emp = empMap.get(c.employee_id);
      return { ...c, employee_name: emp?.full_name || 'Employee', employee_code: emp?.employee_code || '', department: emp?.department || '' };
    });
    return res.json({ success: true, corrections: enriched });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/corrections/:id/review', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    const result = await reviewAttendanceCorrection({
      adjustmentId: req.params.id,
      decision: req.body.decision,
      reviewNotes: req.body.review_notes || '',
      actor: req.workforceAuth,
      ipAddress: clientIp(req),
    });
    return res.json({ success: true, ...result });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/attendance/override', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    const result = await directAdminOverrideAttendance({
      employeeId: req.body.employee_id,
      attendanceDate: req.body.attendance_date,
      requestedInAt: req.body.requested_in_at,
      requestedOutAt: req.body.requested_out_at,
      requestedStatus: req.body.requested_status,
      reason: req.body.reason,
      actor: req.workforceAuth,
      ipAddress: clientIp(req),
    });
    return res.json({ success: true, ...result });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.get('/audit-logs', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    const rows = await getWorkforceDb().select('attendance_audit_logs', {
      order: 'created_at.desc',
      limit: String(Math.min(300, Number(req.query.limit || 100))),
      select: '*',
    });
    return res.json({ success: true, logs: rows || [] });
  } catch (err) {
    return handleErr(res, err);
  }
});

// 9. Reports & Payroll Integration
router.get('/reports', async (req, res) => {
  try {
    const report = await generateAttendanceReport({
      type: req.query.type || 'DAILY',
      date: req.query.date,
      month: req.query.month,
      year: req.query.year,
      department: req.query.department || 'ALL',
    });
    return res.json({ success: true, ...report });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.get('/payroll-summary', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    const todayIst = toIstDateStr(new Date());
    const month = Number(req.query.month || todayIst.slice(5, 7));
    const year = Number(req.query.year || todayIst.slice(0, 4));
    const db = getWorkforceDb();
    const [rows, employees] = await Promise.all([
      db.select('payroll_attendance', { payroll_month: `eq.${month}`, payroll_year: `eq.${year}`, select: '*' }),
      db.select('employees', { select: 'id,employee_code,full_name,department,designation,base_monthly_salary' }),
    ]);
    const empMap = new Map((employees || []).map(e => [e.id, e]));
    const enriched = (rows || []).map(r => {
      const emp = empMap.get(r.employee_id);
      return { ...r, employee_code: emp?.employee_code || '', employee_name: emp?.full_name || 'Employee', department: emp?.department || '', base_monthly_salary: emp?.base_monthly_salary || 0 };
    });
    return res.json({ success: true, month, year, records: enriched });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/payroll-summary/generate', requireWorkforceRoles(ADMIN_ROLES), async (req, res) => {
  try {
    const todayIst = toIstDateStr(new Date());
    const result = await generatePayrollAttendance({
      month: Number(req.body.month || todayIst.slice(5, 7)),
      year: Number(req.body.year || todayIst.slice(0, 4)),
      finalize: Boolean(req.body.finalize),
      syncToPocketBase: Boolean(req.body.sync_to_pocketbase),
      actor: req.workforceAuth,
      ipAddress: clientIp(req),
    });
    return res.json({ success: true, ...result });
  } catch (err) {
    return handleErr(res, err);
  }
});

export default router;
