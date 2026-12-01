import getWorkforceDb from './supabaseWorkforceClient.js';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';

export const ASSET_CATEGORIES = [
  { id: 'laptop', label: 'Laptop / Computer' },
  { id: 'phone', label: 'Mobile Phone / Tablet' },
  { id: 'sim_card', label: 'Company SIM Card' },
  { id: 'uniform', label: 'Uniform & Safety Gear' },
  { id: 'keys', label: 'Vehicle / Cabin / Warehouse Keys' },
  { id: 'fastag_device', label: 'FASTag Device / Card' },
  { id: 'equipment', label: 'Equipment / Tools / Stepney' },
  { id: 'id_card', label: 'ID Card / Access Badge' },
  { id: 'other', label: 'Other Company Asset' },
];

const VALID_CATEGORIES = new Set(ASSET_CATEGORIES.map((c) => c.id));
const VALID_CONDITIONS = new Set(['new', 'good', 'fair', 'damaged', 'lost']);

function makeErr(message, status = 400, code = 'ASSET_ERROR') {
  const e = new Error(message);
  e.status = status;
  e.code = code;
  return e;
}

function requireDb() {
  const db = getWorkforceDb();
  if (!db.isConfigured()) {
    throw makeErr('Supabase workforce database is not configured.', 503, 'SUPABASE_NOT_CONFIGURED');
  }
  return db;
}

async function generateNextAssetCode(db) {
  const rows = await db.select('company_assets', {
    select: 'asset_code',
    order: 'created_at.desc',
    limit: '50',
  }).catch(() => []);
  let maxNum = 1000;
  for (const r of rows || []) {
    const m = String(r.asset_code || '').match(/(\d+)$/);
    if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
  }
  return `JBC-AST-${maxNum + 1}`;
}

export async function resolveEmployeeBrief(pbEmployeeId) {
  if (!pbEmployeeId) return null;
  try {
    const emp = await pb.collection('employees').getOne(pbEmployeeId, { $autoCancel: false });
    if (emp) {
      return {
        pbEmployeeId: emp.id,
        name: emp.name || emp.full_name || 'Employee',
        department: emp.department || emp.employee_type || 'Staff',
        truckId: emp.assigned_truck || '',
      };
    }
  } catch (_) {}

  try {
    const db = getWorkforceDb();
    if (db.isConfigured()) {
      const sbRows = await db.select('employees', {
        or: `(id.eq.${pbEmployeeId},pb_employee_id.eq.${pbEmployeeId})`,
        limit: '1',
      });
      if (sbRows?.[0]) {
        return {
          pbEmployeeId: sbRows[0].pb_employee_id || sbRows[0].id,
          sbEmployeeId: sbRows[0].id,
          name: sbRows[0].name || 'Employee',
          department: sbRows[0].department || 'Staff',
          truckId: '',
        };
      }
    }
  } catch (_) {}

  return null;
}

export async function listAssets({ category, status, employeeId, search } = {}) {
  const db = requireDb();
  const query = { select: '*', order: 'updated_at.desc', limit: '500' };
  if (category && category !== 'all') query.category = `eq.${category}`;
  if (status && status !== 'all') query.status = `eq.${status}`;
  if (employeeId) query.assigned_pb_employee_id = `eq.${employeeId}`;

  let rows = await db.select('company_assets', query);
  if (!Array.isArray(rows)) rows = [];

  if (search) {
    const q = String(search).toLowerCase().trim();
    rows = rows.filter((r) =>
      [r.asset_code, r.name, r.brand_model, r.serial_or_imei, r.sim_number, r.tag_or_key_ref, r.assigned_employee_name]
        .some((v) => String(v || '').toLowerCase().includes(q))
    );
  }

  const all = await db.select('company_assets', { select: 'status,condition,replacement_value,purchase_cost' }).catch(() => rows);
  const summary = {
    total: all.length,
    assigned: all.filter((x) => x.status === 'assigned').length,
    available: all.filter((x) => x.status === 'available').length,
    damagedOrLost: all.filter((x) => x.status === 'lost' || x.condition === 'damaged' || x.condition === 'lost').length,
    assignedValue: all
      .filter((x) => x.status === 'assigned')
      .reduce((s, x) => s + Number(x.replacement_value || x.purchase_cost || 0), 0),
    totalValue: all.reduce((s, x) => s + Number(x.replacement_value || x.purchase_cost || 0), 0),
  };

  return { assets: rows, summary };
}

