/**
 * fleetCustodyService.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Unified backend service for Fleet Custody, Compliance & Safety Registers:
 *   - 79. Digital Key Register (synced to company_assets category='keys')
 *   - 80. Fuel Card Register & Swipe/Recharge Ledger
 *   - 82. Vehicle Accident & Insurance Claim Register (synced to PB & Owner Rules)
 *   - 84. Vehicle Cleaning & Hygiene Register
 */

import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import getWorkforceDb from './supabaseWorkforceClient.js';
import * as auditService from './auditService.js';
import { createAsset, assignAsset, returnAsset } from './assetService.js';
import { evaluateEventTrigger } from './rulesEngineService.js';

function makeErr(message, status = 400, code = 'FLEET_CUSTODY_ERROR') {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

function requireDb() {
  const db = getWorkforceDb();
  if (!db.isConfigured()) throw makeErr('Supabase workforce DB is not configured.', 503, 'SUPABASE_NOT_CONFIGURED');
  return db;
}

// ============================================================================
// 79. DIGITAL KEY REGISTER
// ============================================================================

export async function listVehicleKeys({ truckNumber = '', status = 'all' } = {}) {
  const db = requireDb();
  const query = { select: '*', order: 'truck_number.asc,key_type.asc', limit: '400' };
  if (truckNumber) query.truck_number = `eq.${truckNumber}`;
  if (status && status !== 'all') query.status = `eq.${status}`;
  const keys = (await db.select('vehicle_keys', query)) || [];
  const events = (await db.select('vehicle_key_events', {
    select: '*',
    order: 'event_at.desc',
    limit: '100',
  }).catch(() => [])) || [];
  return { keys, recentEvents: events };
}

export async function registerVehicleKey(payload, actor = {}) {
  const db = requireDb();
  const truckNumber = String(payload.truck_number || '').trim().toUpperCase();
  if (!truckNumber) throw makeErr('Truck number is required for key registration.');

  const keyType = payload.key_type || 'ignition_main';
  const suffix = Date.now().toString(36).slice(-4).toUpperCase();
  const keyCode = String(payload.key_code || `KEY-${truckNumber.replace(/[^A-Z0-9]/g, '')}-${suffix}`).toUpperCase();

  // Also register in company_assets (`keys`) so Exit Checklist F&F deduction stays unified
  let companyAssetId = payload.company_asset_id || null;
  if (!companyAssetId) {
    try {
      const asset = await createAsset({
        asset_code: keyCode,
        category: 'keys',
        name: `${truckNumber} — ${keyType.replace(/_/g, ' ')}`,
        tag_or_key_ref: keyCode,
        assigned_truck_id: payload.truck_id || '',
        replacement_value: Number(payload.replacement_cost || 1500),
        purchase_cost: Number(payload.replacement_cost || 1500),
        condition: 'good',
        notes: payload.notes || `Registered in Digital Key Register for ${truckNumber}`,
      }, actor);
      companyAssetId = asset?.id || null;
    } catch (astErr) {
      logger.warn(`[VehicleKeys] company_assets mirror skipped: ${astErr.message}`);
    }
  }

  const row = {
    key_code: keyCode,
    company_asset_id: companyAssetId,
    truck_id: String(payload.truck_id || ''),
    truck_number: truckNumber,
    key_type: keyType,
    storage_location: payload.storage_location || 'yard_cabinet',
    custodian_type: payload.custodian_type || 'yard',
    custodian_id: String(payload.custodian_id || ''),
    custodian_name: payload.custodian_name || 'Yard Key Board',
    custodian_phone: payload.custodian_phone || '',
    replacement_cost: Number(payload.replacement_cost || 1500),
    status: payload.custodian_type === 'driver' || payload.custodian_type === 'staff' ? 'issued' : 'in_yard',
    issued_at: payload.custodian_id ? new Date().toISOString() : null,
    notes: payload.notes || '',
    created_by: actor.name || 'Admin',
  };

  const inserted = await db.insert('vehicle_keys', row);
  const created = inserted?.[0];

  if (created?.id) {
    await db.insert('vehicle_key_events', {
      vehicle_key_id: created.id,
      key_code: created.key_code,
      truck_number: created.truck_number,
      action: 'registered',
      from_custodian: '',
      to_custodian: created.custodian_name,
      to_custodian_id: created.custodian_id,
      remarks: payload.notes || 'Key added to Digital Key Register',
      actor_id: actor.id || '',
      actor_name: actor.name || 'Admin',
    }).catch(() => {});
  }

  auditService.ingestEvent({
    module: 'FLEET_KEYS',
    entity_type: 'vehicle_keys',
    entity_id: created?.id || keyCode,
    action: 'KEY_REGISTERED',
    outcome: 'SUCCESS',
    details: { keyCode, truckNumber, keyType },
  });

  return created;
}

export async function transitionVehicleKey(keyId, payload, actor = {}) {
  const db = requireDb();
  const rows = await db.select('vehicle_keys', { select: '*', id: `eq.${keyId}`, limit: '1' });
  const existing = rows?.[0];
  if (!existing) throw makeErr('Vehicle key not found.', 404);

  const action = String(payload.action || '').trim();
  const nowIso = new Date().toISOString();
  const prevCustodian = existing.custodian_name || existing.storage_location;

  let patch = {};
  if (action === 'issued' || action === 'transferred') {
    if (!payload.custodian_name && !payload.custodian_id) {
      throw makeErr('Target custodian is required when issuing or transferring keys.');
    }
    patch = {
      status: 'issued',
      storage_location: 'driver_custody',
      custodian_type: payload.custodian_type || 'driver',
      custodian_id: String(payload.custodian_id || ''),
      custodian_name: String(payload.custodian_name || ''),
      custodian_phone: String(payload.custodian_phone || ''),
      issued_at: nowIso,
      expected_return_at: payload.expected_return_at || null,
    };
    if (existing.company_asset_id && payload.custodian_id) {
      await assignAsset(existing.company_asset_id, {
        pb_employee_id: payload.custodian_id,
        assigned_truck_id: existing.truck_id,
        remarks: `Key ${existing.key_code} (${existing.truck_number}) ${action}`,
      }, actor).catch(() => {});
    }
  } else if (action === 'returned') {
    patch = {
      status: 'in_yard',
      storage_location: payload.storage_location || 'yard_cabinet',
      custodian_type: 'yard',
      custodian_id: '',
      custodian_name: payload.storage_location === 'office_safe' ? 'Office Safe Vault' : 'Yard Key Board',
      custodian_phone: '',
      expected_return_at: null,
    };
    if (existing.company_asset_id) {
      await returnAsset(existing.company_asset_id, {
        condition: 'good',
        remarks: payload.remarks || `Returned to ${patch.custodian_name}`,
      }, actor).catch(() => {});
    }
  } else if (action === 'workshop_hold') {
    patch = {
      status: 'in_workshop',
      storage_location: 'workshop',
      custodian_type: 'workshop',
      custodian_id: '',
      custodian_name: payload.custodian_name || 'Workshop Supervisor',
    };
  } else if (action === 'reported_lost') {
    patch = {
      status: 'lost',
      storage_location: 'lost',
      custodian_type: 'lost',
    };
  } else {
    throw makeErr(`Unsupported key action "${action}".`);
  }

  const updated = await db.update('vehicle_keys', { id: `eq.${keyId}` }, patch);
  const keyRow = updated?.[0] || existing;

  await db.insert('vehicle_key_events', {
    vehicle_key_id: keyId,
    key_code: existing.key_code,
    truck_number: existing.truck_number,
    action,
    from_custodian: prevCustodian,
    to_custodian: patch.custodian_name || '',
    to_custodian_id: patch.custodian_id || '',
    odometer_reading: payload.odometer_reading ? Number(payload.odometer_reading) : null,
    remarks: payload.remarks || '',
    actor_id: actor.id || '',
    actor_name: actor.name || 'Admin',
  }).catch(() => {});

  auditService.ingestEvent({
    module: 'FLEET_KEYS',
    entity_type: 'vehicle_keys',
    entity_id: keyId,
    action: `KEY_${action.toUpperCase()}`,
    outcome: action === 'reported_lost' ? 'WARNING' : 'SUCCESS',
    severity: action === 'reported_lost' ? 'HIGH' : 'INFO',
    details: { keyCode: existing.key_code, truckNumber: existing.truck_number, from: prevCustodian, to: patch.custodian_name },
  });

  return keyRow;
}

// ============================================================================
// 80. FUEL CARD REGISTER
// ============================================================================

export async function listFuelCards() {
  const db = requireDb();
  const [cards, txns] = await Promise.all([
    db.select('fuel_cards', { select: '*', order: 'assigned_truck_number.asc,created_at.desc', limit: '300' }),
    db.select('fuel_card_transactions', { select: '*', order: 'txn_at.desc', limit: '250' }),
  ]);
  return { cards: cards || [], transactions: txns || [] };
}

export async function createFuelCard(payload, actor = {}) {
  const db = requireDb();
  const rawDigits = String(payload.card_number || payload.card_last4 || '').replace(/\D/g, '');
  const last4 = rawDigits.slice(-4);
  if (last4.length !== 4) throw makeErr('Valid last 4 digits of Fuel Card are required.');

  const masked = `**** **** **** ${last4}`;
  const inserted = await db.insert('fuel_cards', {
    card_number_masked: masked,
    card_last4: last4,
    issuer: String(payload.issuer || 'IOCL XTRAPOWER').trim(),
    card_account_id: String(payload.card_account_id || '').trim(),
    assigned_truck_id: String(payload.assigned_truck_id || ''),
    assigned_truck_number: String(payload.assigned_truck_number || '').trim().toUpperCase(),
    custodian_employee_id: String(payload.custodian_employee_id || ''),
    custodian_name: String(payload.custodian_name || ''),
    pin_custodian_name: String(payload.pin_custodian_name || actor.name || 'Fleet Manager'),
    monthly_limit: Number(payload.monthly_limit || 150000),
    daily_limit: Number(payload.daily_limit || 25000),
    current_balance: Number(payload.current_balance || 0),
    expiry_date: payload.expiry_date || null,
    status: payload.status || 'active',
    notes: payload.notes || '',
    created_by: actor.name || 'Admin',
  });
  return inserted?.[0];
}

export async function updateFuelCard(id, patch = {}, actor = {}) {
  const db = requireDb();
  const allowed = {};
  for (const k of ['assigned_truck_id', 'assigned_truck_number', 'custodian_employee_id', 'custodian_name', 'pin_custodian_name', 'monthly_limit', 'daily_limit', 'status', 'expiry_date', 'notes']) {
    if (patch[k] !== undefined) allowed[k] = patch[k];
  }
  const updated = await db.update('fuel_cards', { id: `eq.${id}` }, allowed);
  auditService.ingestEvent({
    module: 'FUEL_CARDS',
    entity_type: 'fuel_cards',
    entity_id: id,
    action: 'FUEL_CARD_UPDATED',
    outcome: 'SUCCESS',
    details: { patch: allowed, actor: actor.name || 'Admin' },
  });
  return updated?.[0] || null;
}

export async function recordFuelCardTransaction(cardId, payload, actor = {}) {
  const db = requireDb();
  const cards = await db.select('fuel_cards', { select: '*', id: `eq.${cardId}`, limit: '1' });
  const card = cards?.[0];
  if (!card) throw makeErr('Fuel card not found.', 404);

  const txnType = payload.txn_type || 'fuel_swipe';
  const amount = Number(payload.amount || 0);
  if (amount <= 0) throw makeErr('Amount must be greater than zero.');

  const currentBal = Number(card.current_balance || 0);
  const delta = ['recharge', 'cashback', 'reversal'].includes(txnType) ? amount : -amount;
  const newBalance = Math.max(0, Number((currentBal + delta).toFixed(2)));

  let flagStatus = 'ok';
  if (txnType === 'fuel_swipe' && amount > Number(card.daily_limit || 999999)) {
    flagStatus = 'limit_warning';
  }

  const inserted = await db.insert('fuel_card_transactions', {
    fuel_card_id: cardId,
    truck_id: payload.truck_id || card.assigned_truck_id || '',
    truck_number: payload.truck_number || card.assigned_truck_number || '',
    txn_type: txnType,
    amount,
    liters: payload.liters ? Number(payload.liters) : null,
    odometer_reading: payload.odometer_reading ? Number(payload.odometer_reading) : null,
    station_name: payload.station_name || '',
    pump_city: payload.pump_city || '',
    utr_or_slip_no: payload.utr_or_slip_no || '',
    receipt_url: payload.receipt_url || '',
    fuel_log_pb_id: payload.fuel_log_pb_id || '',
    flag_status: flagStatus,
    notes: payload.notes || '',
    txn_at: payload.txn_at || new Date().toISOString(),
    created_by: actor.name || 'Admin',
  });

  await db.update('fuel_cards', { id: `eq.${cardId}` }, { current_balance: newBalance });

  return { transaction: inserted?.[0], new_balance: newBalance };
}

// ============================================================================
// 82. VEHICLE ACCIDENT & INSURANCE CLAIM REGISTER
// ============================================================================

export async function listVehicleAccidents({ truckNumber = '', status = 'all' } = {}) {
  const db = requireDb();
  const query = { select: '*', order: 'accident_date.desc,created_at.desc', limit: '300' };
  if (truckNumber) query.truck_number = `eq.${truckNumber}`;
  if (status && status !== 'all') query.status = `eq.${status}`;
  return (await db.select('vehicle_accidents', query)) || [];
}

export async function createVehicleAccident(payload, actor = {}) {
  const db = requireDb();
  const truckNumber = String(payload.truck_number || '').trim().toUpperCase();
  if (!truckNumber || !payload.accident_date) {
    throw makeErr('Truck number and accident date are required.');
  }

  const year = String(payload.accident_date).slice(0, 4) || new Date().getFullYear();
  const code = `ACC-${year}-${Date.now().toString(36).slice(-4).toUpperCase()}`;

  // Mirror cleanly into PocketBase driver_accident_reports for legacy TCO/TruckManager reads
  let pbAccidentId = '';
  try {
    const pbRec = await pb.collection('driver_accident_reports').create({
      truck_id: payload.truck_id || '',
      employee_id: payload.driver_id || '',
      trip_id: payload.trip_id || '',
      accident_date: `${String(payload.accident_date).slice(0, 10)} 12:00:00.000Z`,
      description: payload.description || `${payload.severity || 'minor'} incident at ${payload.location_text || ''}`,
      damage_cost: Number(payload.actual_workshop_invoice || payload.estimated_repair_cost || 0),
      settlement_type: payload.driver_liability_mode || 'company_borne',
      fined_to_employee: payload.driver_liability_mode === 'driver_salary_deduction',
      image_urls: Array.isArray(payload.spot_photos_json) ? payload.spot_photos_json : [],
    }, { $autoCancel: false });
    pbAccidentId = pbRec?.id || '';
  } catch (pbErr) {
    logger.warn(`[VehicleAccidents] PocketBase mirror skipped: ${pbErr.message}`);
  }

  const row = {
    accident_code: code,
    pb_accident_id: pbAccidentId,
    truck_id: String(payload.truck_id || ''),
    truck_number: truckNumber,
    driver_id: String(payload.driver_id || ''),
    driver_name: String(payload.driver_name || ''),
    driver_phone: String(payload.driver_phone || ''),
    trip_id: String(payload.trip_id || ''),
    accident_date: String(payload.accident_date).slice(0, 10),
    location_text: String(payload.location_text || ''),
    severity: payload.severity || 'minor',
    description: String(payload.description || ''),
    third_party_involved: Boolean(payload.third_party_involved),
    third_party_details: String(payload.third_party_details || ''),
    police_fir_number: String(payload.police_fir_number || ''),
    police_station: String(payload.police_station || ''),
    spot_photos_json: Array.isArray(payload.spot_photos_json) ? payload.spot_photos_json : [],
    estimated_repair_cost: Number(payload.estimated_repair_cost || 0),
    actual_workshop_invoice: Number(payload.actual_workshop_invoice || 0),
    workshop_name: String(payload.workshop_name || ''),
    insurer_name: String(payload.insurer_name || ''),
    claim_number: String(payload.claim_number || ''),
    surveyor_name: String(payload.surveyor_name || ''),
    surveyor_phone: String(payload.surveyor_phone || ''),
    claim_status: payload.claim_status || 'not_claimed',
    insurance_approved_amount: Number(payload.insurance_approved_amount || 0),
    insurance_settled_amount: Number(payload.insurance_settled_amount || 0),
    driver_liability_mode: payload.driver_liability_mode || 'company_borne',
    driver_deduction_amount: Number(payload.driver_deduction_amount || 0),
    payroll_recovered_amount: Number(payload.payroll_recovered_amount || 0),
    downtime_start: payload.downtime_start || payload.accident_date,
    downtime_end: payload.downtime_end || null,
    status: payload.status || 'open',
    created_by: actor.name || 'Operations',
  };

  const inserted = await db.insert('vehicle_accidents', row);
  const created = inserted?.[0];

  // Trigger Rule 04 immediate escalation/task when severity is moderate/major/total_loss
  await evaluateEventTrigger('accident.reported', {
    entity_type: 'vehicle_accidents',
    entity_id: created?.id || code,
    entity_label: `${code} (${truckNumber})`,
    truck_id: row.truck_id,
    truck_number: truckNumber,
    severity: row.severity,
    dedup_token: code,
  }).catch(() => {});

  auditService.ingestEvent({
    module: 'FLEET_ACCIDENTS',
    entity_type: 'vehicle_accidents',
    entity_id: created?.id || code,
    action: 'ACCIDENT_LOGGED',
    outcome: 'WARNING',
    severity: row.severity === 'minor' ? 'MEDIUM' : 'HIGH',
    details: { code, truckNumber, severity: row.severity, repairEst: row.estimated_repair_cost },
  });

  return created;
}

export async function updateVehicleAccident(id, patch = {}, actor = {}) {
  const db = requireDb();
  const allowedFields = [
    'severity', 'description', 'location_text', 'third_party_involved', 'third_party_details',
    'police_fir_number', 'police_station', 'estimated_repair_cost', 'actual_workshop_invoice',
    'workshop_name', 'insurer_name', 'claim_number', 'surveyor_name', 'surveyor_phone',
    'claim_status', 'insurance_approved_amount', 'insurance_settled_amount',
    'driver_liability_mode', 'driver_deduction_amount', 'payroll_recovered_amount',
    'downtime_start', 'downtime_end', 'status',
  ];
  const allowed = {};
  for (const f of allowedFields) {
    if (patch[f] !== undefined) allowed[f] = patch[f];
  }
  const updated = await db.update('vehicle_accidents', { id: `eq.${id}` }, allowed);
  const row = updated?.[0];
  if (row?.pb_accident_id) {
    await pb.collection('driver_accident_reports').update(row.pb_accident_id, {
      damage_cost: Number(row.actual_workshop_invoice || row.estimated_repair_cost || 0),
      description: row.description,
    }, { $autoCancel: false }).catch(() => {});
  }
  auditService.ingestEvent({
    module: 'FLEET_ACCIDENTS',
    entity_type: 'vehicle_accidents',
    entity_id: id,
    action: 'ACCIDENT_UPDATED',
    outcome: 'SUCCESS',
    details: { patch: allowed, actor: actor.name || 'Admin' },
  });
  return row;
}

// ============================================================================
// 84. VEHICLE CLEANING REGISTER
// ============================================================================

export async function listCleaningRegister() {
  const db = requireDb();
  const [schedules, logs] = await Promise.all([
    db.select('vehicle_cleaning_schedules', { select: '*', order: 'next_due_at.asc.nullsfirst', limit: '300' }),
    db.select('vehicle_cleaning_logs', { select: '*', order: 'cleaned_at.desc', limit: '250' }),
  ]);
  return { schedules: schedules || [], logs: logs || [] };
}

export async function recordVehicleCleaning(payload, actor = {}) {
  const db = requireDb();
  const truckNumber = String(payload.truck_number || '').trim().toUpperCase();
  if (!truckNumber) throw makeErr('Truck number is required.');

  const cleanedAt = payload.cleaned_at ? new Date(payload.cleaned_at).toISOString() : new Date().toISOString();
  const intervalDays = Math.max(1, Number(payload.interval_days || 15));
  const intervalTrips = Math.max(1, Number(payload.interval_trips || 3));
  const nextDue = new Date(new Date(cleanedAt).getTime() + intervalDays * 86400000).toISOString();

  const inserted = await db.insert('vehicle_cleaning_logs', {
    truck_id: String(payload.truck_id || ''),
    truck_number: truckNumber,
    cleaning_type: payload.cleaning_type || 'exterior_wash',
    cleaned_at: cleanedAt,
    vendor_or_staff_name: String(payload.vendor_or_staff_name || actor.name || 'Yard Wash Team'),
    cost: Number(payload.cost || 0),
    checklist_json: payload.checklist_json || {
      cabin_sanitized: true,
      cargo_bed_swept: true,
      windshield_clean: true,
      number_plate_visible: true,
    },
    before_photo_url: String(payload.before_photo_url || ''),
    after_photo_url: String(payload.after_photo_url || ''),
    verified_by: actor.name || 'Supervisor',
    notes: String(payload.notes || ''),
  });

  await db.upsert('vehicle_cleaning_schedules', {
    truck_id: String(payload.truck_id || truckNumber),
    truck_number: truckNumber,
    interval_days: intervalDays,
    interval_trips: intervalTrips,
    last_cleaned_at: cleanedAt,
    last_cleaning_type: payload.cleaning_type || 'exterior_wash',
    trips_since_clean: 0,
    next_due_at: nextDue,
    preferred_vendor: payload.vendor_or_staff_name || '',
  }, 'truck_number');

  // Auto-complete any open cleaning task for this vehicle
  await db.update('ops_tasks_ledger', {
    rule_code: 'eq.RULE-02-CLEANING-OVERDUE',
    entity_label: `eq.${truckNumber}`,
    status: 'not.in.(Completed,Cancelled)',
  }, {
    status: 'Completed',
    completed_at: new Date().toISOString(),
  }).catch(() => {});

  return inserted?.[0];
}

export async function updateCleaningScheduleConfig(payload) {
  const db = requireDb();
  const truckNumber = String(payload.truck_number || '').trim().toUpperCase();
  if (!truckNumber) throw makeErr('Truck number is required.');
  const rows = await db.upsert('vehicle_cleaning_schedules', {
    truck_id: String(payload.truck_id || truckNumber),
    truck_number: truckNumber,
    interval_days: Math.max(1, Number(payload.interval_days || 15)),
    interval_trips: Math.max(1, Number(payload.interval_trips || 3)),
    preferred_vendor: String(payload.preferred_vendor || ''),
  }, 'truck_number');
  return rows?.[0];
}
