import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import { getWorkforceDb } from './supabaseWorkforceClient.js';
import { ingestEvent } from './auditService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../../../data');
const LEDGER_FILE = path.join(DATA_DIR, 'cashbook_ledger.json');

export const DEFAULT_ACCOUNTS = [
  { id: 'office_petty_cash', name: 'Office Petty Cash', account_type: 'PETTY_CASH', opening_balance_paise: 0 },
  { id: 'company_vault', name: 'Company Vault', account_type: 'VAULT', opening_balance_paise: 0 },
  { id: 'bank_account', name: 'Bank Account', account_type: 'BANK', opening_balance_paise: 0 },
  { id: 'driver_imprest', name: 'Driver Imprest', account_type: 'IMPREST', opening_balance_paise: 0 },
];

export const VALID_ENTRY_TYPES = new Set(['CREDIT', 'DEBIT']);
export const VALID_STATUSES = new Set(['POSTED', 'VOIDED']);

export function toPaise(amountRupees) {
  const num = Number(amountRupees);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

function readLocalStore() {
  try {
    if (fs.existsSync(LEDGER_FILE)) {
      const data = JSON.parse(fs.readFileSync(LEDGER_FILE, 'utf8'));
      if (data && Array.isArray(data.entries)) {
        return {
          accounts: Array.isArray(data.accounts) && data.accounts.length > 0 ? data.accounts : [...DEFAULT_ACCOUNTS],
          entries: data.entries,
          reconciliations: Array.isArray(data.reconciliations) ? data.reconciliations : [],
          pbSynced: Boolean(data.pbSynced),
          voucherSeq: Number(data.voucherSeq || data.entries.length || 0),
        };
      }
    }
  } catch (err) {
    logger.warn('[CashbookLedger] Local read error:', err.message);
  }
  return {
    accounts: DEFAULT_ACCOUNTS.map((a) => ({ ...a })),
    entries: [],
    reconciliations: [],
    pbSynced: false,
    voucherSeq: 0,
  };
}

function writeLocalStore(store) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(LEDGER_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch (err) {
    logger.warn('[CashbookLedger] Local write error:', err.message);
  }
}

function nextVoucher(store, dateStr) {
  const yr = String(dateStr || new Date().toISOString()).slice(0, 4) || String(new Date().getFullYear());
  store.voucherSeq = Number(store.voucherSeq || 0) + 1;
  return `JBC-CB-${yr}-${String(store.voucherSeq).padStart(4, '0')}`;
}

/**
 * One-time idempotent sync of legacy PocketBase `cashbook` rows into integer-paise entries.
 * Never duplicates rows (keyed on reference_type='LEGACY_PB', reference_id=row.id).
 */
async function ensurePbSynced(store) {
  if (store.pbSynced) return;
  try {
    const pbRows = await pb.collection('cashbook').getFullList({ sort: 'date,created', $autoCancel: false }).catch(() => []);
    for (const r of pbRows) {
      const amtPaise = Math.abs(toPaise(r.amount));
      const isOpening = r.description === 'Opening Balance' || r.reference_type === 'opening_balance';
      const isCredit = /^(income|credit)$/i.test(String(r.transaction_type || ''));
      if (isOpening) {
        const acct = store.accounts.find((a) => a.id === 'office_petty_cash');
        if (acct && amtPaise > 0) {
          acct.opening_balance_paise += isCredit ? amtPaise : -amtPaise;
        }
        continue;
      }
      if (amtPaise <= 0) continue;
      const entryType = isCredit ? 'CREDIT' : 'DEBIT';
      const refId = String(r.id);
      const exists = store.entries.some(
        (e) => e.reference_type === 'LEGACY_PB' && e.reference_id === refId && e.entry_type === entryType && e.status === 'POSTED'
      );
      if (exists) continue;
      const txnDate = String(r.date || r.created || new Date().toISOString()).slice(0, 10);
      store.entries.push({
        id: crypto.randomUUID(),
        voucher_no: nextVoucher(store, txnDate),
        account_id: 'office_petty_cash',
        txn_date: txnDate,
        entry_type: entryType,
        amount_paise: amtPaise,
        category: String(r.category || 'Manual'),
        description: String(r.description || 'Cashbook Entry'),
        notes: String(r.notes || ''),
        reference_type: 'LEGACY_PB',
        reference_id: refId,
        contra_group_id: null,
        status: 'POSTED',
        voided_by: null,
        void_reason: null,
        voided_at: null,
        created_by: String(r.added_by || 'legacy'),
        created_at: r.created || new Date().toISOString(),
      });
    }
    store.pbSynced = true;
    writeLocalStore(store);
  } catch (err) {
    logger.warn('[CashbookLedger] Legacy PB sync notice:', err.message);
  }
}

/**
 * Deterministic integer-paise window calculation (matches SQL OVER (PARTITION BY account_id ORDER BY txn_date ASC, created_at ASC, id ASC))
 */
function computeWindowBalances(accounts, entries) {
  const acctMap = new Map(accounts.map((a) => [a.id, a]));
  const runningByAcct = new Map(accounts.map((a) => [a.id, Number(a.opening_balance_paise || 0)]));

  const asc = [...entries].sort((a, b) => {
    const dCmp = String(a.txn_date || '').localeCompare(String(b.txn_date || ''));
    if (dCmp !== 0) return dCmp;
    const cCmp = String(a.created_at || '').localeCompare(String(b.created_at || ''));
    if (cCmp !== 0) return cCmp;
    return String(a.id || '').localeCompare(String(b.id || ''));
  });

  const enriched = asc.map((e) => {
    const cur = runningByAcct.get(e.account_id) ?? 0;
    let next = cur;
    if (e.status === 'POSTED') {
      const amt = Math.round(Number(e.amount_paise || 0));
      next = e.entry_type === 'CREDIT' ? cur + amt : cur - amt;
      runningByAcct.set(e.account_id, next);
    }
    return {
      ...e,
      account_name: acctMap.get(e.account_id)?.name || e.account_id,
      running_balance_paise: next,
    };
  });

  const accountBalances = accounts.map((a) => ({
    ...a,
    current_balance_paise: runningByAcct.get(a.id) ?? 0,
  }));

  return { enrichedAsc: enriched, accountBalances };
}

export async function getCashbookLedger({
  account_id = 'all',
  dateFrom = '',
  dateTo = '',
  entry_type = 'all',
  category = 'all',
  status = 'POSTED',
  search = '',
} = {}) {
  const store = readLocalStore();
  await ensurePbSynced(store);

  const { enrichedAsc, accountBalances } = computeWindowBalances(store.accounts, store.entries);

  const acctFilter = String(account_id || 'all');
  const typeFilter = String(entry_type || 'all').toUpperCase();
  const statusFilter = String(status || 'POSTED').toUpperCase();
  const catFilter = String(category || 'all').toLowerCase();
  const qNorm = String(search || '').trim().toLowerCase();

  // Compute true Opening Balance strictly from account opening + POSTED entries before dateFrom
  let openingBalancePaise = 0;
  for (const a of store.accounts) {
    if (acctFilter === 'all' || a.id === acctFilter) {
      openingBalancePaise += Number(a.opening_balance_paise || 0);
    }
  }
  if (dateFrom) {
    for (const e of enrichedAsc) {
      if (e.status !== 'POSTED') continue;
      if (acctFilter !== 'all' && e.account_id !== acctFilter) continue;
      if (String(e.txn_date) < String(dateFrom)) {
        openingBalancePaise += e.entry_type === 'CREDIT' ? Number(e.amount_paise) : -Number(e.amount_paise);
      }
    }
  }

  const filtered = enrichedAsc.filter((e) => {
    if (acctFilter !== 'all' && e.account_id !== acctFilter) return false;
    if (statusFilter !== 'ALL' && e.status !== statusFilter) return false;
    if (typeFilter !== 'ALL' && e.entry_type !== typeFilter) return false;
    if (catFilter !== 'all' && String(e.category || '').toLowerCase() !== catFilter) return false;
    if (dateFrom && String(e.txn_date) < String(dateFrom)) return false;
    if (dateTo && String(e.txn_date) > String(dateTo)) return false;
    if (qNorm) {
      const hay = `${e.voucher_no} ${e.description} ${e.category} ${e.notes} ${e.reference_type} ${e.reference_id} ${e.account_name}`.toLowerCase();
      if (!hay.includes(qNorm)) return false;
    }
    return true;
  });

  // Summary strictly over POSTED rows in the active filter window (never double-counts voided!)
  let totalCreditsPaise = 0;
  let totalDebitsPaise = 0;
  for (const e of filtered) {
    if (e.status !== 'POSTED') continue;
    if (e.entry_type === 'CREDIT') totalCreditsPaise += Number(e.amount_paise);
    else totalDebitsPaise += Number(e.amount_paise);
  }
  const netCashFlowPaise = totalCreditsPaise - totalDebitsPaise;
  const closingBalancePaise = openingBalancePaise + netCashFlowPaise;

  // Return newest-first for ledger table
  const entriesDesc = [...filtered].reverse();

  return {
    accounts: accountBalances,
    summary: {
      openingBalancePaise,
      totalCreditsPaise,
      totalDebitsPaise,
      netCashFlowPaise,
      closingBalancePaise,
    },
    entries: entriesDesc,
    reconciliations: store.reconciliations.slice(0, 30),
  };
}

export async function createCashbookEntry(payload, actor = {}) {
  const store = readLocalStore();
  await ensurePbSynced(store);

  const accountId = String(payload.account_id || 'office_petty_cash');
  if (!store.accounts.some((a) => a.id === accountId)) {
    const err = new Error(`Unknown account "${accountId}".`);
    err.statusCode = 400;
    throw err;
  }
  const entryType = String(payload.entry_type || '').toUpperCase();
  if (!VALID_ENTRY_TYPES.has(entryType)) {
    const err = new Error('entry_type must be CREDIT or DEBIT.');
    err.statusCode = 400;
    throw err;
  }
  const amountPaise = payload.amount_paise !== undefined
    ? Math.round(Number(payload.amount_paise))
    : toPaise(payload.amount);
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    const err = new Error('Amount must be strictly greater than zero.');
    err.statusCode = 400;
    throw err;
  }

  const refType = String(payload.reference_type || 'MANUAL').toUpperCase();
  const refId = String(payload.reference_id || '').trim();
  if (refId) {
    const dup = store.entries.find(
      (e) => e.status === 'POSTED' && e.reference_type === refType && e.reference_id === refId && e.entry_type === entryType
    );
    if (dup) {
      const err = new Error(`Duplicate Cashbook entry blocked: ${refType} #${refId} (${entryType}) already posted as ${dup.voucher_no}.`);
      err.statusCode = 409;
      throw err;
    }
  }

  const txnDate = String(payload.txn_date || new Date().toISOString()).slice(0, 10);
  const entry = {
    id: crypto.randomUUID(),
    voucher_no: nextVoucher(store, txnDate),
    account_id: accountId,
    txn_date: txnDate,
    entry_type: entryType,
    amount_paise: amountPaise,
    category: String(payload.category || 'Manual').trim(),
    description: String(payload.description || '').trim() || `${entryType} Entry`,
    notes: String(payload.notes || '').trim(),
    reference_type: refType,
    reference_id: refId,
    contra_group_id: payload.contra_group_id || null,
    status: 'POSTED',
    voided_by: null,
    void_reason: null,
    voided_at: null,
    created_by: actor.name || actor.email || actor.id || 'staff',
    created_at: new Date().toISOString(),
  };

  store.entries.push(entry);
  writeLocalStore(store);

  // Mirror to Supabase if configured (non-blocking if migration not yet run)
  try {
    const db = getWorkforceDb();
    if (db) await db.insert('cashbook_entries', entry).catch(() => {});
  } catch (_) {}

  return entry;
}

