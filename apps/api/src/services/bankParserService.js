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

let pdfjsLibPromise = null;
async function getPdfJs() {
  if (!pdfjsLibPromise) {
    pdfjsLibPromise = import('pdfjs-dist/legacy/build/pdf.mjs');
  }
  return pdfjsLibPromise;
}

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
    statementSummary: computeStatementSummary(rows),
    rows,
  };
}

function computeStatementSummary(rows, parsedSummary = {}) {
  let totalCredits = 0;
  let totalDebits = 0;
  let crCount = 0;
  let drCount = 0;
  for (const r of rows) {
    if (r.direction === 'credit') {
      totalCredits += r.amount;
      crCount++;
    } else {
      totalDebits += r.amount;
      drCount++;
    }
  }
  const first = rows[0];
  const last = rows[rows.length - 1];
  const derivedOpening = first && first.closing_balance !== null
    ? Number((first.closing_balance - (first.direction === 'credit' ? first.amount : -first.amount)).toFixed(2))
    : 0;
  const derivedClosing = last && last.closing_balance !== null ? last.closing_balance : 0;

  return {
    opening_balance: parsedSummary.opening_balance ?? derivedOpening,
    closing_balance: parsedSummary.closing_balance ?? derivedClosing,
    total_credits: parsedSummary.total_credits ?? Number(totalCredits.toFixed(2)),
    total_debits: parsedSummary.total_debits ?? Number(totalDebits.toFixed(2)),
    cr_count: parsedSummary.cr_count ?? crCount,
    dr_count: parsedSummary.dr_count ?? drCount,
  };
}

function groupPdfItemsIntoLines(items) {
  const lines = [];
  const sorted = [...items]
    .filter((it) => cleanCell(it.str) !== '')
    .map((it) => ({
      str: it.str,
      x: Number(it.transform?.[4] || 0),
      y: Number(it.transform?.[5] || 0),
      w: Number(it.width || 0),
    }))
    .sort((a, b) => (Math.abs(b.y - a.y) > 2.5 ? b.y - a.y : a.x - b.x));

  for (const item of sorted) {
    const lastLine = lines[lines.length - 1];
    if (lastLine && Math.abs(lastLine.y - item.y) <= 2.5) {
      lastLine.items.push(item);
    } else {
      lines.push({ y: item.y, items: [item] });
    }
  }
  for (const line of lines) {
    line.items.sort((a, b) => a.x - b.x);
    line.text = line.items.map((i) => i.str).join(' ').replace(/\s+/g, ' ').trim();
  }
  return lines;
}

function detectHdfcPdfColumnBounds(line) {
  const lower = line.text.toLowerCase();
  if (!(lower.includes('date') && (lower.includes('narration') || lower.includes('particular')) && (lower.includes('withdrawal') || lower.includes('deposit') || lower.includes('closing')))) {
    return null;
  }
  const cols = {};
  for (const item of line.items) {
    const t = cleanCell(item.str).toLowerCase();
    if (!t) continue;
    if (cols.date === undefined && t === 'date') cols.date = item.x;
    else if (cols.narration === undefined && (t.includes('narration') || t.includes('particular'))) cols.narration = item.x;
    else if (cols.ref === undefined && (t.includes('chq') || t.includes('ref'))) cols.ref = item.x;
    else if (cols.valueDt === undefined && (t.includes('value') || t === 'dt')) cols.valueDt = item.x;
    else if (cols.withdrawal === undefined && (t.includes('withdrawal') || t.includes('debit'))) cols.withdrawal = item.x;
    else if (cols.deposit === undefined && (t.includes('deposit') || t.includes('credit'))) cols.deposit = item.x;
    else if (cols.closing === undefined && (t.includes('closing') || t.includes('balance'))) cols.closing = item.x;
  }
  if (cols.narration === undefined || (cols.withdrawal === undefined && cols.deposit === undefined)) {
    return null;
  }
  return cols;
}