export async function getEmployeeAssets(pbEmployeeId) {
  if (!pbEmployeeId) return [];
  const db = getWorkforceDb();
  if (!db.isConfigured()) return [];
  try {
    const rows = await db.select('company_assets', {
      assigned_pb_employee_id: `eq.${pbEmployeeId}`,
      status: 'eq.assigned',
      order: 'assigned_at.desc',
      select: '*',
    });
    return Array.isArray(rows) ? rows : [];
  } catch (err) {
    if (err.code === '42P01' || String(err.message).includes('does not exist')) {
      return [];
    }
    throw err;
  }
}

export async function createAsset(payload, actor = {}) {
  const db = requireDb();
  const category = String(payload.category || '').trim().toLowerCase();
  if (!VALID_CATEGORIES.has(category)) {
    throw makeErr(`Invalid asset category "${payload.category}".`);
  }
  const name = String(payload.name || '').trim();
  if (!name) throw makeErr('Asset name is required.');

  const replacementValue = Number(payload.replacement_value ?? payload.asset_value ?? payload.purchase_cost ?? 0);
  if (!Number.isFinite(replacementValue) || replacementValue <= 0) {
    throw makeErr('Asset value (replacement value in ₹) must be greater than 0.');
  }

  const purchaseCost = Number(payload.purchase_cost ?? replacementValue) || replacementValue;
  const condition = VALID_CONDITIONS.has(payload.condition) ? payload.condition : 'new';
  const assetCode = String(payload.asset_code || '').trim() || (await generateNextAssetCode(db));

  // Optionally assign immediately on creation
  const assignEmpId = String(payload.assigned_pb_employee_id || payload.employee_id || '').trim();
  let empBrief = null;
  if (assignEmpId) {
    empBrief = await resolveEmployeeBrief(assignEmpId);
    if (!empBrief) throw makeErr('Selected employee was not found.', 404);
  }

  const nowIso = new Date().toISOString();
  const [created] = await db.insert('company_assets', {
    asset_code: assetCode,
    category,
    name,
    brand_model: String(payload.brand_model || '').trim(),
    serial_or_imei: String(payload.serial_or_imei || '').trim(),
    sim_number: String(payload.sim_number || '').trim(),
    tag_or_key_ref: String(payload.tag_or_key_ref || '').trim(),
    purchase_date: payload.purchase_date || null,
    purchase_cost: purchaseCost,
    replacement_value: replacementValue,
    condition,
    status: empBrief ? 'assigned' : 'available',
    assigned_pb_employee_id: empBrief ? empBrief.pbEmployeeId : '',
    assigned_supabase_employee_id: empBrief?.sbEmployeeId || null,
    assigned_employee_name: empBrief ? empBrief.name : '',
    assigned_department: empBrief ? empBrief.department : '',
    assigned_truck_id: payload.assigned_truck_id || empBrief?.truckId || '',
    assigned_at: empBrief ? nowIso : null,
    expected_return_date: payload.expected_return_date || null,
    notes: String(payload.notes || '').trim(),
    created_by: actor.name || actor.email || 'Admin',
    created_at: nowIso,
    updated_at: nowIso,
  });

  await db.insert('asset_assignments', {
    asset_id: created.id,
    asset_code: created.asset_code,
    asset_name: created.name,
    action: empBrief ? 'issued' : 'created',
    pb_employee_id: empBrief ? empBrief.pbEmployeeId : '',
    employee_name: empBrief ? empBrief.name : '',
    asset_value_at_action: replacementValue,
    recovery_deducted: 0,
    condition_at_action: condition,
    remarks: empBrief ? `Added & issued to ${empBrief.name} (Value ₹${replacementValue})` : `Registered in stock (Value ₹${replacementValue})`,
    actor_id: actor.id || '',
    actor_name: actor.name || 'Admin',
    action_at: nowIso,
  });

  return created;
}

