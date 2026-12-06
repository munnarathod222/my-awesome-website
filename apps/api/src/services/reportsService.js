import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as XLSX from 'xlsx';
import pb from '../utils/pocketbaseClient.js';
import getWorkforceDb from './supabaseWorkforceClient.js';
import { getCompanySettings } from './settingsService.js';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TOKENS_FILE = path.resolve(__dirname, '../../../../data/ca_share_tokens.json');

function toDateStr(val) {
  if (!val) return '';
  const m = String(val).trim().match(/^(\d{4}-\d{2}-\d{2})/);
  if (m) return m[1];
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
}

function inDateRange(val, from, to) {
  const ds = toDateStr(val);
  if (!ds) return !from && !to;
  if (from && ds < from) return false;
  if (to && ds > to) return false;
  return true;
}

export function resolveTripDistance(t) {
  const endOdo = Number(t.end_odometer || 0);
  const startOdo = Number(t.start_odometer || 0);
  const odoDiff = endOdo > 0 && startOdo >= 0 && endOdo > startOdo ? endOdo - startOdo : 0;
  return (
    Number(t.actual_distance_km || 0) ||
    Number(t.distance_km || 0) ||
    Number(t.route_distance_km || 0) ||
    Number(t.kms || 0) ||
    Number(t.distance || 0) ||
    odoDiff ||
    0
  );
}

