import express from 'express';
import {
  getReportsSummary,
  buildCaAuditWorkbookBuffer,
  createCaShareToken,
  getCaShareToken,
} from '../services/reportsService.js';
import logger from '../utils/logger.js';
import pb from '../utils/pocketbaseClient.js';
import { createTtlCache } from '../utils/ttlCache.js';
import { buildDailyOwnerBriefing } from '../cron/dailyOwnerBriefingCron.js';
import { buildOverdueRemindersPreview } from '../cron/overdueReminderCron.js';

export const reportsTtlCache = createTtlCache({ maxEntries: 25, defaultTtlMs: 30000 });

const router = express.Router();

router.get('/summary', async (req, res) => {
  try {
    const data = await getReportsSummary({
      from: String(req.query.from || '').trim(),
      to: String(req.query.to || '').trim(),
      truck: String(req.query.truck || 'all').trim(),
      client: String(req.query.client || 'all').trim(),
    });
    return res.json({ success: true, data });
  } catch (err) {
    logger.error('[Reports] Summary error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/ca-audit-pack', async (req, res) => {
  try {
    const from = String(req.query.from || '').trim();
    const to = String(req.query.to || '').trim();
    const { buffer } = await buildCaAuditWorkbookBuffer({ from, to });
    const fname = `JBC_CA_Audit_Pack_${from || 'All'}_to_${to || 'Now'}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fname}"`);
    return res.send(buffer);
  } catch (err) {
    logger.error('[Reports] CA Audit Pack error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/ca-share-token', async (req, res) => {
  try {
    const { from = '', to = '', label = 'CA Audit Pack' } = req.body || {};
    const { token, expiresAt } = createCaShareToken({ from, to, label });
    return res.json({
      success: true,
      token,
      expiresAt,
      downloadUrl: `/api/reports/ca-download/${token}`,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/ca-download/:token', async (req, res) => {
  try {
    const meta = getCaShareToken(req.params.token);
    if (!meta) {
      return res.status(404).send('This CA Audit Pack link has expired or is invalid.');
    }
    const { buffer } = await buildCaAuditWorkbookBuffer({ from: meta.from, to: meta.to });
    const fname = `JBC_CA_Audit_Pack_${meta.from || 'All'}_to_${meta.to || 'Now'}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fname}"`);
    return res.send(buffer);
  } catch (err) {
    return res.status(500).send('Failed to generate CA Audit Pack.');
  }
});

// ── Wave 6: True Per-Truck P&L Dashboard API ─────────────────────────────────
router.get('/truck-pnl', async (req, res) => {
  try {
    const from = String(req.query.from || '').trim();
    const to = String(req.query.to || '').trim();
    const cacheKey = `truck-pnl:${from}:${to}`;
    const cached = reportsTtlCache.get(cacheKey);
    if (cached) {
      res.setHeader('X-JBC-Cache', 'HIT');
      return res.json(cached);
    }

    const inRange = (rawDate) => {
      const d = String(rawDate || '').slice(0, 10);
      if (!d) return !from && !to;
      if (from && d < from) return false;
      if (to && d > to) return false;
      return true;
    };

    const normTruck = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

    const [trucks, trips, expenses, fuelRows] = await Promise.all([
      pb.collection('trucks').getFullList({ $autoCancel: false }).catch(() => []),
      pb.collection('trip_logs').getFullList({ $autoCancel: false }).catch(() => []),
      pb.collection('expenses').getFullList({ $autoCancel: false }).catch(() => []),
      pb.collection('fuel_tracker').getFullList({ $autoCancel: false }).catch(() => []),
    ]);

    const map = new Map();
    const ensure = (rawNum, meta = {}) => {
      const key = normTruck(rawNum);
      if (!key) return null;
      if (!map.has(key)) {
        map.set(key, {
          truckNumber: meta.truck_number || String(rawNum).trim().toUpperCase(),
          truckId: meta.id || '',
          tripsCount: 0,
          totalKms: 0,
          liters: 0,
          revenue: 0,
          fuel: 0,
          surcharge: 0,
          toll: 0,
          maintenance: 0,
          loadingUnloading: 0,
          broker: 0,
          driverSalaryAdv: 0,
          emi: 0,
          other: 0,
        });
      }
      return map.get(key);
    };

    const idToKey = new Map();
    for (const t of trucks) {
      const e = ensure(t.truck_number, t);
      if (e && t.id) idToKey.set(String(t.id), normTruck(t.truck_number));
    }

    // Build set of trips that already have a real Toll expense row so toll_deduction is never double-counted
    const tollSyncedTripIds = new Set();
    for (const exp of expenses) {
      const refStr = String(exp.reference_id || '');
      const notesStr = String(exp.notes || '');
      const mRef = (refStr + ' ' + notesStr).match(/trip_toll_([a-z0-9]+)/i);
      if (mRef) tollSyncedTripIds.add(mRef[1]);
      if (exp.trip_id && /toll|fastag/i.test(`${exp.category || ''} ${exp.subcategory || ''} ${exp.description || ''}`)) {
        tollSyncedTripIds.add(String(exp.trip_id));
      }
    }

    for (const trip of trips) {
      if (!inRange(trip.date)) continue;
      const key = normTruck(trip.truck_number) || idToKey.get(String(trip.truck_id || ''));
      const row = key ? ensure(key, { truck_number: trip.truck_number }) : null;
      if (!row) continue;
      row.tripsCount += 1;
      row.totalKms += Number(trip.kms) || 0;
      row.revenue += Number(trip.revenue) || 0;
      if (!tollSyncedTripIds.has(String(trip.id))) {
        row.toll += Number(trip.toll_deduction) || 0;
      }
    }

    for (const exp of expenses) {
      if (!inRange(exp.date)) continue;
      const truckRef = exp.truck_number || (exp.truck_id ? idToKey.get(String(exp.truck_id)) : '') || '';
      const row = truckRef ? ensure(truckRef) : null;
      if (!row) continue;
      const amt = Number(exp.amount) || 0;
      const notesRaw = String(exp.notes || '');
      // Reimbursable out-of-pocket expenses (refunded with POD) do NOT reduce Truck P&L profit!
      if (/\[MODE:reimburse\]/i.test(notesRaw)) {
        if (/\[REIMB_STATUS:pending\]/i.test(notesRaw)) {
          row.reimbursablePending = (row.reimbursablePending || 0) + amt;
        }
        continue;
      }
      const cat = `${exp.category || ''} ${exp.subcategory || ''} ${exp.description || ''}`.toLowerCase();
      if (/surcharge/.test(cat)) row.surcharge += amt;
      else if (/fuel|diesel/.test(cat)) row.fuel += amt;
      else if (/toll|fastag/.test(cat)) row.toll += amt;
      else if (/maint|repair|tyre|service|battery|spare/.test(cat)) row.maintenance += amt;
      else if (/loading|unloading|hamali/.test(cat)) row.loadingUnloading += amt;
      else if (/broker|commission/.test(cat)) row.broker += amt;
      else if (/salary|payroll|advance|bhatta|driver/.test(cat)) row.driverSalaryAdv += amt;
      else if (/emi|loan|finance/.test(cat)) row.emi += amt;
      else row.other += amt;
    }

    for (const f of fuelRows) {
      if (!inRange(f.date)) continue;
      const truckRef = f.truck_number || (f.truck_id ? idToKey.get(String(f.truck_id)) : '') || '';
      const row = truckRef ? ensure(truckRef) : null;
      if (!row) continue;
      row.liters += Number(f.liters || f.quantity || 0) || 0;
    }

    const rows = Array.from(map.values()).map((r) => {
      const totalExpense = r.fuel + r.surcharge + r.toll + r.maintenance + r.loadingUnloading + r.broker + r.driverSalaryAdv + r.emi + r.other;
      const netProfit = r.revenue - totalExpense;
      return {
        ...r,
        totalExpense: Number(totalExpense.toFixed(2)),
        netProfit: Number(netProfit.toFixed(2)),
        revenuePerKm: r.totalKms > 0 ? Number((r.revenue / r.totalKms).toFixed(2)) : 0,
        costPerKm: r.totalKms > 0 ? Number((totalExpense / r.totalKms).toFixed(2)) : 0,
        profitPerKm: r.totalKms > 0 ? Number((netProfit / r.totalKms).toFixed(2)) : 0,
        avgKmpl: r.liters > 0 ? Number((r.totalKms / r.liters).toFixed(2)) : 0,
      };
    }).sort((a, b) => b.netProfit - a.netProfit);

    const totals = rows.reduce((acc, r) => {
      acc.tripsCount += r.tripsCount;
      acc.totalKms += r.totalKms;
      acc.revenue += r.revenue;
      acc.totalExpense += r.totalExpense;
      acc.netProfit += r.netProfit;
      acc.liters += r.liters;
      return acc;
    }, { tripsCount: 0, totalKms: 0, revenue: 0, totalExpense: 0, netProfit: 0, liters: 0 });

    const payload = { success: true, from: from || null, to: to || null, totals, trucks: rows };
    reportsTtlCache.set(cacheKey, payload, 30000);
    res.setHeader('X-JBC-Cache', 'MISS');
    return res.json(payload);
  } catch (err) {
    logger.error('[Reports] Truck P&L error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ── Wave 6: Read-Only Previews for Opt-In Automation Crons ───────────────────
router.get('/daily-briefing-preview', async (req, res) => {
  try {
    const data = await buildDailyOwnerBriefing();
    return res.json({
      success: true,
      cronEnabled: String(process.env.ENABLE_DAILY_BRIEFING_CRON || 'false').toLowerCase() === 'true',
      ...data,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/overdue-reminders-preview', async (req, res) => {
  try {
    const includeAll = String(req.query.all || '') === '1';
    const data = await buildOverdueRemindersPreview({ includeAllOverdue: includeAll });
    return res.json({ success: true, ...data });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