export async function assignAsset(assetId, payload, actor = {}) {
  const db = requireDb();
  const rows = await db.select('company_assets', { id: `eq.${assetId}`, limit: '1' });
  const asset = rows?.[0];
  if (!asset) throw makeErr('Asset not found.', 404);

  const empId = String(payload.employee_id || payload.pb_employee_id || '').trim();
  if (!empId) throw makeErr('employee_id is required to assign an asset.');

  const empBrief = await resolveEmployeeBrief(empId);
  if (!empBrief) throw makeErr('Employee not found.', 404);

  // Per requirement: asset value MUST be present while giving!
  const rawVal = payload.asset_value ?? payload.replacement_value ?? asset.replacement_value ?? asset.purchase_cost;
  const assetValue = Number(rawVal || 0);
  if (!Number.isFinite(assetValue) || assetValue <= 0) {
    throw makeErr('Asset value (₹) is required and must be greater than 0 before issuing to an employee.');
  }

  const condition = VALID_CONDITIONS.has(payload.condition) ? payload.condition : (asset.condition || 'good');
  const nowIso = new Date().toISOString();
  const isTransfer = asset.status === 'assigned' && asset.assigned_pb_employee_id && asset.assigned_pb_employee_id !== empBrief.pbEmployeeId;

  const [updated] = await db.update('company_assets', { id: `eq.${assetId}` }, {
    status: 'assigned',
    condition,
    replacement_value: assetValue,
    assigned_pb_employee_id: empBrief.pbEmployeeId,
    assigned_supabase_employee_id: empBrief.sbEmployeeId || null,
    assigned_employee_name: empBrief.name,
    assigned_department: empBrief.department,
    assigned_truck_id: payload.assigned_truck_id || empBrief.truckId || '',
    assigned_at: nowIso,
    expected_return_date: payload.expected_return_date || null,
    notes: payload.notes !== undefined ? String(payload.notes).trim() : asset.notes,
    updated_at: nowIso,
  });

  await db.insert('asset_assignments', {
    asset_id: asset.id,
    asset_code: asset.asset_code,
    asset_name: asset.name,
    action: isTransfer ? 'transferred' : 'issued',
    pb_employee_id: empBrief.pbEmployeeId,
    employee_name: empBrief.name,
    asset_value_at_action: assetValue,
    recovery_deducted: 0,
    condition_at_action: condition,
    remarks: String(payload.remarks || (isTransfer ? `Transferred from ${asset.assigned_employee_name} to ${empBrief.name}` : `Issued to ${empBrief.name}`)).trim(),
    actor_id: actor.id || '',
    actor_name: actor.name || 'Admin',
    action_at: nowIso,
  });

  return updated;
}

export async function returnAsset(assetId, payload = {}, actor = {}) {
  const db = requireDb();
  const rows = await db.select('company_assets', { id: `eq.${assetId}`, limit: '1' });
  const asset = rows?.[0];
  if (!asset) throw makeErr('Asset not found.', 404);

  const condition = VALID_CONDITIONS.has(payload.condition) ? payload.condition : 'good';
  const recoveryAmount = Math.max(0, Number(payload.recovery_amount || 0));
  const outcomeStatus = payload.mark_lost || condition === 'lost'
    ? 'lost'
    : (condition === 'damaged' && payload.send_for_repair ? 'under_repair' : 'available');

  const actionName = payload.from_exit
    ? (recoveryAmount > 0 || outcomeStatus === 'lost' ? 'unreturned_deducted' : 'returned')
    : (outcomeStatus === 'lost' ? 'marked_lost' : condition === 'damaged' ? 'marked_damaged' : 'returned');

  const prevEmpId = asset.assigned_pb_employee_id || '';
  const prevEmpName = asset.assigned_employee_name || '';
  const nowIso = new Date().toISOString();

  const [updated] = await db.update('company_assets', { id: `eq.${assetId}` }, {
    status: outcomeStatus,
    condition,
    assigned_pb_employee_id: '',
    assigned_supabase_employee_id: null,
    assigned_employee_name: '',
    assigned_department: '',
    assigned_truck_id: '',
    assigned_at: null,
    expected_return_date: null,
    updated_at: nowIso,
  });

  await db.insert('asset_assignments', {
    asset_id: asset.id,
    asset_code: asset.asset_code,
    asset_name: asset.name,
    action: actionName,
    pb_employee_id: prevEmpId,
    employee_name: prevEmpName,
    asset_value_at_action: Number(asset.replacement_value || asset.purchase_cost || 0),
    recovery_deducted: recoveryAmount,
    condition_at_action: condition,
    remarks: String(payload.remarks || `Returned from ${prevEmpName || 'employee'} (${condition})`).trim(),
    actor_id: actor.id || '',
    actor_name: actor.name || 'Admin',
    action_at: nowIso,
  });

  return updated;
}

export async function updateAsset(assetId, payload = {}) {
  const db = requireDb();
  const patch = { updated_at: new Date().toISOString() };
  const allowed = [
    'name', 'brand_model', 'serial_or_imei', 'sim_number', 'tag_or_key_ref',
    'purchase_date', 'purchase_cost', 'replacement_value', 'condition', 'status', 'notes',
  ];
  for (const key of allowed) {
    if (payload[key] !== undefined) patch[key] = payload[key];
  }
  if (patch.replacement_value !== undefined && Number(patch.replacement_value) <= 0) {
    throw makeErr('Asset value (replacement_value) must be greater than 0.');
  }
  const [updated] = await db.update('company_assets', { id: `eq.${assetId}` }, patch);
  if (!updated) throw makeErr('Asset not found.', 404);
  return updated;
}

export async function getAssetHistory(assetId = null) {
  const db = requireDb();
  const query = { select: '*', order: 'action_at.desc', limit: '200' };
  if (assetId) query.asset_id = `eq.${assetId}`;
  return db.select('asset_assignments', query);
}