function bucketPdfLineByCols(line, cols) {
  const buckets = { date: [], narration: [], ref: [], valueDt: [], withdrawal: [], deposit: [], closing: [] };
  const refStart = cols.ref ? (cols.narration + cols.ref) / 2 : (cols.valueDt ? cols.valueDt - 70 : 300);
  const valStart = cols.valueDt ? ( (cols.ref || cols.narration) + cols.valueDt) / 2 : refStart + 60;
  const wdrStart = cols.withdrawal ? ( (cols.valueDt || refStart) + cols.withdrawal) / 2 : valStart + 55;
  const depStart = cols.deposit ? ( (cols.withdrawal || wdrStart) + cols.deposit) / 2 : wdrStart + 70;
  const clsStart = cols.closing ? ( (cols.deposit || depStart) + cols.closing) / 2 : depStart + 70;
  const narStart = cols.narration ? Math.max((cols.date || 0) + 35, cols.narration - 15) : 70;

  for (const item of line.items) {
    const x = item.x;
    const s = cleanCell(item.str);
    if (!s) continue;
    if (x < narStart) buckets.date.push(s);
    else if (x < refStart) buckets.narration.push(s);
    else if (x < valStart) buckets.ref.push(s);
    else if (x < wdrStart) buckets.valueDt.push(s);
    else if (x < depStart) buckets.withdrawal.push(s);
    else if (x < clsStart) buckets.deposit.push(s);
    else buckets.closing.push(s);
  }

  return {
    date: buckets.date.join(' ').trim(),
    narration: buckets.narration.join(' ').trim(),
    ref: buckets.ref.join(' ').trim(),
    valueDt: buckets.valueDt.join(' ').trim(),
    withdrawal: buckets.withdrawal.join(' ').trim(),
    deposit: buckets.deposit.join(' ').trim(),
    closing: buckets.closing.join(' ').trim(),
  };
}