export async function getReportsSummary({ from = '', to = '', truck = 'all', client = 'all' } = {}) {
  const db = getWorkforceDb();
  const [trips, expenses, fuelLogs, jobCards, clients, trucks, payroll, company] = await Promise.all([
    pb.collection('trip_logs').getFullList({ sort: '-date', $autoCancel: false }).catch(() => []),
    pb.collection('expenses').getFullList({ sort: '-date', $autoCancel: false }).catch(() => []),
    pb.collection('fuel_logs').getFullList({ sort: '-date', $autoCancel: false }).catch(() => []),
    (db.isConfigured() ? db.select('maintenance_job_cards', { select: '*', limit: '500' }).catch(() => []) : Promise.resolve([])),
    pb.collection('clients').getFullList({ $autoCancel: false }).catch(() => []),
    pb.collection('trucks').getFullList({ $autoCancel: false }).catch(() => []),
    pb.collection('payroll').getFullList({ $autoCancel: false }).catch(() => []),
    getCompanySettings().catch(() => ({ company_name: 'JAI BHAVANI CARGO', gstin: '', pan: '' })),
  ]);

  const clientMap = new Map((clients || []).map((c) => [c.id, c]));

  const filteredTrips = (trips || []).filter((t) => {
    if (!inDateRange(t.date || t.created, from, to)) return false;
    if (truck !== 'all' && String(t.truck_number || '').trim() !== truck) return false;
    if (client !== 'all' && String(t.client_id || '').trim() !== client) return false;
    return true;
  });

  // Deduplicated Expense Ledger
  const pushedJobCardIds = new Set();
  const linkedFuelKeys = new Set();
  const ledger = [];

  for (const e of expenses || []) {
    if (!inDateRange(e.date || e.created, from, to)) continue;
    if (truck !== 'all' && e.truck_number !== truck && e.truck_id !== truck) continue;
    const cat = String(e.category || '').toLowerCase();
    const desc = String(e.description || '').toLowerCase();
    if (cat.includes('vehicle purchase') || desc.includes('truck purchase') || desc.includes('chassis purchase')) continue;

    if (e.job_card_id) pushedJobCardIds.add(String(e.job_card_id));
    if (e.fuel_log_id) linkedFuelKeys.add(String(e.fuel_log_id));
    const amt = Number(e.amount || 0) || 0;
    const dt = toDateStr(e.date || e.created);
    if (cat.includes('fuel') || cat.includes('diesel')) {
      linkedFuelKeys.add(`${String(e.truck_number || '').toLowerCase()}|${dt}|${Math.round(amt)}`);
    }

    ledger.push({
      id: e.id,
      date: dt || '-',
      category: e.category || 'General',
      subcategory: e.subcategory || '-',
      truck_number: e.truck_number || e.truck_id || 'Fleet Wide',
      vendor: e.vendor_name || e.vendor || '-',
      payment_mode: e.payment_method || 'Cash',
      gstin: e.vendor_gstin || '',
      invoice_no: e.invoice_number || e.bill_number || '-',
      description: e.description || '-',
      amount: amt,
      receipt_url: e.receipt_url || e.bill_url || '',
      source: 'Expenses',
    });
  }

  for (const fl of fuelLogs || []) {
    const dt = toDateStr(fl.date || fl.created);
    if (!inDateRange(dt, from, to)) continue;
    if (truck !== 'all' && fl.truck_number !== truck && fl.truck_id !== truck) continue;
    const amt = Number(fl.total_cost || fl.amount || 0) || 0;
    if (amt <= 0) continue;
    const dedupKey = `${String(fl.truck_number || '').toLowerCase()}|${dt}|${Math.round(amt)}`;
    if (linkedFuelKeys.has(fl.id) || linkedFuelKeys.has(dedupKey)) continue;

    ledger.push({
      id: `fuel_${fl.id}`,
      date: dt || '-',
      category: 'Fuel & Diesel',
      subcategory: 'Diesel Refill',
      truck_number: fl.truck_number || 'Truck',
      vendor: fl.pump_name || fl.station_name || 'Fuel Pump',
      payment_mode: fl.payment_mode || 'Fleet Card / Cash',
      gstin: '',
      invoice_no: fl.bill_number || '-',
      description: `${fl.litres || fl.quantity || 0} L diesel`,
      amount: amt,
      receipt_url: fl.receipt_url || '',
      source: 'Fuel Tracker',
    });
  }

  for (const jc of Array.isArray(jobCards) ? jobCards : []) {
    if (String(jc.status || '').toUpperCase() !== 'CLOSED') continue;
    if (jc.pushed_to_expense || pushedJobCardIds.has(String(jc.id))) continue;
    const dt = toDateStr(jc.closed_at || jc.created_at);
    if (!inDateRange(dt, from, to)) continue;
    if (truck !== 'all' && jc.truck_number !== truck) continue;
    const amt = Number(jc.total_cost || jc.estimated_cost || 0) || 0;
    if (amt <= 0) continue;

    ledger.push({
      id: `jc_${jc.id}`,
      date: dt || '-',
      category: 'Maintenance & Repairs',
      subcategory: jc.service_type || 'Workshop Job',
      truck_number: jc.truck_number || 'Truck',
      vendor: jc.vendor_name || jc.workshop_name || 'Workshop',
      payment_mode: 'Workshop Account',
      gstin: '',
      invoice_no: jc.job_card_number || '-',
      description: jc.service_type || jc.notes || 'Maintenance Job Card',
      amount: amt,
      receipt_url: jc.bill_url || '',
      source: 'Fleet Maintenance',
    });
  }

  // Direct Trip Costs (only if trip has explicit cost fields not in expenses)
  for (const t of filteredTrips) {
    const dt = toDateStr(t.date || t.created);
    const directItems = [
      ['Fuel & Diesel', 'Trip Diesel', Number(t.diesel_cost || t.fuel_expense || 0)],
      ['Toll & FASTag', 'Trip Toll', Number(t.toll_cost || t.toll_expense || 0)],
      ['Driver Allowance', 'Driver Bata', Number(t.driver_bata || t.driver_allowance || 0)],
      ['En-Route Expense', 'Trip Misc', Number(t.enroute_expenses || 0)],
      ['Subcontractor Freight', 'Market Hired Lorry', Number(t.vendor_payout || t.subcontractor_freight || 0)],
    ];
    for (const [cat, sub, amt] of directItems) {
      if (amt <= 0) continue;
      if (cat === 'Fuel & Diesel' && linkedFuelKeys.has(`${String(t.truck_number || '').toLowerCase()}|${dt}|${Math.round(amt)}`)) continue;
      ledger.push({
        id: `tripexp_${t.id}_${sub}`,
        date: dt || '-',
        category: cat,
        subcategory: sub,
        truck_number: t.truck_number || 'Truck',
        vendor: t.driver_name || t.vendor_name || '-',
        payment_mode: 'Trip Settlement',
        gstin: '',
        invoice_no: t.lr_number || t.trip_number || '-',
        description: `${t.route || 'Trip'} (${sub})`,
        amount: amt,
        receipt_url: '',
        source: 'Trip Logs',
      });
    }
  }

  // Payroll salaries in period
  for (const p of payroll || []) {
    const payDate = toDateStr(p.payment_date || p.created || (p.payroll_year ? `${p.payroll_year}-${String(p.payroll_month || 1).padStart(2, '0')}-05` : ''));
    if (!inDateRange(payDate, from, to)) continue;
    const amt = Number(p.net_salary || p.base_salary || 0) || 0;
    if (amt <= 0) continue;
    ledger.push({
      id: `pay_${p.id}`,
      date: payDate || '-',
      category: 'Payroll & Salaries',
      subcategory: 'Staff / Driver Salary',
      truck_number: 'Fleet Wide',
      vendor: p.employee_name || 'Employee',
      payment_mode: 'Bank Transfer',
      gstin: '',
      invoice_no: '-',
      description: `Salary ${p.payroll_month || ''}/${p.payroll_year || ''}`,
      amount: amt,
      receipt_url: '',
      source: 'Payroll',
    });
  }

  let grossRevenue = 0;
  let totalDistanceKm = 0;
  const normalizedTrips = [];
  const needsReviewTrips = [];

  for (const t of filteredTrips) {
    const rev = Number(t.revenue || t.freight_amount || 0) || 0;
    const dist = resolveTripDistance(t);
    const adv = Number(t.advance_received_from_client || t.client_advance_amount || t.advance_received || 0) || 0;
    const bal = t.client_balance_amount !== undefined ? Number(t.client_balance_amount || 0) : Math.max(0, rev - adv);
    const tds = Number(t.tds_amount || 0) || 0;
    const cl = clientMap.get(t.client_id);
    const clientName = cl ? (cl.company_name || cl.client_name) : (t.client_name || t.client_id || 'Direct Shipper');
    const podOk = Boolean(t.pod_url || t.pod_document || ['verified', 'uploaded', 'received', 'delivered'].includes(String(t.pod_status || '').toLowerCase()));

    const reviewReasons = [];
    if (dist <= 0) reviewReasons.push('Missing KM');
    if (rev <= 0) reviewReasons.push('Missing Freight ₹');
    if (!podOk) reviewReasons.push('Pending POD');

    grossRevenue += rev;
    totalDistanceKm += dist;

    const row = {
      id: t.id,
      date: toDateStr(t.date || t.created) || '-',
      lr_number: t.lr_number || t.trip_number || `TRP-${String(t.id).slice(-6).toUpperCase()}`,
      truck_number: t.truck_number || '-',
      driver_name: t.driver_name || '-',
      client_id: t.client_id || '',
      client_name: clientName,
      client_gstin: cl?.gst_number || cl?.gstin || '',
      route: t.route || [t.origin, t.destination].filter(Boolean).join(' → ') || '-',
      distance_km: Math.round(dist * 10) / 10,
      revenue: rev,
      advance_received: adv,
      tds_amount: tds,
      balance_amount: bal,
      pod_status: podOk ? (t.pod_status || 'Uploaded') : 'Pending',
      trip_status: t.trip_status || 'Completed',
      needs_review: reviewReasons.length > 0,
      review_reasons: reviewReasons,
    };
    normalizedTrips.push(row);
    if (row.needs_review) needsReviewTrips.push(row);
  }

  const operatingExpenses = ledger.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const netProfit = grossRevenue - operatingExpenses;
  const costPerKm = totalDistanceKm > 0 ? Math.round((operatingExpenses / totalDistanceKm) * 100) / 100 : 0;
  const revenuePerKm = totalDistanceKm > 0 ? Math.round((grossRevenue / totalDistanceKm) * 100) / 100 : 0;

  // Vehicle Profitability
  const truckAgg = new Map();
  for (const tr of trucks || []) {
    const no = tr.truck_number || tr.registration_number || tr.name;
    if (no) truckAgg.set(no, { truck_number: no, trips: 0, distance_km: 0, revenue: 0, fuel_cost: 0, maintenance_cost: 0, other_cost: 0 });
  }
  for (const t of normalizedTrips) {
    const key = t.truck_number || 'Unassigned';
    if (!truckAgg.has(key)) truckAgg.set(key, { truck_number: key, trips: 0, distance_km: 0, revenue: 0, fuel_cost: 0, maintenance_cost: 0, other_cost: 0 });
    const a = truckAgg.get(key);
    a.trips += 1;
    a.distance_km += t.distance_km;
    a.revenue += t.revenue;
  }
  for (const e of ledger) {
    const key = e.truck_number || 'Fleet Wide';
    if (!truckAgg.has(key)) truckAgg.set(key, { truck_number: key, trips: 0, distance_km: 0, revenue: 0, fuel_cost: 0, maintenance_cost: 0, other_cost: 0 });
    const a = truckAgg.get(key);
    const c = String(e.category || '').toLowerCase();
    if (c.includes('fuel') || c.includes('diesel')) a.fuel_cost += e.amount;
    else if (c.includes('maint') || c.includes('repair')) a.maintenance_cost += e.amount;
    else a.other_cost += e.amount;
  }
  const vehicleProfitability = Array.from(truckAgg.values()).map((v) => {
    const totalCost = v.fuel_cost + v.maintenance_cost + v.other_cost;
    return {
      ...v,
      total_cost: Math.round(totalCost),
      cpk: v.distance_km > 0 ? Math.round((totalCost / v.distance_km) * 100) / 100 : 0,
      net_surplus: Math.round(v.revenue - totalCost),
    };
  });

  // Client Receivables
  const clientAgg = new Map();
  for (const t of normalizedTrips) {
    const key = t.client_name || 'Direct Shipper';
    if (!clientAgg.has(key)) clientAgg.set(key, { client_name: key, gstin: t.client_gstin || '', trips: 0, billed_revenue: 0, collected: 0, tds: 0, pending_balance: 0 });
    const c = clientAgg.get(key);
    c.trips += 1;
    c.billed_revenue += t.revenue;
    c.collected += t.advance_received;
    c.tds += t.tds_amount;
    c.pending_balance += t.balance_amount;
  }
  const clientReceivables = Array.from(clientAgg.values());

  // GTA GST Register
  const gstRegister = normalizedTrips.map((t) => ({
    date: t.date,
    invoice_lr_number: t.lr_number,
    client_name: t.client_name,
    client_gstin: t.client_gstin || 'Unregistered / B2C',
    taxable_freight: t.revenue,
    tax_regime: t.client_gstin ? 'RCM (5% Payable by Recipient)' : 'Forward Charge (5% / 12%)',
    gst_amount: t.client_gstin ? 0 : Math.round(t.revenue * 0.05),
  }));

  return {
    period: { from: from || 'All', to: to || 'All' },
    company,
    kpis: {
      totalTrips: normalizedTrips.length,
      grossRevenue: Math.round(grossRevenue),
      operatingExpenses: Math.round(operatingExpenses),
      netProfit: Math.round(netProfit),
      marginPct: grossRevenue > 0 ? Math.round((netProfit / grossRevenue) * 1000) / 10 : 0,
      totalDistanceKm: Math.round(totalDistanceKm),
      costPerKm,
      revenuePerKm,
      needsReviewCount: needsReviewTrips.length,
    },
    trips: normalizedTrips,
    needsReviewTrips,
    expenseLedger: ledger,
    vehicleProfitability,
    clientReceivables,
    gstRegister,
  };
}

