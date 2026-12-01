/**
 * workforceEmployeeSync.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Non-destructive bridge between existing PocketBase employees/users +
 * employeeCodeService and Supabase `employees`.
 * Never deletes or overwrites PocketBase employee records.
 */

import pb from '../utils/pocketbaseClient.js';
import * as employeeCodeService from './employeeCodeService.js';
import getWorkforceDb from './supabaseWorkforceClient.js';

function mapDepartment(pbEmp) {
  const empType = String(pbEmp.employee_type || '').toLowerCase();
  const pos = String(pbEmp.position || '').toLowerCase();
  if (empType.includes('driver') || pos.includes('driver')) return 'Fleet & Drivers';
  if (pos.includes('account') || pos.includes('finance')) return 'Accounts & Finance';
  if (pos.includes('maint') || pos.includes('mech')) return 'Maintenance & Workshop';
  if (pos.includes('admin') || pos.includes('hr') || pos.includes('manager')) return 'Administration & HR';
  return 'Operations';
}

function mapStatus(raw) {
  const s = String(raw || 'active').toLowerCase();
  if (s === 'inactive') return 'inactive';
  if (s === 'on leave' || s === 'leave' || s === 'on_leave') return 'on_leave';
  if (s === 'terminated') return 'terminated';
  return 'active';
}

export async function syncPocketBaseEmployeesToSupabase(actor = {}) {
  const db = getWorkforceDb();
  const [pbEmployees, pbUsers] = await Promise.all([
    pb.collection('employees').getFullList({ sort: 'name', $autoCancel: false }).catch(() => []),
    pb.collection('users').getFullList({ $autoCancel: false }).catch(() => []),
  ]);

  if (!Array.isArray(pbEmployees) || pbEmployees.length === 0) {
    return { synced: 0, skipped: 0, records: [] };
  }

  const userByEmail = new Map();
  const userByName = new Map();
  pbUsers.forEach(u => {
    if (u.email) userByEmail.set(String(u.email).trim().toLowerCase(), u);
    const nm = String(u.full_name || u.name || '').trim().toLowerCase();
    if (nm) userByName.set(nm, u);
  });

  const existingRows = await db.select('employees', { select: 'id,pb_employee_id,employee_code,biometric_pin,default_shift_id,primary_device_id' }).catch(() => []);
  const byPbId = new Map((existingRows || []).filter(r => r.pb_employee_id).map(r => [r.pb_employee_id, r]));
  const byCode = new Map((existingRows || []).filter(r => r.employee_code).map(r => [r.employee_code, r]));

  let synced = 0;
  let skipped = 0;
  const results = [];

  for (const pbEmp of pbEmployees) {
    if (!pbEmp?.id || !pbEmp?.name) { skipped++; continue; }
    let empCode = '';
    try {
      empCode = employeeCodeService.getOrAssignCode(pbEmp.id, pbEmp.employee_type);
    } catch {
      empCode = `EMP-${pbEmp.id.slice(0, 6).toUpperCase()}`;
    }

    const existing = byPbId.get(pbEmp.id) || byCode.get(empCode);
    const cleanEmail = String(pbEmp.email || '').trim().toLowerCase();
    const cleanName = String(pbEmp.name || '').trim().toLowerCase();
    const matchedUser = (cleanEmail && userByEmail.get(cleanEmail)) || userByName.get(cleanName) || null;

    const payload = {
      pb_employee_id: pbEmp.id,
      pb_user_id: matchedUser?.id || null,
      employee_code: empCode,
      full_name: String(pbEmp.name).trim(),
      department: mapDepartment(pbEmp),
      designation: pbEmp.position || pbEmp.employee_type || 'Staff',
      employee_type: String(pbEmp.employee_type || 'staff').toLowerCase(),
      phone: String(pbEmp.contact || '').trim(),
      email: cleanEmail,
      joining_date: pbEmp.joining_date ? String(pbEmp.joining_date).split('T')[0].split(' ')[0] : null,
      employment_status: mapStatus(pbEmp.active_status),
      base_monthly_salary: Number(pbEmp.base_salary || pbEmp.salary_amount || 0),
    };

    if (existing) {
      const updated = await db.update('employees', { id: `eq.${existing.id}` }, payload);
      if (Array.isArray(updated) && updated[0]) results.push(updated[0]);
    } else {
      const inserted = await db.insert('employees', payload);
      if (Array.isArray(inserted) && inserted[0]) results.push(inserted[0]);
    }
    synced++;
  }

  return { synced, skipped, totalPocketBase: pbEmployees.length, syncedBy: actor.userId || 'system', records: results };
}
