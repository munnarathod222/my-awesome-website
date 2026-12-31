import { Router } from 'express';
import * as XLSX from 'xlsx';
import pocketbaseClient from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import { createTtlCache } from '../utils/ttlCache.js';

export const taxTtlCache = createTtlCache({ maxEntries: 15, defaultTtlMs: 45000 });

const router = Router();

// GET /api/tax/summary
router.get('/summary', async (req, res) => {
  try {
    const cached = taxTtlCache.get('tax:summary');
    if (cached) {
      res.setHeader('X-JBC-Cache', 'HIT');
      return res.json(cached);
    }
    const pb = typeof pocketbaseClient.getClient === 'function' ? pocketbaseClient.getClient() : pocketbaseClient;
    
    // Fetch all trips, employees, and expenses to compute tax metrics
    const [trips, employees, expenses] = await Promise.all([
      pb.collection('trip_logs').getFullList({ expand: 'client_id', $autoCancel: false }),
      pb.collection('employees').getFullList({ $autoCancel: false }),
      pb.collection('expenses').getFullList({ $autoCancel: false })
    ]);

    let totalTdsReceivable = 0;
    let totalTdsPayable = 0;
    let totalClientRevenue = 0;
    let totalVendorPayout = 0;

    const employeeMap = {};
    employees.forEach(emp => {
      employeeMap[emp.name] = emp;
    });

    trips.forEach(trip => {
      const isAttached = trip.ownership_type === 'Attached';
      const revenue = Number(trip.revenue) || 0;
      totalClientRevenue += revenue;
      totalTdsReceivable += Number(trip.tds_deducted_receivable) || 0;

      if (isAttached) {
        const payout = Number(trip.vendor_payout) || 0;
        totalVendorPayout += payout;

        const driver = employeeMap[trip.driver_name];
        const pan = driver?.pan_card || '';
        const tdsRate = pan ? 0.01 : 0.20; // 1% if PAN exists, 20% penalty if missing
        totalTdsPayable += payout * tdsRate;
      }
    });

    // Sum of all operational expenses (excluding employee advances which are assets)
    const totalExpenses = expenses
      .filter(exp => exp.category !== 'Employee Advance')
      .reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);

    const netPlatformMargin = totalClientRevenue - totalVendorPayout - totalExpenses;

    const payload = {
      success: true,
      data: {
        totalTdsReceivable: Number(totalTdsReceivable.toFixed(2)),
        totalTdsPayable: Number(totalTdsPayable.toFixed(2)),
        netPlatformMargin: Number(netPlatformMargin.toFixed(2)),
        totalClientRevenue,
        totalVendorPayout,
        totalExpenses
      }
    };
    taxTtlCache.set('tax:summary', payload, 45000);
    res.setHeader('X-JBC-Cache', 'MISS');
    res.json(payload);
  } catch (error) {
    logger.error('[TaxAPI] Error generating tax summary:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/tax/export-csv
router.get('/export-csv', async (req, res) => {
  try {
    const pb = typeof pocketbaseClient.getClient === 'function' ? pocketbaseClient.getClient() : pocketbaseClient;
    
    const [trips, employees] = await Promise.all([
      pb.collection('trip_logs').getFullList({ expand: 'client_id', $autoCancel: false }),
      pb.collection('employees').getFullList({ $autoCancel: false })
    ]);

    const employeeMap = {};
    employees.forEach(emp => {
      employeeMap[emp.name] = emp;
    });

    const csvRows = [];
    // CSV Header
    csvRows.push([
      'Trip ID',
      'Date',
      'Client Name',
      'Gross Invoice Amount (INR)',
      'Client TDS Deducted (INR)',
      'Fleet Type',
      'Vendor Name',
      'Vendor PAN',
      'Gross Vendor Payout (INR)',
      'Applied TDS Rate (%)',
      'Vendor TDS Deducted (INR)',
      'Final Net Payout (INR)',
      'GST Classification'
    ].join(','));

    trips.forEach(trip => {
      const isAttached = trip.ownership_type === 'Attached';
      const clientName = trip.expand?.client_id?.client_name || 'N/A';
      const grossInvoice = Number(trip.revenue) || 0;
      const clientTds = Number(trip.tds_deducted_receivable) || 0;
      const fleetType = isAttached ? 'Attached' : 'Owned';
      
      let vendorName = 'N/A';
      let vendorPan = 'N/A';
      let grossPayout = 0;
      let appliedRate = 0;
      let vendorTds = 0;
      let netPayout = 0;

      if (isAttached) {
        vendorName = trip.driver_name || 'N/A';
        const driver = employeeMap[trip.driver_name];
        vendorPan = driver?.pan_card || 'Missing';
        grossPayout = Number(trip.vendor_payout) || 0;
        appliedRate = driver?.pan_card ? 1 : 20;
        vendorTds = grossPayout * (appliedRate / 100);
        netPayout = grossPayout - vendorTds;
      }

      // GST logic: clients like Amazon are usually RCM (5%), others could be Forward Charge (12%)
      const isRcm = clientName.toLowerCase().includes('amazon') || clientName.toLowerCase().includes('flipkart');
      const gstClass = isRcm ? 'Reverse Charge Mechanism (RCM - 5%)' : 'Forward Charge (12%)';

      const row = [
        trip.trip_id || 'N/A',
        trip.date ? trip.date.substring(0, 10) : 'N/A',
        `"${clientName.replace(/"/g, '""')}"`,
        grossInvoice,
        clientTds,
        fleetType,
        `"${vendorName.replace(/"/g, '""')}"`,
        vendorPan,
        grossPayout,
        `${appliedRate}%`,
        vendorTds.toFixed(2),
        netPayout.toFixed(2),
        `"${gstClass}"`
      ];

      csvRows.push(row.join(','));
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=tax_ledger_export.csv');
    res.status(200).send(csvRows.join('\n'));

  } catch (error) {
    logger.error('[TaxAPI] Error exporting tax ledger:', error.message);
    res.status(500).send('Failed to generate export file.');
  }
});

// ── Wave 6: One-Click CA-Ready GSTR-1 & ITC Export (.xlsx or .csv) ──────────
router.get('/gstr1-export', async (req, res) => {
  try {
    const month = String(req.query.month || '').trim(); // e.g. 2026-12
    const fmt = String(req.query.format || 'xlsx').toLowerCase() === 'csv' ? 'csv' : 'xlsx';
    const pb = typeof pocketbaseClient.getClient === 'function' ? pocketbaseClient.getClient() : pocketbaseClient;

    const [trips, clients, expenses] = await Promise.all([
      pb.collection('trip_logs').getFullList({ expand: 'client_id', $autoCancel: false }).catch(() => []),
      pb.collection('clients').getFullList({ $autoCancel: false }).catch(() => []),
      pb.collection('expenses').getFullList({ $autoCancel: false }).catch(() => []),
    ]);

    const matchMonth = (raw) => !month || String(raw || '').slice(0, 7) === month;
    const clientById = new Map();
    const clientByName = new Map();
    for (const c of clients) {
      if (c.id) clientById.set(String(c.id), c);
      if (c.company_name) clientByName.set(String(c.company_name).toLowerCase().trim(), c);
      if (c.name) clientByName.set(String(c.name).toLowerCase().trim(), c);
    }

    const salesRows = trips.filter((t) => matchMonth(t.date)).map((t) => {
      const cname = t.client_name || t.expand?.client_id?.company_name || t.expand?.client_id?.name || 'N/A';
      const cli = clientById.get(String(t.client_id || '')) || clientByName.get(String(cname).toLowerCase().trim());
      const gstin = cli?.gstin || cli?.gst_number || '';
      const rev = Number(t.revenue) || 0;
      const isRcm = /amazon|flipkart|itc|delhivery|bajaj/i.test(cname);
      const gstRate = isRcm ? 5 : 12;
      const gstAmt = Number(((rev * gstRate) / 100).toFixed(2));
      return {
        'Invoice / Trip ID': t.trip_id || t.id,
        'LR Number': t.lr_number || '',
        Date: String(t.date || '').slice(0, 10),
        'Recipient Name': cname,
        'Recipient GSTIN': gstin || 'URP / Check',
        'Vehicle No.': t.truck_number || '',
        Route: t.route || '',
        'Taxable Value (INR)': rev,
        'Supply Type': isRcm ? 'RCM (5%)' : 'Forward Charge (12%)',
        'GST Amount (INR)': gstAmt,
        'Gross Total (INR)': Number((rev + (isRcm ? 0 : gstAmt)).toFixed(2)),
        'Client TDS Deducted': Number(t.tds_deducted_receivable) || 0,
      };
    });

    const itcRows = expenses
      .filter((e) => matchMonth(e.date) && e.category !== 'Employee Advance')
      .map((e) => {
        const amt = Number(e.amount) || 0;
        const text = `${e.category || ''} ${e.subcategory || ''} ${e.description || ''}`;
        const eligible = /surcharge|maint|repair|tyre|battery|spare|office|rent|service|courier/i.test(text);
        const estGst = eligible ? Number((amt - amt / 1.18).toFixed(2)) : 0;
        return {
          Date: String(e.date || '').slice(0, 10),
          Category: e.category || '',
          Subcategory: e.subcategory || '',
          Description: e.description || '',
          'Truck No.': e.truck_number || '',
          'Payment Mode': e.payment_mode || '',
          'Total Amount (INR)': amt,
          'ITC Eligible': eligible ? 'Yes (18% Est.)' : 'No / Exempt',
          'Est. Input GST (INR)': estGst,
          Reference: e.reference_id || e.voucher_number || '',
        };
      });

    const totalTaxable = salesRows.reduce((s, r) => s + r['Taxable Value (INR)'], 0);
    const totalOutGst = salesRows.reduce((s, r) => s + r['GST Amount (INR)'], 0);
    const totalExpenses = itcRows.reduce((s, r) => s + r['Total Amount (INR)'], 0);
    const totalItc = itcRows.reduce((s, r) => s + r['Est. Input GST (INR)'], 0);

    const summaryRows = [
      { Metric: 'Period', Value: month || 'All Time' },
      { Metric: 'Total B2B Freight Trips', Value: salesRows.length },
      { Metric: 'Total Taxable Turnover (INR)', Value: Number(totalTaxable.toFixed(2)) },
      { Metric: 'Output GST (incl. RCM note) (INR)', Value: Number(totalOutGst.toFixed(2)) },
      { Metric: 'Total Expense Vouchers', Value: itcRows.length },
      { Metric: 'Total Operational Expenses (INR)', Value: Number(totalExpenses.toFixed(2)) },
      { Metric: 'Estimated Input Tax Credit (INR)', Value: Number(totalItc.toFixed(2)) },
      { Metric: 'Note', Value: 'Verify GSTIN & final tax rates with CA before filing on GST Portal.' },
    ];

    const wb = XLSX.utils.book_new();
    const wsSales = XLSX.utils.json_to_sheet(salesRows);
    const wsItc = XLSX.utils.json_to_sheet(itcRows);
    const wsSum = XLSX.utils.json_to_sheet(summaryRows);
    XLSX.utils.book_append_sheet(wb, wsSum, 'Monthly Summary');
    XLSX.utils.book_append_sheet(wb, wsSales, 'GSTR-1 Sales');
    XLSX.utils.book_append_sheet(wb, wsItc, 'ITC Purchases');

    const tag = month || 'ALL';
    if (fmt === 'csv') {
      const csv = XLSX.utils.sheet_to_csv(wsSales);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="JBC_GSTR1_${tag}.csv"`);
      return res.send(csv);
    }

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="JBC_GSTR1_ITC_${tag}.xlsx"`);
    return res.send(buf);
  } catch (error) {
    logger.error('[TaxAPI] Error generating GSTR-1 export:', error.message);
    return res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