export async function createContraTransfer(payload, actor = {}) {
  const store = readLocalStore();
  await ensurePbSynced(store);

  const fromAcct = String(payload.from_account_id || '');
  const toAcct = String(payload.to_account_id || '');
  if (!fromAcct || !toAcct || fromAcct === toAcct) {
    const err = new Error('Select two different accounts for Contra Transfer.');
    err.statusCode = 400;
    throw err;
  }
  if (!store.accounts.some((a) => a.id === fromAcct) || !store.accounts.some((a) => a.id === toAcct)) {
    const err = new Error('Invalid source or destination account.');
    err.statusCode = 400;
    throw err;
  }
  const amountPaise = payload.amount_paise !== undefined
    ? Math.round(Number(payload.amount_paise))
    : toPaise(payload.amount);
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    const err = new Error('Contra transfer amount must be greater than zero.');
    err.statusCode = 400;
    throw err;
  }

  const contraGroupId = crypto.randomUUID();
  const txnDate = String(payload.txn_date || new Date().toISOString()).slice(0, 10);
  const nowIso = new Date().toISOString();
  const fromName = store.accounts.find((a) => a.id === fromAcct)?.name || fromAcct;
  const toName = store.accounts.find((a) => a.id === toAcct)?.name || toAcct;
  const desc = String(payload.description || '').trim() || `Contra Transfer: ${fromName} → ${toName}`;

  const debitLeg = {
    id: crypto.randomUUID(),
    voucher_no: nextVoucher(store, txnDate),
    account_id: fromAcct,
    txn_date: txnDate,
    entry_type: 'DEBIT',
    amount_paise: amountPaise,
    category: 'Contra Transfer',
    description: desc,
    notes: String(payload.notes || '').trim(),
    reference_type: 'CONTRA',
    reference_id: contraGroupId,
    contra_group_id: contraGroupId,
    status: 'POSTED',
    voided_by: null,
    void_reason: null,
    voided_at: null,
    created_by: actor.name || actor.email || actor.id || 'staff',
    created_at: nowIso,
  };

  const creditLeg = {
    id: crypto.randomUUID(),
    voucher_no: nextVoucher(store, txnDate),
    account_id: toAcct,
    txn_date: txnDate,
    entry_type: 'CREDIT',
    amount_paise: amountPaise,
    category: 'Contra Transfer',
    description: desc,
    notes: String(payload.notes || '').trim(),
    reference_type: 'CONTRA',
    reference_id: contraGroupId,
    contra_group_id: contraGroupId,
    status: 'POSTED',
    voided_by: null,
    void_reason: null,
    voided_at: null,
    created_by: actor.name || actor.email || actor.id || 'staff',
    created_at: nowIso,
  };

  store.entries.push(debitLeg, creditLeg);
  writeLocalStore(store);

  return { contra_group_id: contraGroupId, debitLeg, creditLeg };
}

