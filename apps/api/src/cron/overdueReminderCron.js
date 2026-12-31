/**
 * overdueReminderCron.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Wave 6 — Opt-In Automated Overdue Client Payment Reminder Cron.
 * OFF by default! Only sends when ENABLE_OVERDUE_REMINDERS=true.
 * Dry-run preview (`buildOverdueRemindersPreview`) is always safe & read-only.
 * Triggers on Due Date (0d), +3d overdue, and +7d overdue.
 */
import logger from '../utils/logger.js';
import pb from '../utils/pocketbaseClient.js';
import { sendOpsAlert } from '../services/opsAlert.js';

let cron = null;
async function loadCron() {
  try {
    const mod = await import('node-cron');
    cron = mod.default ?? mod;
    return true;
  } catch {
    return false;
  }
}

const TARGET_OFFSETS = new Set([0, 3, 7]);

export async function buildOverdueRemindersPreview({ includeAllOverdue = false } = {}) {
  const todayStr = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  const todayMs = new Date(todayStr + 'T00:00:00').getTime();

  const [requests, clients] = await Promise.all([
    pb.collection('payment_requests').getFullList({
      filter: 'status != "Paid" && status != "Completed" && status != "Settled"',
      $autoCancel: false,
    }).catch(() => []),
    pb.collection('clients').getFullList({ $autoCancel: false }).catch(() => []),
  ]);

  const clientMap = new Map();
  for (const c of clients) {
    if (c.id) clientMap.set(String(c.id), c);
    if (c.company_name) clientMap.set(String(c.company_name).toLowerCase().trim(), c);
    if (c.name) clientMap.set(String(c.name).toLowerCase().trim(), c);
  }

  const candidates = [];
  for (const req of requests) {
    const dueStr = req.due_date ? String(req.due_date).slice(0, 10) : '';
    if (!dueStr) continue;
    const dueMs = new Date(dueStr + 'T00:00:00').getTime();
    if (Number.isNaN(dueMs)) continue;
    const daysOverdue = Math.round((todayMs - dueMs) / 86400000);
    if (includeAllOverdue ? daysOverdue < 0 : !TARGET_OFFSETS.has(daysOverdue)) continue;

    const client = clientMap.get(String(req.client_id || '')) || clientMap.get(String(req.client_name || '').toLowerCase().trim());
    const amount = Number(req.amount || req.net_due || 0);
    const label = daysOverdue === 0 ? 'Due Today' : `${daysOverdue}d Overdue`;
    const ref = req.invoice_number || req.trip_id || req.id;

    candidates.push({
      id: req.id,
      clientName: req.client_name || client?.company_name || client?.name || 'Client',
      phone: client?.phone || client?.whatsapp || req.contact_phone || '',
      email: client?.email || '',
      reference: ref,
      dueDate: dueStr,
      daysOverdue,
      stage: label,
      amount,
      draftMessage: `Namaste ${req.client_name || 'Sir/Madam'}, gentle reminder from Jai Bhavani Cargo: Invoice/Ref ${ref} for ₹${amount.toLocaleString('en-IN')} is ${label.toLowerCase()} (Due: ${dueStr}). Kindly share payment status or UTR when processed. Thank you!`,
    });
  }

  return {
    date: todayStr,
    mode: String(process.env.ENABLE_OVERDUE_REMINDERS || 'false').toLowerCase() === 'true' ? 'LIVE' : 'DRY_RUN_ONLY',
    count: candidates.length,
    totalAmount: candidates.reduce((s, c) => s + (Number(c.amount) || 0), 0),
    reminders: candidates,
  };
}

export async function runOverdueReminders() {
  try {
    if (String(process.env.ENABLE_OVERDUE_REMINDERS || 'false').toLowerCase() !== 'true') {
      return { skipped: true, reason: 'ENABLE_OVERDUE_REMINDERS is not true' };
    }
    const preview = await buildOverdueRemindersPreview({ includeAllOverdue: false });
    let sent = 0;
    const port = process.env.PORT || 3001;
    for (const r of preview.reminders) {
      const cleanPhone = String(r.phone || '').replace(/\D/g, '');
      if (!cleanPhone) continue;
      await fetch(`http://127.0.0.1:${port}/api/whatsapp/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: cleanPhone, message: r.draftMessage }),
      }).then(() => { sent++; }).catch((err) => logger.warn(`[OverdueReminder] Send notice (${r.id}): ${err.message}`));
    }
    logger.info(`[OverdueReminder] Processed ${preview.count} candidate(s), sent=${sent}`);
    return { skipped: false, count: preview.count, sent };
  } catch (err) {
    logger.error(`[OverdueReminder] Error: ${err.message}`);
    sendOpsAlert({ key: 'cron:overdueReminders', level: 'error', title: 'Overdue Reminder Cron Failed', message: err.message }).catch(() => {});
    return { skipped: true, error: err.message };
  }
}

export function startOverdueReminderCron() {
  const enabled = String(process.env.ENABLE_OVERDUE_REMINDERS || 'false').toLowerCase() === 'true';
  if (!enabled) {
    logger.info('[OverdueReminder] Opt-in cron disabled (set ENABLE_OVERDUE_REMINDERS=true to enable).');
    return;
  }
  loadCron().then((ok) => {
    if (ok && cron) {
      cron.schedule('0 10 * * *', runOverdueReminders, { timezone: 'Asia/Kolkata' });
      logger.info('[OverdueReminder] Scheduled daily at 10:00 IST.');
    }
  });
}
