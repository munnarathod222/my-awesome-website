/**
 * monthlyReconciliationCron.js
 * ─────────────────────────────────────────────────────────────────────────────
 * 1st-of-Month Bank Reconciliation Alert Job (IST).
 *
 * Runs on the 1st of every month at 09:00 AM IST (and checks on server boot
 * if the 1st has passed and the previous month is still unconfirmed).
 * Creates an operations_tasks alert if the previous month's HDFC statement
 * has not been uploaded & confirmed yet.
 */

import logger from '../utils/logger.js';
import pb from '../utils/pocketbaseClient.js';
import { getMonthlyReconciliationStatus } from '../services/bankReconciliationService.js';

let lastCheckedMonthKey = null;

function getIstNow() {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000);
}

export async function checkAndTriggerMonthlyReconciliationAlert() {
  try {
    const istNow = getIstNow();
    const dayOfMonth = istNow.getUTCDate();
    const status = await getMonthlyReconciliationStatus({});

    if (!status?.month_key || !status?.alert_due) {
      return { triggered: false, reason: 'Already confirmed or no bank account configured', month_key: status?.month_key };
    }

    const monthKey = status.month_key;
    const existing = await pb.collection('operations_tasks').getList(1, 1, {
      filter: `related_entity_type = "bank_reconciliation_months" && related_entity_id = "${monthKey}" && status != "Completed"`,
      $autoCancel: false,
    }).catch(() => ({ totalItems: 0 }));

    if (existing.totalItems > 0) {
      lastCheckedMonthKey = monthKey;
      return { triggered: false, reason: 'Alert task already open', month_key: monthKey };
    }

    const [y, m] = monthKey.split('-');
    const monthLabel = new Date(Number(y), Number(m) - 1, 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' });
    const taskNum = `RECON-${monthKey.replace('-', '')}`;

    await pb.collection('operations_tasks').create({
      task_number: taskNum,
      title: `Monthly Bank Reconciliation Due: ${monthLabel}`,
      description: `It is the 1st of the month. Please upload your password-protected HDFC Bank PDF statement for ${monthLabel} on the Bank Reconciliation page, match all balance/pending payments, and click Confirm Monthly Reconciliation.`,
      category: 'Finance & Accounts',
      department: 'Finance',
      priority: dayOfMonth <= 3 ? 'High' : 'Critical',
      status: 'Pending',
      due_date: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
      escalation_level: 'Level 1',
      assigned_to_name: 'Finance & Owner',
      accountable_owner_name: 'Jai Bhavani Operations',
      related_entity_type: 'bank_reconciliation_months',
      related_entity_id: monthKey,
      created_by_name: 'Monthly Reconciliation Alert',
    }, { $autoCancel: false }).catch((err) => {
      logger.warn(`[MonthlyReconCron] Failed to create operations_tasks alert: ${err.message}`);
    });

    lastCheckedMonthKey = monthKey;
    logger.info(`[MonthlyReconCron] 1st-of-month reconciliation alert created for ${monthLabel} (${taskNum}).`);
    return { triggered: true, month_key: monthKey, task_number: taskNum };
  } catch (err) {
    logger.warn(`[MonthlyReconCron] Alert check notice: ${err.message}`);
    return { triggered: false, error: err.message };
  }
}

export function startMonthlyReconciliationCron() {
  // Warmup check 35s after boot (catches up if server was offline on the 1st)
  setTimeout(() => {
    checkAndTriggerMonthlyReconciliationAlert().catch(() => {});
  }, 35000);

  // Check every hour in IST; on the 1st at >= 09:00 IST (or if missed), ensure alert exists
  setInterval(() => {
    const istNow = getIstNow();
    const istHour = istNow.getUTCHours();
    const istDay = istNow.getUTCDate();
    if (istDay >= 1 && istHour >= 9) {
      const y = istNow.getUTCFullYear();
      const m = istNow.getUTCMonth();
      const prevKey = `${m === 0 ? y - 1 : y}-${String(m === 0 ? 12 : m).padStart(2, '0')}`;
      if (lastCheckedMonthKey !== prevKey) {
        checkAndTriggerMonthlyReconciliationAlert().catch(() => {});
      }
    }
  }, 60 * 60 * 1000);
}