export async function parsePdfStatementBuffer(buffer, fileName = 'statement.pdf', accountLast4 = '0001', password = '') {
  const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');
  const pdfjs = await getPdfJs();

  let pdfDoc;
  try {
    const loadingTask = pdfjs.getDocument({
      data: new Uint8Array(buffer),
      password: password ? String(password) : undefined,
      verbosity: 0,
    });
    pdfDoc = await loadingTask.promise;
  } catch (err) {
    const name = String(err?.name || '');
    const msg = String(err?.message || '').toLowerCase();
    if (name === 'PasswordException' || msg.includes('password')) {
      if (err?.code === 2 || msg.includes('incorrect')) {
        throw Object.assign(new Error('Incorrect PDF password. Please check the password and try again.'), {
          status: 400,
          code: 'INVALID_PDF_PASSWORD',
        });
      }
      throw Object.assign(new Error('This PDF statement is password-protected. Please enter the PDF password.'), {
        status: 400,
        code: 'PDF_PASSWORD_REQUIRED',
      });
    }
    throw Object.assign(new Error(`Unable to read PDF statement: ${err?.message || 'Unknown error'}`), { status: 400 });
  }

  const rawRows = [];
  let activeCols = null;
  let currentTxn = null;
  let inSummary = false;
  const summaryLines = [];

  for (let p = 1; p <= pdfDoc.numPages; p++) {
    const page = await pdfDoc.getPage(p);
    const content = await page.getTextContent();
    const lines = groupPdfItemsIntoLines(content.items || []);

    for (const line of lines) {
      if (!line.text) continue;
      if (/^page\s+\d+\s+of\s+\d+/i.test(line.text)) continue;
      if (/hdfc bank limited|statement of account|account branch|ifsc|micr|joint holders|nomination|currency\s*:/i.test(line.text)) continue;

      if (/statement summary/i.test(line.text)) {
        inSummary = true;
        if (currentTxn) {
          rawRows.push(currentTxn);
          currentTxn = null;
        }
        continue;
      }
      if (inSummary) {
        summaryLines.push(line.text);
        continue;
      }

      const detected = detectHdfcPdfColumnBounds(line);
      if (detected) {
        activeCols = detected;
        continue;
      }
      if (!activeCols) continue;

      const b = bucketPdfLineByCols(line, activeCols);
      const txnDate = normalizeDateIso(b.date);

      if (txnDate) {
        if (currentTxn) rawRows.push(currentTxn);
        currentTxn = {
          txn_date: txnDate,
          value_date: normalizeDateIso(b.valueDt) || txnDate,
          narration: b.narration,
          chq_ref_no: b.ref,
          withdrawal: parseIndianNumber(b.withdrawal),
          deposit: parseIndianNumber(b.deposit),
          closing_balance: b.closing !== '' ? parseIndianNumber(b.closing) : null,
        };
      } else if (currentTxn) {
        // Multi-line narration / continuation
        if (b.narration) {
          currentTxn.narration = `${currentTxn.narration} ${b.narration}`.replace(/\s+/g, ' ').trim();
        }
        if (!currentTxn.chq_ref_no && b.ref) currentTxn.chq_ref_no = b.ref;
        if (currentTxn.withdrawal === 0 && b.withdrawal) currentTxn.withdrawal = parseIndianNumber(b.withdrawal);
        if (currentTxn.deposit === 0 && b.deposit) currentTxn.deposit = parseIndianNumber(b.deposit);
        if (currentTxn.closing_balance === null && b.closing !== '') currentTxn.closing_balance = parseIndianNumber(b.closing);
      }
    }
  }
  if (currentTxn) rawRows.push(currentTxn);

  const rows = [];
  const dayOccurrenceMap = new Map();
  for (const r of rawRows) {
    let direction = null;
    let amount = 0;
    if (r.deposit > 0 && r.withdrawal === 0) {
      direction = 'credit';
      amount = r.deposit;
    } else if (r.withdrawal > 0 && r.deposit === 0) {
      direction = 'debit';
      amount = r.withdrawal;
    }
    if (!direction || amount <= 0) continue;

    const amountPaise = Math.round(amount * 100);
    const { paymentMode, extractedUtr } = extractPaymentReference(r.narration, r.chq_ref_no);
    const normNarr = r.narration.replace(/\s+/g, ' ').trim().toUpperCase();
    const baseOccKey = `${accountLast4}|${r.txn_date}|${direction}|${amountPaise}|${extractedUtr}|${normNarr}`;
    const occIdx = (dayOccurrenceMap.get(baseOccKey) || 0) + 1;
    dayOccurrenceMap.set(baseOccKey, occIdx);

    const rowFingerprint = crypto.createHash('sha256').update(`${baseOccKey}|#${occIdx}`).digest('hex');
    rows.push({
      txn_date: r.txn_date,
      value_date: r.value_date || r.txn_date,
      narration: r.narration,
      chq_ref_no: r.chq_ref_no,
      extracted_utr: extractedUtr,
      payment_mode: paymentMode,
      direction,
      amount: Number((amountPaise / 100).toFixed(2)),
      amount_paise: amountPaise,
      closing_balance: r.closing_balance,
      row_fingerprint: rowFingerprint,
    });
  }

  if (rows.length === 0) {
    throw Object.assign(new Error('No valid HDFC debit/credit transactions could be extracted from this PDF.'), { status: 400 });
  }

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
    fileType: 'pdf',
    statementFrom: dates[0],
    statementTo: dates[dates.length - 1],
    continuityVerified: continuityWarnings.length === 0,
    continuityWarnings: continuityWarnings.slice(0, 20),
    statementSummary: computeStatementSummary(rows),
    rows,
  };
}

export async function parseStatementAnyFormat(buffer, fileName = 'statement.csv', accountLast4 = '0001', password = '') {
  const ext = String(fileName).split('.').pop().toLowerCase();
  if (ext === 'pdf') {
    return parsePdfStatementBuffer(buffer, fileName, accountLast4, password);
  }
  return parseBankStatementBuffer(buffer, fileName, accountLast4);
}