export async function buildCaAuditWorkbookBuffer({ from = '', to = '' } = {}) {
  const summary = await getReportsSummary({ from, to });
  const wb = XLSX.utils.book_new();

  // Sheet 1: Executive P&L Summary
  const catTotals = {};
  for (const e of summary.expenseLedger) {
    catTotals[e.category] = (catTotals[e.category] || 0) + e.amount;
  }
  const sheet1Rows = [
    { Metric: 'Company Name', Value: summary.company?.company_name || 'JAI BHAVANI CARGO' },
    { Metric: 'GSTIN', Value: summary.company?.gstin || '-' },
    { Metric: 'PAN', Value: summary.company?.pan || '-' },
    { Metric: 'Reporting Period', Value: `${summary.period.from} to ${summary.period.to}` },
    { Metric: 'Total Trips', Value: summary.kpis.totalTrips },
    { Metric: 'Total Distance (KM)', Value: summary.kpis.totalDistanceKm },
    { Metric: 'Gross Freight Revenue (₹)', Value: summary.kpis.grossRevenue },
    ...Object.entries(catTotals).map(([k, v]) => ({ Metric: `Expense — ${k} (₹)`, Value: Math.round(v) })),
    { Metric: 'Total Operating Expenses (₹)', Value: summary.kpis.operatingExpenses },
    { Metric: 'Net Operating Profit / Surplus (₹)', Value: summary.kpis.netProfit },
    { Metric: 'Fleet Operating CPK (₹/KM)', Value: summary.kpis.costPerKm },
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sheet1Rows), '1_Executive_PnL_Summary');

  // Sheet 2: Complete Trip Register
  const sheet2 = summary.trips.map((t) => ({
    Date: t.date,
    'LR / Trip #': t.lr_number,
    'Vehicle #': t.truck_number,
    Driver: t.driver_name,
    Client: t.client_name,
    Route: t.route,
    'Distance (KM)': t.distance_km,
    'Freight (₹)': t.revenue,
    'Advance (₹)': t.advance_received,
    'Balance (₹)': t.balance_amount,
    'POD Status': t.pod_status,
    Status: t.trip_status,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sheet2.length ? sheet2 : [{ Info: 'No trips in selected period' }]), '2_Complete_Trip_Register');

  // Sheet 3: Itemized Expense Ledger
  const sheet3 = summary.expenseLedger.map((e) => ({
    Date: e.date,
    Category: e.category,
    Subcategory: e.subcategory,
    'Vehicle / Scope': e.truck_number,
    Vendor: e.vendor,
    'Payment Mode': e.payment_mode,
    GSTIN: e.gstin || '-',
    'Invoice #': e.invoice_no,
    Description: e.description,
    'Amount (₹)': e.amount,
    Source: e.source,
    'Receipt URL': e.receipt_url || '-',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sheet3.length ? sheet3 : [{ Info: 'No expenses in selected period' }]), '3_Itemized_Expense_Ledger');

  // Sheet 4: Vehicle Profitability
  const sheet4 = summary.vehicleProfitability.map((v) => ({
    'Vehicle #': v.truck_number,
    Trips: v.trips,
    'Distance (KM)': Math.round(v.distance_km),
    'Revenue (₹)': Math.round(v.revenue),
    'Diesel Cost (₹)': Math.round(v.fuel_cost),
    'Maintenance Cost (₹)': Math.round(v.maintenance_cost),
    'Other Cost (₹)': Math.round(v.other_cost),
    'Total Cost (₹)': v.total_cost,
    'CPK (₹/KM)': v.cpk,
    'Net Surplus (₹)': v.net_surplus,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sheet4.length ? sheet4 : [{ Info: 'No vehicle data' }]), '4_Vehicle_Profitability');

  // Sheet 5: Client Receivables Ledger
  const sheet5 = summary.clientReceivables.map((c) => ({
    Client: c.client_name,
    GSTIN: c.gstin || '-',
    Trips: c.trips,
    'Billed Freight (₹)': Math.round(c.billed_revenue),
    'Collected (₹)': Math.round(c.collected),
    'TDS (₹)': Math.round(c.tds),
    'Pending Balance (₹)': Math.round(c.pending_balance),
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sheet5.length ? sheet5 : [{ Info: 'No client receivables' }]), '5_Client_Receivables_Ledger');

  // Sheet 6: GTA GST Register
  const sheet6 = summary.gstRegister.map((g) => ({
    Date: g.date,
    'Invoice / LR #': g.invoice_lr_number,
    Client: g.client_name,
    'Client GSTIN': g.client_gstin,
    'Taxable Freight (₹)': g.taxable_freight,
    'GST Regime': g.tax_regime,
    'GST Amount (₹)': g.gst_amount,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sheet6.length ? sheet6 : [{ Info: 'No GST records' }]), '6_GTA_GST_Register');

  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  return { buffer, summary };
}

function readTokens() {
  try {
    if (fs.existsSync(TOKENS_FILE)) return JSON.parse(fs.readFileSync(TOKENS_FILE, 'utf8'));
  } catch (_) {}
  return {};
}

function writeTokens(map) {
  try {
    const dir = path.dirname(TOKENS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(TOKENS_FILE, JSON.stringify(map, null, 2), 'utf8');
  } catch (_) {}
}

export function createCaShareToken({ from = '', to = '', label = 'Audit Pack' } = {}) {
  const token = crypto.randomBytes(18).toString('hex');
  const map = readTokens();
  map[token] = {
    from,
    to,
    label,
    expiresAt: Date.now() + 72 * 3600 * 1000,
  };
  writeTokens(map);
  return { token, expiresAt: map[token].expiresAt };
}

export function getCaShareToken(token) {
  const map = readTokens();
  const entry = map[String(token || '')];
  if (!entry || Date.now() > entry.expiresAt) return null;
  return entry;
}
