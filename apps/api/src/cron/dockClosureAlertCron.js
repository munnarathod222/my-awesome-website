/**
 * dockClosureAlertCron.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Scans upcoming/in-transit trips arriving in the next 72 hours (IST) against
 * dock_closures & operating_hours and creates high-priority operations_tasks
 * alerts so dispatch never hits a locked gate unexpectedly.
 */

import logger from '../utils/logger.js';
import pb from '../utils/pocketbaseClient.js';
import { checkDockAvailability } from '../services/dockClosureService.js';

let lastScanDateIst = null;

function getIstDateStr() {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export async function runDockClosureRiskScan() {
  try {
    const nowMs = Date.now();
    const horizonMs = nowMs + 72 * 3600 * 1000;
    const trips = await pb.collection('trip_logs').getFullList({
      filter: 'trip_status != "Completed" && trip_status != "Cancelled"',
      $autoCancel: false,
    }).catch(() => []);

    let flagged = 0;
    for (const trip of trips) {
      const eta = trip.delivery_deadline || trip.delivery_eta || trip.date;
      if (!eta) continue;
      const etaMs = new Date(eta).getTime();
      if (Number.isNaN(etaMs) || etaMs < nowMs - 6 * 3600 * 1000 || etaMs > horizonMs) continue;

      const check = await checkDockAvailability({
        locationId: trip.unloading_location_id || '',
        clientId: trip.client_id || '',
        dateTimeIso: eta,
        role: 'unloading',
      }).catch(() => null);

      if (!check || check.status !== 'CLOSED') continue;

      const existing = await pb.collection('operations_tasks').getList(1, 1, {
        filter: `related_entity_type = "dock_closure_risk" && related_entity_id = "${trip.id}" && status != "Completed"`,
        $autoCancel: false,
      }).catch(() => ({ totalItems: 0 }));

      if (existing.totalItems > 0) continue;

      const reasonTitles = (check.reasons || []).map((r) => r.title).join(', ');
      await pb.collection('operations_tasks').create({
        task_number: `GATE-${(trip.trip_id || trip.id).toString().slice(-6)}`,
        title: `LOCKED GATE RISK: ${trip.trip_id || trip.id} (${trip.truck_number || 'Truck'})`,
        description: `Delivery ETA (${eta}) lands on a closed dock: ${reasonTitles}. Next open slot: ${check.next_open_slot || 'Verify with site contact'}.`,
        category: 'Dispatch & Trips',
        department: 'Operations',
        priority: 'Critical',
        status: 'Pending',
        due_date: new Date(nowMs + 4 * 3600 * 1000).toISOString(),
        escalation_level: 'Level 1',
        assigned_to_name: 'Route Dispatcher',
        accountable_owner_name: 'Jai Bhavani Operations',
        related_entity_type: 'dock_closure_risk',
        related_entity_id: trip.id,
        created_by_name: 'Dock Closure Alert Engine',
      }, { $autoCancel: false }).catch(() => {});
      flagged++;
    }

    lastScanDateIst = getIstDateStr();
    if (flagged > 0) logger.info(`[DockClosureCron] Flagged ${flagged} trip(s) hitting locked gates in next 72h.`);
    return { flagged };
  } catch (err) {
    logger.warn(`[DockClosureCron] Scan notice: ${err.message}`);
    return { flagged: 0, error: err.message };
  }
}

export function startDockClosureAlertCron() {
  setTimeout(() => {
    runDockClosureRiskScan().catch(() => {});
  }, 45000);

  setInterval(() => {
    const todayIst = getIstDateStr();
    const istHour = new Date(Date.now() + 5.5 * 60 * 60 * 1000).getUTCHours();
    if (lastScanDateIst !== todayIst && istHour >= 8) {
      runDockClosureRiskScan().catch(() => {});
    }
  }, 60 * 60 * 1000);
}
