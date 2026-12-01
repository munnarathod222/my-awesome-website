/**
 * bankParserService.js (HDFC & Standard Indian Bank CSV / Excel Statement Parser)
 * ─────────────────────────────────────────────────────────────────────────────
 * Parses uploaded HDFC CSV, XLS, and XLSX bank statements into normalized rows,
 * extracts UTR/NEFT/IMPS/RTGS/UPI/CHQ references, computes deterministic SHA-256
 * row fingerprints for overlap deduplication, and checks closing balance continuity.
 */

import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const XLSX = require('xlsx');

function cleanCell(v) {
  if (v === undefined || v === null) return '';
  return String(v).trim();
}

function parseIndianNumber(raw) {
  if (typeof raw === 'number' && !Number.isNaN(raw)) return Number(raw.toFixed(2));
  const cleaned = cleanCell(raw)
    .replace(/,/g, '')
    .replace(/₹/g, '')
    .replace(/INR/gi, '')
    .replace(/\(([\d.]+)\)/, '-$1')
    .replace(/\s*(CR|DR)\s*$/i, '')
    .trim();
  if (!cleaned || cleaned === '-' || cleaned === '--') return 0;
  const num = Number(cleaned);
  return Number.isFinite(num) ? Number(num.toFixed(2)) : 0;
}

function normalizeDateIso(raw) {
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return raw.toISOString().slice(0, 10);
  }
  if (typeof raw === 'number' && raw > 25000 && raw < 80000) {
    // Excel serial date
    const utcMs = Math.round((raw - 25569) * 86400 * 1000);
    return new Date(utcMs).toISOString().slice(0, 10);
  }
  const s = cleanCell(raw);
  if (!s) return null;

  // YYYY-MM-DD
  const isoMatch = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }

  // DD/MM/YY or DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const mon = dmyMatch[2].padStart(2, '0');
    let yr = dmyMatch[3];
    if (yr.length === 2) yr = Number(yr) >= 70 ? `19${yr}` : `20${yr}`;
    if (Number(mon) >= 1 && Number(mon) <= 12 && Number(day) >= 1 && Number(day) <= 31) {
      return `${yr}-${mon}-${day}`;
    }
  }
  return null;
}

/**
 * Extracts structured payment mode and normalized UTR / Reference code from HDFC Narration + Chq./Ref.No.
 */
export function extractPaymentReference(narration = '', chqRefNo = '') {
  const cleanRef = cleanCell(chqRefNo).replace(/^0+/, '');
  const upperNarr = cleanCell(narration).toUpperCase();

  let paymentMode = 'OTHER';
  if (upperNarr.includes('NEFT')) paymentMode = 'NEFT';
  else if (upperNarr.includes('RTGS')) paymentMode = 'RTGS';
  else if (upperNarr.includes('IMPS')) paymentMode = 'IMPS';
  else if (upperNarr.includes('UPI')) paymentMode = 'UPI';
  else if (upperNarr.includes('FASTAG')) paymentMode = 'FASTAG';
  else if (upperNarr.includes('POS') || upperNarr.includes('DEBIT CARD')) paymentMode = 'CARD';
  else if (upperNarr.includes('CHQ') || upperNarr.includes('CHEQUE')) paymentMode = 'CHEQUE';

  // Priority extraction patterns in HDFC statements:
  // NEFT Cr-HDFC0000240-CLIENT NAME-HDFCH52024... or IMPS-433512987654-... or UPI-4335...
  const candidates = [];

  if (cleanRef && cleanRef.length >= 6 && !/^0+$/.test(cleanRef)) {
    candidates.push(cleanRef.toUpperCase());
  }

  const hdfcUtr = upperNarr.match(/\b([A-Z]{4}[A-Z0-9]\d{10,18})\b/);
  if (hdfcUtr) candidates.push(hdfcUtr[1]);

  const rrn12 = upperNarr.match(/(?:IMPS|UPI|NEFT|RTGS|REF|UTR)[-:\s/]*([A-Z0-9]{10,22})/);
  if (rrn12) candidates.push(rrn12[1]);

  const num12 = upperNarr.match(/\b(\d{12,18})\b/);
  if (num12) candidates.push(num12[1]);

  const extractedUtr = candidates.find((c) => c && c.length >= 6) || cleanRef || '';

  return { paymentMode, extractedUtr };
}

function findHeaderRowIndex(matrix) {
  for (let i = 0; i < Math.min(matrix.length, 40); i++) {
    const joined = (matrix[i] || []).map((c) => cleanCell(c).toLowerCase()).join('|');
    const hasDate = joined.includes('date');
    const hasNarr = joined.includes('narration') || joined.includes('particular') || joined.includes('description') || joined.includes('remarks');
    const hasAmt = joined.includes('withdrawal') || joined.includes('debit') || joined.includes('deposit') || joined.includes('credit') || joined.includes('amount');
    if (hasDate && hasNarr && hasAmt) return i;
  }
  return -1;
}

function resolveColumns(headerRow) {
  const map = {};
  headerRow.forEach((rawCol, idx) => {
    const c = cleanCell(rawCol).toLowerCase().replace(/\s+/g, ' ');
    if (map.txnDate === undefined && (c === 'date' || c.includes('txn date') || c.includes('transaction date') || c.includes('tran date'))) {
      map.txnDate = idx;
    } else if (map.valueDate === undefined && (c.includes('value dt') || c.includes('value date'))) {
      map.valueDate = idx;
    } else if (map.narration === undefined && (c.includes('narration') || c.includes('particular') || c.includes('description') || c.includes('remarks'))) {
      map.narration = idx;
    } else if (map.refNo === undefined && (c.includes('chq') || c.includes('ref') || c.includes('utr') || c.includes('cheque'))) {
      map.refNo = idx;
    } else if (map.withdrawal === undefined && (c.includes('withdrawal') || c.includes('debit') || c.includes('dr amt'))) {
      map.withdrawal = idx;
    } else if (map.deposit === undefined && (c.includes('deposit') || c.includes('credit') || c.includes('cr amt'))) {
      map.deposit = idx;
    } else if (map.amount === undefined && (c === 'amount' || c.includes('txn amount'))) {
      map.amount = idx;
    } else if (map.drCr === undefined && (c === 'dr/cr' || c === 'type' || c === 'cr/dr')) {
      map.drCr = idx;
    } else if (map.closingBalance === undefined && (c.includes('closing') || c.includes('balance'))) {
      map.closingBalance = idx;
    }
  });
  return map;
}

