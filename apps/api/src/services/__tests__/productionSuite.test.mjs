import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { parseBankStatementBuffer, extractPaymentReference } from '../bankParserService.js';
import { computeQrSignature, verifySignatureTimingSafe } from '../driverQrService.js';
import { evaluateRuleSnapshot } from '../rulesEngineService.js';

test('HDFC Excel & CSV parser extracts UTR, computes deduplicated fingerprints & checks continuity', () => {
  const sampleRows = [
    ['Account No :', '50200012344821'],
    ['Date', 'Narration', 'Chq./Ref.No.', 'Value Dt', 'Withdrawal Amt.', 'Deposit Amt.', 'Closing Balance'],
    ['01/12/2026', 'NEFT CR-HDFC0000240-ACME LOGISTICS-UTR HDFCH520261201998877', 'HDFCH520261201998877', '01/12/2026', '', '85,000.00', '1,85,000.00'],
    ['01/12/2026', 'IMPS-433512987654-IOCL FLEET RECHARGE', '433512987654', '01/12/2026', '25,000.00', '', '1,60,000.00'],
    ['02/12/2026', 'UPI-998877665544-UNKNOWN RECEIPT', '998877665544', '02/12/2026', '', '5,000.00', '1,65,000.00'],
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(sampleRows);
  XLSX.utils.book_append_sheet(wb, ws, 'Statement');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  const parsed1 = parseBankStatementBuffer(buf, 'hdfc_dec.xlsx', '4821');
  const parsed2 = parseBankStatementBuffer(buf, 'hdfc_dec.xlsx', '4821');

  assert.equal(parsed1.rows.length, 3);
  assert.equal(parsed1.continuityVerified, true);
  assert.equal(parsed1.rows[0].direction, 'credit');
  assert.equal(parsed1.rows[0].amount, 85000);
  assert.equal(parsed1.rows[0].amount_paise, 8500000);
  assert.equal(parsed1.rows[0].extracted_utr, 'HDFCH520261201998877');
  assert.equal(parsed1.rows[1].direction, 'debit');
  assert.equal(parsed1.rows[1].payment_mode, 'IMPS');
  assert.equal(parsed1.rows[0].row_fingerprint, parsed2.rows[0].row_fingerprint);

  const refOnly = extractPaymentReference('NEFT CR-SBIN0001-CLIENT-SBINR520261201112233', '');
  assert.equal(refOnly.paymentMode, 'NEFT');
  assert.equal(refOnly.extractedUtr, 'SBINR520261201112233');
});

test('Driver QR HMAC signature prevents tampering & invalidates superseded versions', () => {
  const sigV1 = computeQrSignature('emp_123', 1);
  const sigV2 = computeQrSignature('emp_123', 2);
  assert.equal(verifySignatureTimingSafe(sigV1, sigV1), true);
  assert.equal(verifySignatureTimingSafe(sigV1, sigV2), false);
  assert.equal(verifySignatureTimingSafe(sigV1, 'tampered_sig_00000000000'), false);
});

test('Business Rule 01 deterministic evaluator detects overdue truck service accurately', () => {
  const rule01 = {
    condition_logic: 'AND',
    conditions_json: [{ field: 'kms_since_service', operator: 'gte', value_field: 'service_target_km' }],
  };
  assert.equal(evaluateRuleSnapshot(rule01, { kms_since_service: 10250, service_target_km: 10000 }), true);
  assert.equal(evaluateRuleSnapshot(rule01, { kms_since_service: 9999, service_target_km: 10000 }), false);
});
