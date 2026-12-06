import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import { ingestEvent } from './auditService.js';

export const BSVI_PM_TEMPLATES = [
  {
    template_key: 'CHASSIS_GREASING_AIR_FILTER',
    title: 'Chassis Greasing & Air Filter Blow-Out',
    interval_km: 10000,
    interval_days: 30,
  },
  {
    template_key: 'BSVI_ENGINE_OIL_FILTERS',
    title: 'BS-VI Engine Oil, Oil Filter & Fuel/Water Separator',
    interval_km: 30000,
    interval_days: 180,
  },
  {
    template_key: 'BRAKE_LINER_HUB_ALIGNMENT',
    title: 'Brake Liner, Hub Greasing & Wheel Alignment',
    interval_km: 40000,
    interval_days: 180,
  },
  {
    template_key: 'GEARBOX_DIFF_DEF_DPF',
    title: 'Gearbox & Differential Oil + DEF/DPF Check',
    interval_km: 60000,
    interval_days: 365,
  },
];

function getSqliteDbPath() {
  const candidates = [
    global.dbFilePath,
    path.resolve(process.cwd(), 'apps/pocketbase/pb_data/data.db'),
    path.resolve(process.cwd(), 'pb_data/data.db'),
    '/opt/render/project/src/apps/pocketbase/pb_data/data.db',
  ];
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

async function openDb() {
  const dbPath = getSqliteDbPath();
  if (!dbPath) return null;
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS pm_schedules (
      id TEXT PRIMARY KEY,
      truck_id TEXT NOT NULL,
      template_key TEXT NOT NULL,
      title TEXT NOT NULL,
      interval_km INTEGER NOT NULL,
      interval_days INTEGER NOT NULL,
      last_service_km INTEGER NOT NULL DEFAULT 0,
      last_service_date TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT,
      updated_at TEXT,
      UNIQUE (truck_id, template_key)
    );
  `);
  for (const col of [
    "ALTER TABLE trucks ADD COLUMN operational_status TEXT DEFAULT 'AVAILABLE'",
    'ALTER TABLE workshop_job_cards ADD COLUMN pushed_to_expense INTEGER DEFAULT 0',
    "ALTER TABLE workshop_job_cards ADD COLUMN expense_id TEXT DEFAULT ''",
    "ALTER TABLE workshop_job_cards ADD COLUMN inventory_parts_json TEXT DEFAULT '[]'",
    'ALTER TABLE workshop_job_cards ADD COLUMN stock_deducted INTEGER DEFAULT 0',
    "ALTER TABLE workshop_job_cards ADD COLUMN pm_schedule_id TEXT DEFAULT ''",
  ]) {
    try { db.exec(col + ';'); } catch (_) {}
  }
  return db;
}

export async function getPmSchedules(truckId = null) {
  const db = await openDb();
  if (!db) return [];
  try {
    const trucks = truckId
      ? db.prepare('SELECT id, truck_number, base_odometer FROM trucks WHERE id = ?').all(truckId)
      : db.prepare('SELECT id, truck_number, base_odometer FROM trucks').all();
    const today = new Date().toISOString().split('T')[0];
    const nowIso = new Date().toISOString();
    const insertStmt = db.prepare(`
      INSERT OR IGNORE INTO pm_schedules (id, truck_id, template_key, title, interval_km, interval_days, last_service_km, last_service_date, active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);
    for (const trk of trucks) {
      for (const tpl of BSVI_PM_TEMPLATES) {
        insertStmt.run(
          crypto.randomUUID(),
          trk.id,
          tpl.template_key,
          tpl.title,
          tpl.interval_km,
          tpl.interval_days,
          Math.round(Number(trk.base_odometer) || 0),
          today,
          nowIso,
          nowIso
        );
      }
    }
    return truckId
      ? db.prepare('SELECT * FROM pm_schedules WHERE truck_id = ? AND active = 1 ORDER BY interval_km ASC').all(truckId)
      : db.prepare('SELECT * FROM pm_schedules WHERE active = 1 ORDER BY truck_id, interval_km ASC').all();
  } finally {
    try { db.close(); } catch (_) {}
  }
}

