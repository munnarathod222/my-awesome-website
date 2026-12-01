/**
 * attendanceCron.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Automated Workforce & Biometric Daemons:
 *  1. Device Health Monitor (marks biometric terminals offline after missed
 *     heartbeats and dispatches offline alerts to Notification Center).
 *  2. Daily IST Reconciliation (runs once per IST calendar day after midnight
 *     to finalize missing punches, weekly offs, holidays & absences).
 */

import logger from '../utils/logger.js';
import getWorkforceDb from '../services/supabaseWorkforceClient.js';
import { addDaysToDateStr, toIstDateStr } from '../services/attendanceEngine.js';
import { recalculateAttendanceRange } from '../services/workforceService.js';
import * as productivityService from '../services/productivityService.js';

let lastReconciledIstDate = null;

export async function checkBiometricDeviceHealth() {
  try {
    const db = getWorkforceDb();
    if (!db.isConfigured()) return { skipped: true };

    const devices = await db.select('attendance_devices', { is_active: 'eq.true', select: '*' }).catch(() => []);
    const nowMs = Date.now();
    let markedOffline = 0;

    for (const dev of devices || []) {
      if (dev.status === 'maintenance' || dev.status === 'decommissioned') continue;
      if (!dev.last_seen_at) continue;
      const thresholdMs = Math.max(120, Number(dev.heartbeat_interval_sec || 60) * 3) * 1000;
      const elapsedMs = nowMs - new Date(dev.last_seen_at).getTime();

      if (elapsedMs > thresholdMs && dev.status === 'online') {
        await db.update('attendance_devices', { id: `eq.${dev.id}` }, {
          status: 'offline',
          last_error: `No heartbeat received for ${Math.round(elapsedMs / 60000)} minute(s)`,
        }).catch(() => {});
        markedOffline++;

        try {
          productivityService.createReminder({
            title: `⚠️ Biometric Device Offline: ${dev.device_name} (${dev.serial_number})`,
            notes: `Location: ${dev.location || 'Main Office'} | Last seen: ${dev.last_seen_at}`,
            priority: 'HIGH',
            trigger_time: new Date().toISOString(),
            related_entity_type: 'attendance_device',
            related_entity_id: dev.id,
          }, { id: 'system', name: 'Biometric Watchdog', role: 'system' });
        } catch (_) {}
      }
    }
    return { checked: (devices || []).length, markedOffline };
  } catch (err) {
    logger.warn(`[AttendanceCron] Device health check warning: ${err.message}`);
    return { error: err.message };
  }
}

export async function runNightlyIstReconciliation() {
  try {
    const db = getWorkforceDb();
    if (!db.isConfigured()) return { skipped: true };

    const todayIst = toIstDateStr(new Date());
    const yesterdayIst = addDaysToDateStr(todayIst, -1);
    if (lastReconciledIstDate === yesterdayIst) return { skipped: true };

    const res = await recalculateAttendanceRange({ startDate: yesterdayIst, endDate: yesterdayIst });
    lastReconciledIstDate = yesterdayIst;
    logger.info(`[AttendanceCron] Nightly IST reconciliation (${yesterdayIst}): processed=${res.processed}`);
    return res;
  } catch (err) {
    logger.warn(`[AttendanceCron] Reconciliation warning: ${err.message}`);
    return { error: err.message };
  }
}

export function startAttendanceCrons() {
  setInterval(() => {
    checkBiometricDeviceHealth().catch(() => {});
  }, 2 * 60 * 1000);

  setInterval(() => {
    const istHour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false }).format(new Date()));
    if (istHour === 0 || istHour === 1) {
      runNightlyIstReconciliation().catch(() => {});
    }
  }, 15 * 60 * 1000);

  logger.info('🕒 Biometric Device Health Watchdog & Daily IST Reconciliation Scheduler initialized.');
}