export async function voidCashbookEntry(id, voidReason, actor = {}) {
  const store = readLocalStore();
  await ensurePbSynced(store);

  const reason = String(voidReason || '').trim();
  if (!reason) {
    const err = new Error('void_reason is required to reverse/void a posted entry.');
    err.statusCode = 400;
    throw err;
  }

  const target = store.entries.find((e) => e.id === id);
  if (!target) {
    const err = new Error('Cashbook entry not found.');
    err.statusCode = 404;
    throw err;
  }
  if (target.status === 'VOIDED') {
    const err = new Error('Entry is already voided.');
    err.statusCode = 409;
    throw err;
  }

  const nowIso = new Date().toISOString();
  const actorName = actor.name || actor.email || actor.id || 'staff';
  const toVoid = target.contra_group_id
    ? store.entries.filter((e) => e.contra_group_id === target.contra_group_id && e.status === 'POSTED')
    : [target];

  for (const row of toVoid) {
    row.status = 'VOIDED';
    row.voided_by = actorName;
    row.void_reason = reason;
    row.voided_at = nowIso;
  }
  writeLocalStore(store);

  try {
    await ingestEvent({
      actor_id: actor.id || 'staff',
      actor_name: actorName,
      actor_role: actor.role || 'admin',
      entity_type: 'cashbook_entries',
      entity_id: target.voucher_no,
      action: 'CASHBOOK_ENTRY_VOIDED',
      outcome: 'SUCCESS',
      details: {
        entry_id: target.id,
        voucher_no: target.voucher_no,
        amount_paise: target.amount_paise,
        void_reason: reason,
        voided_count: toVoid.length,
      },
    });
  } catch (_) {}

  return { voided: toVoid };
}