export async function syncTruckWorkshopStatus(truckId = null) {
  const db = await openDb();
  if (!db) return { updated: 0 };
  try {
    const trucks = truckId
      ? db.prepare('SELECT id, truck_number FROM trucks WHERE id = ?').all(truckId)
      : db.prepare('SELECT id, truck_number FROM trucks').all();
    let updated = 0;
    for (const trk of trucks) {
      const openJc = db
        .prepare(
          `SELECT id FROM workshop_job_cards
           WHERE (truck_id = ? OR truck_number = ?)
             AND UPPER(COALESCE(status, 'Created')) NOT IN ('CLOSED', 'VOIDED', 'CANCELLED')
           LIMIT 1`
        )
        .get(trk.id, trk.truck_number || '');
      const critProb = db
        .prepare(
          `SELECT id FROM maintenance_problems
           WHERE (truck_id = ? OR truck_number = ?)
             AND UPPER(COALESCE(severity, '')) = 'CRITICAL'
             AND UPPER(COALESCE(status, 'Open')) NOT IN ('RESOLVED', 'CLOSED')
           LIMIT 1`
        )
        .get(trk.id, trk.truck_number || '');
      const nextStatus = openJc || critProb ? 'IN_WORKSHOP' : 'AVAILABLE';
      db.prepare('UPDATE trucks SET operational_status = ? WHERE id = ?').run(nextStatus, trk.id);
      updated++;
    }
    return { updated };
  } finally {
    try { db.close(); } catch (_) {}
  }
}

export async function closeJobCardAndSyncStock(jobCardId, { currentOdometer = null, actor = {} } = {}) {
  const db = await openDb();
  if (!db) throw new Error('Database unavailable');
  try {
    const jc = db.prepare('SELECT * FROM workshop_job_cards WHERE id = ?').get(jobCardId);
    if (!jc) {
      const err = new Error('Job Card not found');
      err.statusCode = 404;
      throw err;
    }

    let parts = [];
    try {
      parts = typeof jc.inventory_parts_json === 'string'
        ? JSON.parse(jc.inventory_parts_json || '[]')
        : Array.isArray(jc.inventory_parts_json) ? jc.inventory_parts_json : [];
    } catch (_) {}

    db.exec('BEGIN IMMEDIATE');
    try {
      // Atomic stock decrement if not already deducted
      if (!jc.stock_deducted && Array.isArray(parts) && parts.length > 0) {
        for (const p of parts) {
          const itemId = p.inventory_item_id || p.id;
          const qty = Math.max(0, Number(p.qty || p.quantity || 0));
          if (itemId && qty > 0) {
            db.prepare(
              'UPDATE inventory_items SET current_stock = MAX(0, COALESCE(current_stock, 0) - ?) WHERE id = ?'
            ).run(qty, itemId);
          }
        }
      }

      db.prepare("UPDATE workshop_job_cards SET status = 'Closed', stock_deducted = 1, updated = ? WHERE id = ?")
        .run(new Date().toISOString(), jobCardId);

      // Reset linked PM schedule baseline if present
      if (jc.pm_schedule_id) {
        const odo = Number(currentOdometer || jc.odometer_reading || 0);
        const today = new Date().toISOString().split('T')[0];
        db.prepare('UPDATE pm_schedules SET last_service_km = ?, last_service_date = ?, updated_at = ? WHERE id = ?')
          .run(odo, today, new Date().toISOString(), jc.pm_schedule_id);
      }

      db.exec('COMMIT');
    } catch (txErr) {
      db.exec('ROLLBACK');
      throw txErr;
    }

    await syncTruckWorkshopStatus(jc.truck_id);
    ingestEvent({
      module: 'FLEET',
      entity_type: 'WORKSHOP_JOB_CARD',
      entity_id: jobCardId,
      action: 'CLOSE_JOB_CARD',
      outcome: 'SUCCESS',
      details: `Closed Job Card ${jc.job_card_number || jobCardId} & synced inventory stock`,
      actor: { id: actor?.id || 'system', name: actor?.name || 'System', tenant_id: 'JBC_MAIN' },
    });

    return db.prepare('SELECT * FROM workshop_job_cards WHERE id = ?').get(jobCardId);
  } finally {
    try { db.close(); } catch (_) {}
  }
}

export async function voidJobCardAndRestoreStock(jobCardId, { actor = {} } = {}) {
  const db = await openDb();
  if (!db) throw new Error('Database unavailable');
  try {
    const jc = db.prepare('SELECT * FROM workshop_job_cards WHERE id = ?').get(jobCardId);
    if (!jc) {
      const err = new Error('Job Card not found');
      err.statusCode = 404;
      throw err;
    }

    let parts = [];
    try {
      parts = typeof jc.inventory_parts_json === 'string'
        ? JSON.parse(jc.inventory_parts_json || '[]')
        : Array.isArray(jc.inventory_parts_json) ? jc.inventory_parts_json : [];
    } catch (_) {}

    db.exec('BEGIN IMMEDIATE');
    try {
      if (jc.stock_deducted && Array.isArray(parts) && parts.length > 0) {
        for (const p of parts) {
          const itemId = p.inventory_item_id || p.id;
          const qty = Math.max(0, Number(p.qty || p.quantity || 0));
          if (itemId && qty > 0) {
            db.prepare('UPDATE inventory_items SET current_stock = COALESCE(current_stock, 0) + ? WHERE id = ?')
              .run(qty, itemId);
          }
        }
      }
      db.prepare("UPDATE workshop_job_cards SET status = 'Voided', stock_deducted = 0, updated = ? WHERE id = ?")
        .run(new Date().toISOString(), jobCardId);
      db.exec('COMMIT');
    } catch (txErr) {
      db.exec('ROLLBACK');
      throw txErr;
    }

    await syncTruckWorkshopStatus(jc.truck_id);
    ingestEvent({
      module: 'FLEET',
      entity_type: 'WORKSHOP_JOB_CARD',
      entity_id: jobCardId,
      action: 'VOID_JOB_CARD',
      outcome: 'SUCCESS',
      details: `Voided Job Card ${jc.job_card_number || jobCardId} & restored inventory stock`,
      actor: { id: actor?.id || 'system', name: actor?.name || 'System', tenant_id: 'JBC_MAIN' },
    });

    return { success: true };
  } finally {
    try { db.close(); } catch (_) {}
  }
}

