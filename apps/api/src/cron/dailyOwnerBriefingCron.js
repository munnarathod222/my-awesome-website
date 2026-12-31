/**
 * dailyOwnerBriefingCron.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Wave 6 — Opt-In Owner's Daily 8:00 AM IST WhatsApp Briefing.
 * OFF by default! Only sends WhatsApp messages when:
 *   ENABLE_DAILY_BRIEFING_CRON=true AND OWNER_BRIEFING_PHONE is set.
 * Preview endpoint (`buildDailyOwnerBriefing`) is always safe & read-only.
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

export async function buildDailyOwnerBriefing() {
  const now = new Date();
  const istOffsetMs = 5.5 * 3600 * 1000;
  const istNow = new Date(now.getTime() + istOffsetMs);
  const yestIst = new Date(istNow.getTime() - 24 * 3600 * 1000);
  const yestStr = yestIst.toISOString().slice(0, 10);
  const todayStr = istNow.toISOString().slice(0, 10);

  const [trips, expenses, payReqs, vehDocs] = await Promise.all([
    pb.collection('trip_logs').getFullList({ filter: `date >= "${yestStr} 00:00:00" && date <= "${yestStr} 23:59:59"`, $autoCancel: false }).catch(() => []),
    pb.collection('expenses').getFullList({ filter: `date >= "${yestStr} 00:00:00" && date <= "${yestStr} 23:59:59"`, $autoCancel: false }).catch(() => []),
    pb.collection('payment_requests').getFullList({ filter: 'status != "Paid" && status != "Completed" && status != "Settled"', $autoCancel: false }).catch(() => []),
    pb.collection('vehicle_documents').getFullList({ $autoCancel: false }).catch(() => []),
  ]);

  const yestRevenue = trips.reduce((s, t) => s + (Number(t.revenue) || 0), 0);
  const yestExpense = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const overdueReqs = payReqs.filter((p) => {
    const due = p.due_date ? String(p.due_date).slice(0, 10) : '';
    return due && due < todayStr;
  });
  const overdueAmount = overdueReqs.reduce((s, p) => s + (Number(p.amount) || 0), 0);

  const expiringDocs = vehDocs.filter((d) => {
    const exp = d.expiry_date || d.valid_until || '';
    if (!exp) return false;
    const days = Math.round((new Date(String(exp).slice(0, 10) + 'T00:00:00').getTime() - new Date(todayStr + 'T00:00:00').getTime()) / 86400000);
    return days >= -7 && days <= 15;
  });

  // Shiprocket balance (best-effort)
  let walletBal = null;
  try {
    const srPort = process.env.PORT || 3001;
    const wr = await fetch(`http://127.0.0.1:${srPort}/api/pod-courier/wallet`).then((r) => r.json()).catch(() => null);
    if (wr?.success && wr.balance !== undefined) walletBal = Number(wr.balance);
  } catch {}

  const isSunday = istNow.getUTCDay() === 0;
  const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');

  const lines = [
    `🚛 *Jai Bhavani Cargo — Morning Briefing (${todayStr})*`,
    ``,
    `📅 *Yesterday (${yestStr}):*`,
    `• Trips Dispatched: ${trips.length}`,
    `• Freight Revenue: ${inr(yestRevenue)}`,
    `• Logged Expenses: ${inr(yestExpense)}`,
    `• Net Margin: ${inr(yestRevenue - yestExpense)}`,
    ``,
    `💰 *Overdue Dues:* ${overdueReqs.length} pending (${inr(overdueAmount)})`,
    `📄 *Vehicle Docs Expiring (≤15d):* ${expiringDocs.length}`,
  ];
  if (walletBal !== null) {
    lines.push(`📦 *Shiprocket Wallet:* ₹${walletBal.toFixed(2)}${walletBal < 500 ? ' ⚠️ LOW BALANCE' : ''}`);
  }
  if (isSunday) {
    lines.push(`🛑 *Dock Notice:* Today is Sunday — check dock closures before dispatching.`);
  }

  return {
    date: todayStr,
    yesterday: yestStr,
    metrics: {
      tripsCount: trips.length,
      yestRevenue,
      yestExpense,
      overdueCount: overdueReqs.length,
      overdueAmount,
      expiringDocsCount: expiringDocs.length,
      walletBalance: walletBal,
      isSunday,
    },
    message: lines.join('\n'),
  };
}

export async function runDailyOwnerBriefing() {
  try {
    if (String(process.env.ENABLE_DAILY_BRIEFING_CRON || 'false').toLowerCase() !== 'true') {
      return { skipped: true, reason: 'ENABLE_DAILY_BRIEFING_CRON is not true' };
    }
    const phone = String(process.env.OWNER_BRIEFING_PHONE || '').replace(/\D/g, '');
    if (!phone) {
      logger.warn('[DailyBriefing] Enabled but OWNER_BRIEFING_PHONE is missing — skipping.');
      return { skipped: true, reason: 'OWNER_BRIEFING_PHONE missing' };
    }
    const briefing = await buildDailyOwnerBriefing();
    const port = process.env.PORT || 3001;
    await fetch(`http://127.0.0.1:${port}/api/whatsapp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: phone, message: briefing.message }),
    }).catch((err) => logger.warn(`[DailyBriefing] WhatsApp send notice: ${err.message}`));
    logger.info(`[DailyBriefing] Sent daily briefing for ${briefing.date}`);
    return { skipped: false, ...briefing };
  } catch (err) {
    logger.error(`[DailyBriefing] Error: ${err.message}`);
    sendOpsAlert({ key: 'cron:dailyBriefing', level: 'error', title: 'Daily Briefing Cron Failed', message: err.message }).catch(() => {});
    return { skipped: true, error: err.message };
  }
}

export function startDailyOwnerBriefingCron() {
  const enabled = String(process.env.ENABLE_DAILY_BRIEFING_CRON || 'false').toLowerCase() === 'true';
  if (!enabled) {
    logger.info('[DailyBriefing] Opt-in cron disabled (set ENABLE_DAILY_BRIEFING_CRON=true to enable).');
    return;
  }
  loadCron().then((ok) => {
    if (ok && cron) {
      cron.schedule('0 8 * * *', runDailyOwnerBriefing, { timezone: 'Asia/Kolkata' });
      logger.info('[DailyBriefing] Scheduled daily at 08:00 IST.');
    }
  });
}