export async function saveDailyReconciliation(payload, actor = {}) {
  const store = readLocalStore();
  await ensurePbSynced(store);

  const accountId = String(payload.account_id || 'office_petty_cash');
  const reconcileDate = String(payload.reconcile_date || new Date().toISOString()).slice(0, 10);
  const ledger = await getCashbookLedger({ account_id: accountId, dateTo: reconcileDate, status: 'POSTED' });
  const expectedPaise = ledger.summary.closingBalancePaise;

  const denoms = payload.denominations_json || {};
  const calcPaise =
    ((Number(denoms[500] || 0) * 500) +
      (Number(denoms[200] || 0) * 200) +
      (Number(denoms[100] || 0) * 100) +
      (Number(denoms[50] || 0) * 50) +
      (Number(denoms[20] || 0) * 20) +
      (Number(denoms[10] || 0) * 10)) * 100;

  const physicalPaise = payload.physical_cash_paise !== undefined
    ? Math.round(Number(payload.physical_cash_paise))
    : calcPaise;

  const rec = {
    id: crypto.randomUUID(),
    account_id: accountId,
    reconcile_date: reconcileDate,
    expected_balance_paise: expectedPaise,
    physical_cash_paise: physicalPaise,
    variance_paise: physicalPaise - expectedPaise,
    denominations_json: denoms,
    closed_by: actor.name || actor.email || actor.id || 'staff',
    notes: String(payload.notes || '').trim(),
    created_at: new Date().toISOString(),
  };

  store.reconciliations.unshift(rec);
  writeLocalStore(store);
  return rec;
}