export async function checkRepeatRepairWarranty({ truck_id, service_type = '', parts = [], current_odometer = 0 }) {
  const db = await openDb();
  if (!db || !truck_id) return { match: null };
  try {
    const cutoffIso = new Date(Date.now() - 90 * 86400000).toISOString();
    const rows = db
      .prepare(
        `SELECT id, job_card_number, entry_date, created, service_type, assigned_mechanic, odometer_reading, inventory_parts_json
         FROM workshop_job_cards
         WHERE truck_id = ? AND UPPER(COALESCE(status, '')) = 'CLOSED'
         ORDER BY COALESCE(entry_date, created) DESC LIMIT 40`
      )
      .all(truck_id);

    const svcNorm = String(service_type || '').trim().toLowerCase();
    const partNames = new Set((Array.isArray(parts) ? parts : []).map((p) => String(p.item_name || p.name || p).trim().toLowerCase()).filter(Boolean));
    const curOdo = Number(current_odometer || 0);

    for (const r of rows) {
      const dt = r.entry_date || r.created || '';
      const within90Days = dt && dt >= cutoffIso;
      const odoDiff = curOdo > 0 && Number(r.odometer_reading || 0) > 0 ? Math.abs(curOdo - Number(r.odometer_reading)) : Infinity;
      const within15kKm = odoDiff <= 15000;
      if (!within90Days && !within15kKm) continue;

      const rSvc = String(r.service_type || '').trim().toLowerCase();
      let rParts = [];
      try { rParts = JSON.parse(r.inventory_parts_json || '[]'); } catch (_) {}
      const svcMatch = svcNorm && rSvc && (rSvc.includes(svcNorm) || svcNorm.includes(rSvc));
      const partMatch = Array.isArray(rParts) && rParts.some((rp) => partNames.has(String(rp.item_name || rp.name || '').trim().toLowerCase()));

      if (svcMatch || partMatch) {
        return {
          match: {
            job_card_id: r.id,
            job_card_number: r.job_card_number,
            date: dt.split('T')[0],
            assigned_mechanic: r.assigned_mechanic || 'Workshop',
            odometer_reading: r.odometer_reading || 0,
            service_type: r.service_type,
          },
        };
      }
    }
    return { match: null };
  } finally {
    try { db.close(); } catch (_) {}
  }
}

export async function pushJobCardToExpense(jobCardId, { actor = {} } = {}) {
  const db = await openDb();
  if (!db) throw new Error('Database unavailable');
  try {
    const jc = db.prepare('SELECT * FROM workshop_job_cards WHERE id = ?').get(jobCardId);
    if (!jc) {
      const err = new Error('Job Card not found');
      err.statusCode = 404;
      throw err;
    }
    if (jc.pushed_to_expense || jc.expense_id) {
      return { alreadyPushed: true, expense_id: jc.expense_id };
    }
    const amount = Number(jc.total_cost || (Number(jc.parts_cost || 0) + Number(jc.labour_cost || 0)));
    const exp = await pb.collection('expenses').create(
      {
        date: jc.entry_date || new Date().toISOString(),
        amount,
        category: 'Regular',
        subcategory: 'Maintenance',
        truck_id: jc.truck_id,
        description: `Workshop Job Card ${jc.job_card_number} (${jc.truck_number}): ${jc.service_type || 'Maintenance'}`,
        payment_method: 'Cash',
        status: 'Approved',
        notes: `job_card_id:${jc.id}`,
      },
      { $autoCancel: false }
    );
    db.prepare('UPDATE workshop_job_cards SET pushed_to_expense = 1, expense_id = ? WHERE id = ?')
      .run(exp.id, jobCardId);
    return { alreadyPushed: false, expense_id: exp.id };
  } finally {
    try { db.close(); } catch (_) {}
  }
}
