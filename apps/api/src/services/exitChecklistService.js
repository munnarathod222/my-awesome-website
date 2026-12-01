import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import getWorkforceDb from './supabaseWorkforceClient.js';
import { getEmployeeAssets, returnAsset } from './assetService.js';
import * as orgService from './orgService.js';
import * as auditService from './auditService.js';

function makeErr(message, status = 400, code = 'EXIT_CHECKLIST_ERROR') {
  const e = new Error(message);
  e.status = status;
  e.code = code;
  return e;
}

function todayIstIso() {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

async function generateChecklistCode(db) {
  const rows = await db.select('employee_exit_checklists', {
    select: 'checklist_code',
    order: 'created_at.desc',
    limit: '30',
  }).catch(() => []);
  let maxNum = 1000;
  for (const r of rows || []) {
    const m = String(r.checklist_code || '').match(/(\d+)$/);
    if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
  }
  return `JBC-EXIT-${maxNum + 1}`;
}

/**
 * Prefills all 4 pillars for an employee offboarding checklist:
 *  1. Assigned Company Assets (with required replacement_value for deduction)
 *  2. Portal / App / Biometric Access Revocation targets
 *  3. Pending Advances (PocketBase advances + fallback cashbook advance rows)
 *  4. Final Payroll F&F (attendance days + pro-rata pay - advances - unreturned asset value)
 */
export async function prefillExitChecklist(employeeId) {
  if (!employeeId) throw makeErr('employeeId is required');

  const emp = await pb.collection('employees').getOne(employeeId, { $autoCancel: false }).catch(() => null);
  if (!emp) throw makeErr('Employee record not found', 404);

  const db = getWorkforceDb();
  const sbConfigured = db.isConfigured();

  // 1. Live assigned assets from Company Asset Register
  const assignedAssets = await getEmployeeAssets(emp.id).catch(() => []);

  // Assigned truck + pending trips
  let assignedTruck = null;
  if (emp.assigned_truck && emp.assigned_truck !== 'none') {
    assignedTruck = await pb.collection('trucks').getOne(emp.assigned_truck, { $autoCancel: false }).catch(() => null);
  }
  const activeTrips = await pb.collection('trip_logs').getFullList({
    filter: `(driver_id = "${emp.id}" || driver_employee_id = "${emp.id}" || driver_name = "${emp.name}") && trip_status != "Completed" && trip_status != "Cancelled"`,
    $autoCancel: false,
  }).catch(() => []);

  // 2. Portal User match (orgService) + Supabase Employee + Biometric Enrollment
  let portalUser = null;
  try {
    const orgState = await orgService.getOrgState();
    const empEmail = String(emp.email || '').trim().toLowerCase();
    const empName = String(emp.name || '').trim().toLowerCase();
    const empPhone = String(emp.contact || emp.phone || '').replace(/\D/g, '').slice(-10);
    portalUser = (orgState.users || []).find((u) => {
      if (empEmail && String(u.email || '').trim().toLowerCase() === empEmail) return true;
      if (empPhone && String(u.phone || '').replace(/\D/g, '').slice(-10) === empPhone) return true;
      return empName && String(u.name || '').trim().toLowerCase() === empName;
    }) || null;
  } catch (_) {}

  let sbEmployee = null;
  let attendanceSummary = { presentDays: 0, paidDays: 0, totalDaysInMonth: 30 };
  if (sbConfigured) {
    try {
      const sbRows = await db.select('employees', {
        or: `(pb_employee_id.eq.${emp.id},email.eq.${emp.email || '___none___'})`,
        limit: '1',
      });
      sbEmployee = sbRows?.[0] || null;
      if (sbEmployee) {
        const monthPrefix = todayIstIso().slice(0, 7);
        const dailyRows = await db.select('daily_attendance', {
          employee_id: `eq.${sbEmployee.id}`,
          attendance_date: `gte.${monthPrefix}-01`,
          select: 'status,payable_fraction,attendance_date',
        }).catch(() => []);
        if (Array.isArray(dailyRows) && dailyRows.length > 0) {
          attendanceSummary.presentDays = dailyRows.filter((d) => ['present', 'late', 'half_day', 'on_duty'].includes(d.status)).length;
          attendanceSummary.paidDays = dailyRows.reduce((s, d) => s + Number(d.payable_fraction ?? (['present', 'late', 'weekly_off', 'holiday', 'leave'].includes(d.status) ? 1 : d.status === 'half_day' ? 0.5 : 0)), 0);
        }
      }
    } catch (_) {}
  }

  // 3. Unsettled Advances (PocketBase advances collection first, then unmatched cashbook advances)
  let advanceRows = await pb.collection('advances').getFullList({
    filter: `(employee_id = "${emp.id}" || userId = "${emp.id}")`,
    sort: '-date',
    $autoCancel: false,
  }).catch(() => []);

  let openAdvances = (advanceRows || []).filter((a) => {
    const st = String(a.status || 'pending').toLowerCase();
    const rem = Number(a.remaining_balance ?? a.amount ?? 0);
    return st !== 'settled' && st !== 'paid' && st !== 'cancelled' && rem > 0;
  });

  if (openAdvances.length === 0) {
    const cashAdv = await pb.collection('cashbook').getFullList({
      filter: `(driver_id = "${emp.id}" || userId = "${emp.id}") && type = "advance"`,
      sort: '-date',
      $autoCancel: false,
    }).catch(() => []);
    openAdvances = (cashAdv || []).filter((c) => !['settled', 'paid', 'recovered'].includes(String(c.status || '').toLowerCase()));
  }

  const pendingAdvancesTotal = openAdvances.reduce(
    (sum, a) => sum + Number(a.remaining_balance ?? a.amount ?? 0),
    0
  );

  // 4. Pro-rata Final Payroll F&F estimate
  const monthlySalary = Number(emp.salary_amount || emp.salary || sbEmployee?.monthly_salary || 25000);
  const istDay = Math.max(1, Number(todayIstIso().slice(8, 10)));
  const payableDays = attendanceSummary.paidDays > 0 ? attendanceSummary.paidDays : istDay;
  const proRataSalary = Math.round((monthlySalary / 30) * payableDays);

  // Check if an in-progress checklist already exists in Supabase
  let existingChecklist = null;
  if (sbConfigured) {
    try {
      const existing = await db.select('employee_exit_checklists', {
        pb_employee_id: `eq.${emp.id}`,
        status: 'eq.in_progress',
        order: 'updated_at.desc',
        limit: '1',
      });
      existingChecklist = existing?.[0] || null;
    } catch (_) {}
  }

  const assetRecoveryItems = assignedAssets.map((a) => ({
    asset_id: a.id,
    asset_code: a.asset_code,
    category: a.category,
    name: a.name,
    serial_or_imei: a.serial_or_imei || a.sim_number || a.tag_or_key_ref || '',
    asset_value: Number(a.replacement_value || a.purchase_cost || 0),
    resolution: 'pending', // 'pending' | 'returned' | 'deduct_cost' | 'waived'
    condition_on_return: 'good',
    deduction_amount: 0,
    remarks: '',
  }));

  return {
    employee: {
      id: emp.id,
      supabase_id: sbEmployee?.id || null,
      name: emp.name || emp.full_name || 'Employee',
      employee_code: emp.employee_code || emp.code || `EMP-${emp.id.slice(0, 5).toUpperCase()}`,
      employee_type: emp.employee_type || 'driver',
      department: emp.department || emp.employee_type || 'Fleet',
      contact: emp.contact || emp.phone || '',
      email: emp.email || '',
      active_status: emp.active_status || 'active',
      monthly_salary: monthlySalary,
    },
    existingChecklist,
    assignedTruck: assignedTruck ? { id: assignedTruck.id, truck_number: assignedTruck.truck_number, vehicle_name: assignedTruck.vehicle_name } : null,
    activeTrips,
    assignedAssets: assetRecoveryItems,
    portalAccess: portalUser
      ? {
          hasPortalAccount: true,
          userId: portalUser.id,
          email: portalUser.email,
          roleName: portalUser.role_name || portalUser.role_slug,
          status: portalUser.status,
        }
      : { hasPortalAccount: false, status: 'NONE' },
    openAdvances: openAdvances.map((a) => ({
      id: a.id,
      amount: Number(a.amount || 0),
      remaining_balance: Number(a.remaining_balance ?? a.amount ?? 0),
      date: a.date || a.created,
      description: a.description || 'Advance',
      status: a.status || 'pending',
    })),
    payrollPrefill: {
      monthlySalary,
      payableDays,
      proRataSalary,
      pendingAdvancesTotal,
    },
  };
}

export async function listExitChecklists({ status = 'all' } = {}) {
  const db = getWorkforceDb();
  if (!db.isConfigured()) return [];
  try {
    const query = { select: '*', order: 'updated_at.desc', limit: '200' };
    if (status && status !== 'all') query.status = `eq.${status}`;
    const rows = await db.select('employee_exit_checklists', query);
    return Array.isArray(rows) ? rows : [];
  } catch (err) {
    if (err.code === '42P01' || String(err.message).includes('does not exist')) return [];
    throw err;
  }
}

export async function saveChecklistDraft(payload, actor = {}) {
  const db = getWorkforceDb();
  if (!db.isConfigured()) throw makeErr('Supabase database is not configured.', 503);

  const pbEmployeeId = payload.employeeId || payload.pb_employee_id;
  if (!pbEmployeeId) throw makeErr('employeeId is required.');

  const emp = await pb.collection('employees').getOne(pbEmployeeId, { $autoCancel: false }).catch(() => null);
  if (!emp) throw makeErr('Employee not found.', 404);

  const assetItems = Array.isArray(payload.assetRecoveryItems) ? payload.assetRecoveryItems : [];
  const unreturnedItems = assetItems.filter((i) => i.resolution === 'deduct_cost' || i.resolution === 'pending');
  const assetDeductionTotal = assetItems.reduce(
    (s, i) => s + (i.resolution === 'deduct_cost' ? Number(i.deduction_amount ?? i.asset_value ?? 0) : 0),
    0
  );

  const fin = payload.financialSettlement || {};
  const grossPay = Number(fin.proRataSalary ?? fin.pro_rata_salary ?? 0);
  const advancesTotal = Number(fin.pendingAdvances ?? fin.pending_advances ?? 0);
  const manualDeductions = Number(fin.deductions ?? 0);
  const netSettlement = grossPay - advancesTotal - assetDeductionTotal - manualDeductions;
  const nowIso = new Date().toISOString();

  if (payload.checklistId) {
    const [updated] = await db.update('employee_exit_checklists', { id: `eq.${payload.checklistId}` }, {
      exit_type: payload.exitType || 'Relieved',
      separation_reason: payload.exitReason || payload.separation_reason || 'Resignation',
      exit_date: payload.exitDate || todayIstIso(),
      asset_recovery_items: assetItems,
      access_revocation_state: payload.accessRevocation || {},
      advance_settlement_state: payload.advanceSettlement || { pendingAdvancesTotal: advancesTotal },
      final_payroll_state: { ...fin, unreturnedAssetDeduction: assetDeductionTotal, netSettlementAmount: netSettlement },
      unreturned_assets_count: unreturnedItems.length,
      unreturned_asset_deduction: assetDeductionTotal,
      pending_advances_total: advancesTotal,
      gross_final_pay: grossPay,
      net_settlement_amount: netSettlement,
      remarks: payload.remarks || '',
      updated_at: nowIso,
    });
    return updated;
  }

  const code = await generateChecklistCode(db);
  const [created] = await db.insert('employee_exit_checklists', {
    checklist_code: code,
    pb_employee_id: emp.id,
    supabase_employee_id: payload.supabaseEmployeeId || null,
    employee_name: emp.name || 'Employee',
    employee_type: emp.employee_type || 'driver',
    exit_type: payload.exitType || 'Relieved',
    separation_reason: payload.exitReason || payload.separation_reason || 'Resignation',
    exit_date: payload.exitDate || todayIstIso(),
    status: 'in_progress',
    asset_recovery_items: assetItems,
    access_revocation_state: payload.accessRevocation || {},
    advance_settlement_state: payload.advanceSettlement || { pendingAdvancesTotal: advancesTotal },
    final_payroll_state: { ...fin, unreturnedAssetDeduction: assetDeductionTotal, netSettlementAmount: netSettlement },
    unreturned_assets_count: unreturnedItems.length,
    unreturned_asset_deduction: assetDeductionTotal,
    pending_advances_total: advancesTotal,
    gross_final_pay: grossPay,
    net_settlement_amount: netSettlement,
    remarks: payload.remarks || '',
    created_at: nowIso,
    updated_at: nowIso,
  });
  return created;
}

/**
 * Finalizes Employee Exit Clearance:
 *  1. Enforces explicit disposition on every assigned asset (Returned -> Restock; Unreturned -> Deduct replacement value from salary)
 *  2. Revokes Portal Login (orgService.revokeAccess) + Biometric/Supabase employee status
 *  3. Marks Advances settled / logs Final Payroll F&F record if finalized
 *  4. Unassigns Truck + reassigns upcoming Trips + updates PocketBase employee + exit_audits + cryptographic Audit Trail
 */
export async function finalizeExitChecklist(payload, actor = {}) {
  const pbEmployeeId = payload.employeeId || payload.employee_id || payload.pb_employee_id;
  if (!pbEmployeeId) throw makeErr('employeeId is required.');

  const emp = await pb.collection('employees').getOne(pbEmployeeId, { $autoCancel: false }).catch(() => null);
  if (!emp) throw makeErr('Employee record not found.', 404);

  const actorName = actor?.name || 'Vinod Kumar Rathod';
  const actorId = actor?.id || 'usr_vinod_admin';
  const exitType = payload.exitType || payload.exit_type || 'Relieved';
  const exitReason = payload.exitReason || payload.separation_reason || 'Formal Handover & Relieving';
  const exitDate = payload.exitDate || payload.relieving_date || todayIstIso();
  const auditDateStr = new Date(exitDate).toISOString();

  // 1. Validate & Process Assigned Company Assets (Mandatory return OR deduct value from salary)
  const db = getWorkforceDb();
  const liveAssignedAssets = await getEmployeeAssets(emp.id).catch(() => []);
  const submittedAssets = Array.isArray(payload.assetRecoveryItems) ? payload.assetRecoveryItems : [];
  const submittedByAssetId = new Map(submittedAssets.map((a) => [a.asset_id, a]));

  // Verify no assigned asset was left pending
  for (const liveAsset of liveAssignedAssets) {
    const item = submittedByAssetId.get(liveAsset.id);
    const resolution = item?.resolution || 'pending';
    if (resolution === 'pending') {
      throw makeErr(
        `Assigned asset "${liveAsset.name}" (${liveAsset.asset_code}, Value ₹${Number(liveAsset.replacement_value || 0).toLocaleString('en-IN')}) is still Pending. Mark it Returned or Deduct Value from Salary before completing exit.`
      );
    }
  }

  let unreturnedAssetDeduction = 0;
  let unreturnedCount = 0;
  for (const liveAsset of liveAssignedAssets) {
    const item = submittedByAssetId.get(liveAsset.id);
    if (item.resolution === 'returned') {
      await returnAsset(liveAsset.id, {
        condition: item.condition_on_return || 'good',
        from_exit: true,
        recovery_amount: 0,
        remarks: item.remarks || `Returned during Exit Clearance (${exitDate})`,
      }, actor);
    } else if (item.resolution === 'deduct_cost') {
      const deductVal = Number(item.deduction_amount ?? liveAsset.replacement_value ?? item.asset_value ?? 0);
      unreturnedAssetDeduction += Math.max(0, deductVal);
      unreturnedCount++;
      await returnAsset(liveAsset.id, {
        condition: 'lost',
        mark_lost: true,
        from_exit: true,
        recovery_amount: deductVal,
        remarks: item.remarks || `Unreturned at exit — ₹${deductVal} deducted from Final Salary`,
      }, actor);
    } else if (item.resolution === 'waived') {
      await returnAsset(liveAsset.id, {
        condition: item.condition_on_return || 'good',
        from_exit: true,
        recovery_amount: 0,
        remarks: `Admin waived during exit: ${item.remarks || ''}`,
      }, actor);
    }
  }

  // 2. Revoke Portal Access via orgService + Deactivate Biometric/Supabase Employee
  const accessRevocation = payload.accessRevocation || {};
  let portalRevoked = false;
  let portalRevokeNote = 'No portal login linked';
  try {
    const orgState = await orgService.getOrgState();
    const empEmail = String(emp.email || '').trim().toLowerCase();
    const empName = String(emp.name || '').trim().toLowerCase();
    const empPhone = String(emp.contact || emp.phone || '').replace(/\D/g, '').slice(-10);
    const matchedUser = (orgState.users || []).find((u) => {
      if (accessRevocation.portalUserId && u.id === accessRevocation.portalUserId) return true;
      if (empEmail && String(u.email || '').trim().toLowerCase() === empEmail) return true;
      if (empPhone && String(u.phone || '').replace(/\D/g, '').slice(-10) === empPhone) return true;
      return empName && String(u.name || '').trim().toLowerCase() === empName;
    });
    if (matchedUser && matchedUser.role_slug !== 'superuser' && matchedUser.status !== 'REVOKED') {
      await orgService.revokeAccess(matchedUser.id, `Exit Clearance (${exitType}): ${exitReason}`, actor);
      portalRevoked = true;
      portalRevokeNote = `Revoked portal login (${matchedUser.email})`;
    } else if (matchedUser?.status === 'REVOKED') {
      portalRevoked = true;
      portalRevokeNote = `Portal login already revoked (${matchedUser.email})`;
    }
  } catch (orgErr) {
    logger.warn(`[ExitClearance] Portal revoke warning: ${orgErr.message}`);
  }

  if (db.isConfigured()) {
    try {
      const sbRows = await db.select('employees', {
        or: `(pb_employee_id.eq.${emp.id},email.eq.${emp.email || '___none___'})`,
        limit: '1',
      }).catch(() => []);
      const sbEmp = sbRows?.[0];
      if (sbEmp) {
        await db.update('employees', { id: `eq.${sbEmp.id}` }, {
          status: 'inactive',
          updated_at: new Date().toISOString(),
        }).catch(() => {});
        await db.update('employee_biometric_enrollments', { employee_id: `eq.${sbEmp.id}` }, {
          is_active: false,
        }).catch(() => {});
      }
    } catch (_) {}
  }

  // 3. Recompute Net Financial Settlement including unreturned asset deductions
  const fin = payload.financialSettlement || payload.financials || {};
  const proRataSalary = Number(fin.proRataSalary ?? fin.pro_rata_salary ?? 0);
  const bonusOrEncashment = Number(fin.bonusOrLeaveEncashment ?? 0);
  const pendingAdvances = Number(fin.pendingAdvances ?? fin.pending_advances ?? 0);
  const otherDeductions = Number(fin.deductions ?? 0);
  const netSettlement = proRataSalary + bonusOrEncashment - pendingAdvances - unreturnedAssetDeduction - otherDeductions;

  // Optionally mark PocketBase advances settled if requested
  if (payload.settleAdvancesInPb !== false && pendingAdvances > 0) {
    try {
      const advList = await pb.collection('advances').getFullList({
        filter: `(employee_id = "${emp.id}" || userId = "${emp.id}") && status != "settled"`,
        $autoCancel: false,
      });
      for (const adv of advList) {
        await pb.collection('advances').update(adv.id, {
          status: 'settled',
          remaining_balance: 0,
        }, { $autoCancel: false }).catch(() => {});
      }
    } catch (_) {}
  }

  // Optionally record Final F&F payroll transaction in PocketBase
  if (payload.recordFinalPayroll !== false && (proRataSalary > 0 || netSettlement !== 0)) {
    try {
      await pb.collection('payroll').create({
        userId: emp.id,
        amount: Math.max(0, Math.round(netSettlement)),
        description: `F&F Exit Settlement: ${emp.name} (${exitType}) | Gross ₹${proRataSalary} - Advances ₹${pendingAdvances} - Asset Recovery ₹${unreturnedAssetDeduction}`,
        date: auditDateStr,
        status: fin.disbursementStatus === 'paid' ? 'paid' : 'pending',
      }, { $autoCancel: false });
    } catch (_) {}
  }

  // 4. Create PocketBase exit_audits record + unassign truck + reassign trips + mark employee relieved
  let savedAudit = null;
  try {
    savedAudit = await pb.collection('exit_audits').create({
      truck_id: emp.assigned_truck || '',
      driver_id: emp.id,
      audit_date: auditDateStr,
      body_damages_notes: `Employee Exit Clearance: ${exitType} - ${exitReason}. Asset Recovery Deducted: ₹${unreturnedAssetDeduction.toLocaleString('en-IN')}. Net F&F: ₹${netSettlement.toLocaleString('en-IN')}.`,
      status: 'Cleared',
    }, { $autoCancel: false });
  } catch (e) {
    logger.warn(`[ExitClearance] Notice creating exit_audits: ${e.message}`);
  }

  if (emp.assigned_truck && emp.assigned_truck !== 'none' && payload.unassign_vehicle !== false) {
    await pb.collection('trucks').update(emp.assigned_truck, {
      assigned_driver: '',
      assigned_driver_name: '',
      status: 'Available',
    }, { $autoCancel: false }).catch(() => {});
  }

  const operationalHandover = payload.operationalHandover || {};
  if (operationalHandover.reassignedDriverId) {
    const pendingTrips = await pb.collection('trip_logs').getFullList({
      filter: `(driver_id = "${emp.id}" || driver_name = "${emp.name}") && (trip_status = "Upcoming" || trip_status = "Scheduled")`,
      $autoCancel: false,
    }).catch(() => []);
    for (const trip of pendingTrips) {
      await pb.collection('trip_logs').update(trip.id, {
        driver_id: operationalHandover.reassignedDriverId,
        driver_name: operationalHandover.reassignedDriverName || '',
        notes: `${trip.notes || ''}\n[Driver Handover]: Reassigned from exiting driver ${emp.name} to ${operationalHandover.reassignedDriverName}.`,
      }, { $autoCancel: false }).catch(() => {});
    }
  }

  await pb.collection('employees').update(emp.id, {
    active_status: String(exitType).toLowerCase() === 'terminated' ? 'terminated' : 'relieved',
    assigned_truck: '',
    notes: `${emp.notes || ''}\n[EXIT CLEARANCE - ${exitDate}]: ${exitType} (${exitReason}). Asset Recovery Deducted: ₹${unreturnedAssetDeduction.toLocaleString('en-IN')}. Net F&F: ₹${netSettlement.toLocaleString('en-IN')}. ${portalRevokeNote}. Cleared by ${actorName}.`,
  }, { $autoCancel: false });

  // 5. Persist finalized checklist to Supabase employee_exit_checklists
  let savedChecklist = null;
  if (db.isConfigured()) {
    try {
      const nowIso = new Date().toISOString();
      const recordData = {
        pb_employee_id: emp.id,
        employee_name: emp.name || 'Employee',
        employee_type: emp.employee_type || 'driver',
        exit_type: exitType,
        separation_reason: exitReason,
        exit_date: exitDate,
        status: 'cleared',
        asset_recovery_items: submittedAssets,
        access_revocation_state: { ...accessRevocation, portal_user_revoked: portalRevoked, portal_revoke_note: portalRevokeNote },
        advance_settlement_state: { pendingAdvances, settledInPb: payload.settleAdvancesInPb !== false },
        final_payroll_state: {
          ...fin,
          proRataSalary,
          bonusOrLeaveEncashment: bonusOrEncashment,
          pendingAdvances,
          unreturnedAssetDeduction,
          otherDeductions,
          netSettlementAmount: netSettlement,
        },
        unreturned_assets_count: unreturnedCount,
        unreturned_asset_deduction: unreturnedAssetDeduction,
        pending_advances_total: pendingAdvances,
        gross_final_pay: proRataSalary + bonusOrEncashment,
        net_settlement_amount: netSettlement,
        pb_exit_audit_id: savedAudit?.id || '',
        remarks: payload.remarks || '',
        cleared_by_id: actorId,
        cleared_by_name: actorName,
        cleared_at: nowIso,
        updated_at: nowIso,
      };
      if (payload.checklistId) {
        const [u] = await db.update('employee_exit_checklists', { id: `eq.${payload.checklistId}` }, recordData);
        savedChecklist = u;
      } else {
        const code = await generateChecklistCode(db);
        const [c] = await db.insert('employee_exit_checklists', { checklist_code: code, ...recordData, created_at: nowIso });
        savedChecklist = c;
      }
    } catch (sbErr) {
      logger.warn(`[ExitClearance] Supabase checklist save warning: ${sbErr.message}`);
    }
  }

  // 6. Cryptographic Audit Trail
  try {
    auditService.ingestEvent({
      action: 'EMPLOYEE_EXIT_CLEARANCE',
      module: 'HR_EXIT',
      entity_type: 'EMPLOYEE',
      entity_id: emp.id,
      severity: 'HIGH',
      details: `Exit Clearance completed for ${emp.name} (${exitType}). Unreturned Asset Deduction: ₹${unreturnedAssetDeduction.toLocaleString('en-IN')}. Net F&F: ₹${netSettlement.toLocaleString('en-IN')}. ${portalRevokeNote}.`,
      actor: { id: actorId, name: actorName, role: actor?.role || 'admin' },
      new_values: { active_status: 'relieved', unreturnedAssetDeduction, netSettlement, portalRevoked },
    });
  } catch (_) {}

  return {
    success: true,
    message: `Employee ${emp.name} offboarded & exit clearance completed successfully.`,
    exitAudit: savedAudit,
    checklist: savedChecklist,
    financialSummary: {
      proRataSalary,
      bonusOrLeaveEncashment: bonusOrEncashment,
      pendingAdvances,
      unreturnedAssetDeduction,
      otherDeductions,
      netSettlementAmount: netSettlement,
    },
    portalRevoked,
    portalRevokeNote,
  };
}
