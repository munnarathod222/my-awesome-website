import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pb from '../utils/pocketbaseClient.js';
import getWorkforceDb from './supabaseWorkforceClient.js';
import { listVaultDocuments } from './vaultService.js';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TASKS_FILE = path.resolve(__dirname, '../../../../data/calendar_tasks.json');

function readLocalTasks() {
  try {
    if (fs.existsSync(TASKS_FILE)) {
      const list = JSON.parse(fs.readFileSync(TASKS_FILE, 'utf8'));
      if (Array.isArray(list)) return list;
    }
  } catch (_) {}
  return [];
}

function writeLocalTasks(list) {
  try {
    const dir = path.dirname(TASKS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(TASKS_FILE, JSON.stringify(list, null, 2), 'utf8');
  } catch (_) {}
}

let pbTasksReady = false;
async function ensurePbTasksCollection() {
  if (pbTasksReady) return true;
  try {
    await pb.collections.getOne('calendar_tasks', { $autoCancel: false });
    pbTasksReady = true;
    return true;
  } catch {
    try {
      await pb.collections.create({
        name: 'calendar_tasks',
        type: 'base',
        fields: [
          { name: 'task_id', type: 'text', required: true },
          { name: 'due_date', type: 'text', required: false },
          { name: 'status', type: 'text', required: false },
          { name: 'payload', type: 'json', required: false },
        ],
      }, { $autoCancel: false });
      pbTasksReady = true;
      return true;
    } catch (e) {
      logger.warn('[CalendarService] PB calendar_tasks init warning:', e.message);
      return false;
    }
  }
}

function toDateKey(val) {
  if (!val) return '';
  const s = String(val).trim();
  const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (m) return m[1];
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export async function listCalendarTasks() {
  try {
    const db = getWorkforceDb();
    if (db.isConfigured()) {
      const rows = await db.select('calendar_tasks', { select: '*', order: 'due_date.asc', limit: '500' });
      if (Array.isArray(rows)) return rows;
    }
  } catch (_) {}

  if (await ensurePbTasksCollection()) {
    try {
      const recs = await pb.collection('calendar_tasks').getFullList({ sort: 'due_date', $autoCancel: false });
      const list = (recs || []).map((r) => {
        const p = typeof r.payload === 'string' ? JSON.parse(r.payload) : (r.payload || {});
        return { ...p, id: p.id || r.task_id || r.id };
      });
      if (list.length > 0) return list;
    } catch (_) {}
  }
  return readLocalTasks();
}

export async function createCalendarTask(payload = {}) {
  const title = String(payload.title || '').trim();
  const dueDate = toDateKey(payload.due_date || new Date().toISOString().slice(0, 10));
  if (!title) {
    const err = new Error('Task title is required.');
    err.statusCode = 400;
    throw err;
  }
  const now = new Date().toISOString();
  const task = {
    id: crypto.randomUUID(),
    title,
    description: String(payload.description || '').trim(),
    category: ['DISPATCHES', 'EXPIRIES', 'MAINTENANCE', 'FINANCE', 'CUSTOM'].includes(String(payload.category || '').toUpperCase())
      ? String(payload.category).toUpperCase()
      : 'CUSTOM',
    priority: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(String(payload.priority || '').toUpperCase())
      ? String(payload.priority).toUpperCase()
      : 'MEDIUM',
    due_date: dueDate,
    due_time: String(payload.due_time || '09:00').trim() || '09:00',
    status: 'PENDING',
    truck_number: String(payload.truck_number || '').trim().toUpperCase(),
    related_route: String(payload.related_route || '').trim(),
    created_by: String(payload.created_by || 'Operations').trim(),
    created_at: now,
    updated_at: now,
  };

  try {
    const db = getWorkforceDb();
    if (db.isConfigured()) await db.insert('calendar_tasks', task);
  } catch (_) {}

  if (await ensurePbTasksCollection()) {
    try {
      await pb.collection('calendar_tasks').create({
        task_id: task.id,
        due_date: task.due_date,
        status: task.status,
        payload: task,
      }, { $autoCancel: false });
    } catch (_) {}
  }

  const local = readLocalTasks();
  local.unshift(task);
  writeLocalTasks(local);
  return task;
}

export async function updateCalendarTask(id, patch = {}) {
  const all = await listCalendarTasks();
  const existing = all.find((t) => t.id === id);
  if (!existing) {
    const err = new Error('Calendar task not found.');
    err.statusCode = 404;
    throw err;
  }
  const updated = {
    ...existing,
    ...(patch.title !== undefined ? { title: String(patch.title).trim() } : {}),
    ...(patch.description !== undefined ? { description: String(patch.description).trim() } : {}),
    ...(patch.priority !== undefined ? { priority: String(patch.priority).toUpperCase() } : {}),
    ...(patch.due_date !== undefined ? { due_date: toDateKey(patch.due_date) || existing.due_date } : {}),
    ...(patch.due_time !== undefined ? { due_time: String(patch.due_time) } : {}),
    ...(patch.status !== undefined ? { status: String(patch.status).toUpperCase() === 'COMPLETED' ? 'COMPLETED' : 'PENDING' } : {}),
    ...(patch.truck_number !== undefined ? { truck_number: String(patch.truck_number).trim().toUpperCase() } : {}),
    updated_at: new Date().toISOString(),
  };

  try {
    const db = getWorkforceDb();
    if (db.isConfigured()) await db.update('calendar_tasks', { id: `eq.${id}` }, updated);
  } catch (_) {}

  if (await ensurePbTasksCollection()) {
    try {
      const found = await pb.collection('calendar_tasks').getList(1, 1, { filter: `task_id="${String(id).replace(/"/g, '')}"`, $autoCancel: false }).catch(() => null);
      if (found?.items?.[0]) {
        await pb.collection('calendar_tasks').update(found.items[0].id, { due_date: updated.due_date, status: updated.status, payload: updated }, { $autoCancel: false });
      }
    } catch (_) {}
  }

  const local = readLocalTasks();
  const idx = local.findIndex((t) => t.id === id);
  if (idx >= 0) local[idx] = updated;
  else local.unshift(updated);
  writeLocalTasks(local);
  return updated;
}

export async function deleteCalendarTask(id) {
  try {
    const db = getWorkforceDb();
    if (db.isConfigured()) await db.remove('calendar_tasks', { id: `eq.${id}` });
  } catch (_) {}

  if (await ensurePbTasksCollection()) {
    try {
      const found = await pb.collection('calendar_tasks').getList(1, 5, { filter: `task_id="${String(id).replace(/"/g, '')}"`, $autoCancel: false }).catch(() => null);
      for (const item of found?.items || []) {
        await pb.collection('calendar_tasks').delete(item.id, { $autoCancel: false }).catch(() => {});
      }
    } catch (_) {}
  }

  const local = readLocalTasks().filter((t) => t.id !== id);
  writeLocalTasks(local);
  return { deletedId: id };
}

export async function getAggregatedCalendarEvents({ month = '' } = {}) {
  const targetMonth = /^\d{4}-\d{2}$/.test(String(month || ''))
    ? String(month)
    : new Date().toISOString().slice(0, 7);

  const [trips, reservations, trucks, employees, vaultDocs, maintProblems, jobCards, loanProfiles, customTasks] = await Promise.all([
    pb.collection('trip_logs').getFullList({ sort: '-date', $autoCancel: false }).catch(() => []),
    pb.collection('fleet_reservations').getFullList({ sort: '-start_date', $autoCancel: false }).catch(() => []),
    pb.collection('trucks').getFullList({ $autoCancel: false }).catch(() => []),
    pb.collection('employees').getFullList({ $autoCancel: false }).catch(() => []),
    listVaultDocuments({}).catch(() => []),
    pb.collection('maintenance_problems').getFullList({ sort: '-created', $autoCancel: false }).catch(() => []),
    pb.collection('maintenance_job_cards').getFullList({ sort: '-created', $autoCancel: false }).catch(() => []),
    pb.collection('loan_profiles').getFullList({ $autoCancel: false }).catch(() => []),
    listCalendarTasks().catch(() => []),
  ]);

  const events = [];

  // 1. Trips & Reservations (DISPATCHES)
  for (const t of trips || []) {
    const startDate = toDateKey(t.date || t.pickup_date || t.created);
    const etaDate = toDateKey(t.delivery_eta || t.expected_delivery_date);
    if (!startDate) continue;
    const route = t.route || [t.origin, t.destination].filter(Boolean).join(' → ') || 'Scheduled Route';
    const truck = t.truck_number || 'Unassigned';
    events.push({
      id: `trip_${t.id}`,
      category: 'DISPATCHES',
      sourceModule: 'Trip Logs',
      title: `${truck} · ${route}`,
      subtitle: `${t.trip_status || 'Scheduled'}${t.lr_number ? ` · LR ${t.lr_number}` : ''}`,
      date: startDate,
      endDate: etaDate && etaDate >= startDate ? etaDate : startDate,
      time: '08:00',
      priority: t.trip_status === 'In Transit' ? 'HIGH' : 'MEDIUM',
      truckNumber: truck,
      driverName: t.driver_name || '',
      route,
      recordUrl: '/trips',
      recordLabel: 'Open Trip Logs',
    });
    if (etaDate && etaDate !== startDate) {
      events.push({
        id: `trip_eta_${t.id}`,
        category: 'DISPATCHES',
        sourceModule: 'Trip Delivery ETA',
        title: `ETA: ${truck} · ${route}`,
        subtitle: `Expected Delivery · ${t.client_name || 'Client'}`,
        date: etaDate,
        endDate: etaDate,
        time: '18:00',
        priority: 'HIGH',
        truckNumber: truck,
        driverName: t.driver_name || '',
        route,
        recordUrl: '/trips',
        recordLabel: 'Track Shipment',
      });
    }
  }

  for (const r of reservations || []) {
    const startDate = toDateKey(r.start_date || r.pickup_date);
    const endDate = toDateKey(r.end_date || r.drop_date) || startDate;
    if (!startDate) continue;
    events.push({
      id: `res_${r.id}`,
      category: 'DISPATCHES',
      sourceModule: 'Fleet Reservation',
      title: `Reserved: ${r.truck_number || r.vehicle_number || 'Truck'} · ${r.route || r.client_name || 'Booking'}`,
      subtitle: `Status: ${r.status || 'Confirmed'}`,
      date: startDate,
      endDate,
      time: '07:00',
      priority: 'MEDIUM',
      truckNumber: r.truck_number || '',
      route: r.route || '',
      recordUrl: '/reservations',
      recordLabel: 'Open Reservation',
    });
  }

  // 2. Compliance & Tax Expiries (EXPIRIES)
  const docFields = [
    ['insurance_expiry', 'Insurance Expiry'],
    ['fitness_expiry', 'Fitness Certificate Expiry'],
    ['permit_expiry', 'Permit Expiry'],
    ['national_permit_expiry', 'National Permit Expiry'],
    ['puc_expiry', 'PUC Expiry'],
    ['tax_expiry', 'Road Tax Expiry'],
  ];
  for (const tr of trucks || []) {
    const truckNo = tr.truck_number || tr.registration_number || tr.name || 'Truck';
    for (const [field, label] of docFields) {
      const dt = toDateKey(tr[field]);
      if (!dt) continue;
      events.push({
        id: `truck_${tr.id}_${field}`,
        category: 'EXPIRIES',
        sourceModule: 'Vehicle Docs',
        title: `${label}: ${truckNo}`,
        subtitle: `Renewal due on ${dt}`,
        date: dt,
        endDate: dt,
        time: '10:00',
        priority: 'CRITICAL',
        truckNumber: truckNo,
        recordUrl: '/trucks',
        recordLabel: 'Open Truck Manager',
      });
    }
  }

  for (const emp of employees || []) {
    if (emp.deleted_at) continue;
    const dt = toDateKey(emp.dl_expiry || emp.license_expiry);
    if (!dt) continue;
    const empName = emp.full_name || emp.name || 'Driver';
    events.push({
      id: `emp_dl_${emp.id}`,
      category: 'EXPIRIES',
      sourceModule: 'Employee Hub',
      title: `DL Expiry: ${empName}`,
      subtitle: `Driver license renewal due`,
      date: dt,
      endDate: dt,
      time: '10:00',
      priority: 'HIGH',
      driverName: empName,
      recordUrl: '/employees',
      recordLabel: 'Open Employee Hub',
    });
  }

  for (const doc of vaultDocs || []) {
    const dt = toDateKey(doc.expiry_date);
    if (!dt) continue;
    events.push({
      id: `vault_${doc.id}`,
      category: 'EXPIRIES',
      sourceModule: 'Company Vault',
      title: `Vault Expiry: ${doc.title || doc.doc_type || 'Compliance Doc'}`,
      subtitle: `${doc.category || 'Tax / Compliance'} · Due ${dt}`,
      date: dt,
      endDate: dt,
      time: '11:00',
      priority: 'CRITICAL',
      recordUrl: '/vault',
      recordLabel: 'Open Company Vault',
    });
  }

  // 3. Maintenance (MAINTENANCE)
  for (const jc of jobCards || []) {
    if (String(jc.status || '').toUpperCase() === 'CLOSED') continue;
    const dt = toDateKey(jc.scheduled_date || jc.created || new Date().toISOString().slice(0, 10));
    if (!dt) continue;
    events.push({
      id: `jc_${jc.id}`,
      category: 'MAINTENANCE',
      sourceModule: 'Fleet Maintenance',
      title: `Workshop: ${jc.truck_number || 'Vehicle'} · ${jc.service_type || jc.title || 'Service Job'}`,
      subtitle: `Status: ${jc.status || 'OPEN'}`,
      date: dt,
      endDate: dt,
      time: '09:30',
      priority: 'HIGH',
      truckNumber: jc.truck_number || '',
      recordUrl: '/maintenance',
      recordLabel: 'Open Fleet Maintenance',
    });
  }

  for (const prob of maintProblems || []) {
    if (String(prob.status || '').toUpperCase() === 'RESOLVED' || String(prob.status || '').toUpperCase() === 'CLOSED') continue;
    const dt = toDateKey(prob.reported_date || prob.created);
    if (!dt) continue;
    events.push({
      id: `prob_${prob.id}`,
      category: 'MAINTENANCE',
      sourceModule: 'Truck Problems Log',
      title: `Breakdown / Issue: ${prob.truck_number || 'Truck'}`,
      subtitle: prob.title || prob.description || 'Pending workshop inspection',
      date: dt,
      endDate: dt,
      time: '09:00',
      priority: String(prob.severity || '').toUpperCase() === 'CRITICAL' ? 'CRITICAL' : 'HIGH',
      truckNumber: prob.truck_number || '',
      recordUrl: '/maintenance',
      recordLabel: 'Open Fleet Maintenance',
    });
  }

  // 4. Finance & Payroll (FINANCE)
  const activeEmps = (employees || []).filter((e) => !e.deleted_at && !['terminated', 'abscond', 'left'].includes(String(e.active_status || e.employment_status || 'active').toLowerCase()));
  if (activeEmps.length > 0) {
    events.push({
      id: `payroll_${targetMonth}`,
      category: 'FINANCE',
      sourceModule: 'Payroll & Attendance',
      title: `Monthly Payroll Cycle (${activeEmps.length} Staff/Drivers)`,
      subtitle: 'Salary calculation & bank payout review',
      date: `${targetMonth}-05`,
      endDate: `${targetMonth}-05`,
      time: '11:00',
      priority: 'HIGH',
      recordUrl: '/payroll',
      recordLabel: 'Open Payroll',
    });
  }

  for (const loan of loanProfiles || []) {
    const startStr = loan.first_emi_date || loan.disbursal_date || loan.created;
    const day = startStr && /^\d{4}-\d{2}-\d{2}/.test(String(startStr)) ? String(startStr).slice(8, 10) : '10';
    events.push({
      id: `emi_${loan.id}_${targetMonth}`,
      category: 'FINANCE',
      sourceModule: 'Vehicle EMI',
      title: `EMI Due: ${loan.truck_number || loan.vehicle_number || loan.lender_name || 'Fleet Loan'}`,
      subtitle: loan.emi_amount ? `₹${Number(loan.emi_amount).toLocaleString('en-IN')} monthly installment` : 'Monthly vehicle loan installment',
      date: `${targetMonth}-${day}`,
      endDate: `${targetMonth}-${day}`,
      time: '10:30',
      priority: 'HIGH',
      truckNumber: loan.truck_number || '',
      recordUrl: '/analytics',
      recordLabel: 'Open Financial Analytics',
    });
  }

  // 5. Custom Reminders (CUSTOM)
  for (const t of customTasks || []) {
    events.push({
      id: `custom_${t.id}`,
      taskId: t.id,
      category: t.category || 'CUSTOM',
      sourceModule: 'Custom Reminder',
      title: t.title,
      subtitle: t.description || (t.truck_number ? `Truck ${t.truck_number}` : 'Operational reminder'),
      date: toDateKey(t.due_date),
      endDate: toDateKey(t.due_date),
      time: t.due_time || '09:00',
      priority: t.priority || 'MEDIUM',
      status: t.status || 'PENDING',
      truckNumber: t.truck_number || '',
      route: t.related_route || '',
      isCustomTask: true,
      recordUrl: '',
      recordLabel: '',
    });
  }

  events.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  const categoryCounts = { ALL: events.length, DISPATCHES: 0, EXPIRIES: 0, MAINTENANCE: 0, FINANCE: 0, CUSTOM: 0 };
  for (const ev of events) {
    if (categoryCounts[ev.category] !== undefined) categoryCounts[ev.category] += 1;
  }

  return { month: targetMonth, events, customTasks, categoryCounts };
}