export function parseBankStatementBuffer(buffer, fileName = 'statement.csv', accountLast4 = '0001') {
  const ext = String(fileName).split('.').pop().toLowerCase();
  const fileType = ext === 'xlsx' ? 'xlsx' : ext === 'xls' ? 'xls' : 'csv';
  const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');

  const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: false });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw Object.assign(new Error('Uploaded bank statement file contains no sheets or rows.'), { status: 400 });
  }

  const sheet = workbook.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  const headerIdx = findHeaderRowIndex(matrix);
  if (headerIdx < 0) {
    throw Object.assign(
      new Error('Could not detect HDFC/Bank statement header row (expected Date, Narration/Particulars, Withdrawal/Deposit columns).'),
      { status: 400 }
    );
  }

  const cols = resolveColumns(matrix[headerIdx]);
  const rows = [];
  const dayOccurrenceMap = new Map();

  for (let r = headerIdx + 1; r < matrix.length; r++) {
    const line = matrix[r] || [];
    if (line.every((c) => cleanCell(c) === '')) continue;

    const narration = cleanCell(line[cols.narration]);
    if (/^(statement summary|closing balance|opening balance|\*+ end|total)/i.test(narration)) continue;

    const txnDate = normalizeDateIso(line[cols.txnDate]);
    if (!txnDate) continue;

    const valueDate = cols.valueDate !== undefined ? normalizeDateIso(line[cols.valueDate]) : txnDate;
    const chqRefNo = cols.refNo !== undefined ? cleanCell(line[cols.refNo]) : '';

    let direction = null;
    let amount = 0;

    if (cols.withdrawal !== undefined || cols.deposit !== undefined) {
      const dr = cols.withdrawal !== undefined ? parseIndianNumber(line[cols.withdrawal]) : 0;
      const cr = cols.deposit !== undefined ? parseIndianNumber(line[cols.deposit]) : 0;
      if (cr > 0 && dr === 0) {
        direction = 'credit';
        amount = cr;
      } else if (dr > 0 && cr === 0) {
        direction = 'debit';
        amount = dr;
      }
    } else if (cols.amount !== undefined) {
      const amt = parseIndianNumber(line[cols.amount]);
      const drcr = cols.drCr !== undefined ? cleanCell(line[cols.drCr]).toUpperCase() : '';
      if (amt !== 0) {
        direction = (drcr === 'CR' || drcr === 'CREDIT' || (!drcr && amt > 0)) ? 'credit' : 'debit';
        amount = Math.abs(amt);
      }
    }

    if (!direction || amount <= 0) continue;

    const amountPaise = Math.round(amount * 100);
    const closingBalance = cols.closingBalance !== undefined && cleanCell(line[cols.closingBalance]) !== ''
      ? parseIndianNumber(line[cols.closingBalance])
      : null;

    const { paymentMode, extractedUtr } = extractPaymentReference(narration, chqRefNo);
    const normNarr = narration.replace(/\s+/g, ' ').trim().toUpperCase();
    const baseOccKey = `${accountLast4}|${txnDate}|${direction}|${amountPaise}|${extractedUtr}|${normNarr}`;
    const occIdx = (dayOccurrenceMap.get(baseOccKey) || 0) + 1;
    dayOccurrenceMap.set(baseOccKey, occIdx);

    const rowFingerprint = crypto
      .createHash('sha256')
      .update(`${baseOccKey}|#${occIdx}`)
      .digest('hex');

    rows.push({
      txn_date: txnDate,
      value_date: valueDate || txnDate,
      narration,
      chq_ref_no: chqRefNo,
      extracted_utr: extractedUtr,
      payment_mode: paymentMode,
      direction,
      amount: Number((amountPaise / 100).toFixed(2)),
      amount_paise: amountPaise,
      closing_balance: closingBalance,
      row_fingerprint: rowFingerprint,
    });
  }

  if (rows.length === 0) {
    throw Object.assign(new Error('No valid debit/credit bank transactions were found after the header row.'), { status: 400 });
  }

  // Closing balance continuity verification
  const continuityWarnings = [];
  for (let i = 1; i < rows.length; i++) {
    const prev = rows[i - 1];
    const curr = rows[i];
    if (prev.closing_balance === null || curr.closing_balance === null) continue;
    const expected = prev.closing_balance + (curr.direction === 'credit' ? curr.amount : -curr.amount);
    if (Math.abs(expected - curr.closing_balance) > 0.05) {
      continuityWarnings.push({
        row_index: i + 1,
        txn_date: curr.txn_date,
        expected_balance: Number(expected.toFixed(2)),
        actual_balance: curr.closing_balance,
      });
    }
  }

  const dates = rows.map((r) => r.txn_date).sort();
  return {
    fileHash,
    fileType,
    statementFrom: dates[0],
    statementTo: dates[dates.length - 1],
    continuityVerified: continuityWarnings.length === 0,
    continuityWarnings: continuityWarnings.slice(0, 20),
    rows,
  };
}
