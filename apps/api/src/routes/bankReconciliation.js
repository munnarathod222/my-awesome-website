/**
 * bankReconciliation.js (57. Bank Transaction Reconciliation API)
 */

import express from 'express';
import multer from 'multer';
import logger from '../utils/logger.js';
import {
  requireVerifiedWorkforceAuth,
  requireWorkforceRoles,
  FINANCE_ROLES,
  SUPERUSER_ROLES,
} from '../middleware/workforceAuth.js';
import {
  listBankAccounts,
  createBankAccount,
  importHdfcStatement,
  confirmBankMatch,
  reverseBankMatch,
  getReconciliationDashboard,
  getOpenLedgerTargets,
} from '../services/bankReconciliationService.js';

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

function handleErr(res, err) {
  const status = err.status || 500;
  if (status >= 500) logger.error(`[BankReconAPI] ${err.code || 'ERROR'}: ${err.message}`);
  return res.status(status).json({
    success: false,
    code: err.code || 'BANK_RECON_ERROR',
    error: err.message,
  });
}

router.use(requireVerifiedWorkforceAuth);

router.get('/dashboard', requireWorkforceRoles(...Array.from(FINANCE_ROLES)), async (req, res) => {
  try {
    const data = await getReconciliationDashboard({
      status: req.query.status || 'all',
      direction: req.query.direction || 'all',
      search: req.query.search || '',
    });
    res.json({ success: true, ...data });
  } catch (err) { handleErr(res, err); }
});

router.get('/targets', requireWorkforceRoles(...Array.from(FINANCE_ROLES)), async (req, res) => {
  try {
    const targets = await getOpenLedgerTargets();
    res.json({ success: true, targets });
  } catch (err) { handleErr(res, err); }
});

router.get('/accounts', requireWorkforceRoles(...Array.from(FINANCE_ROLES)), async (req, res) => {
  try {
    const accounts = await listBankAccounts();
    res.json({ success: true, accounts });
  } catch (err) { handleErr(res, err); }
});

router.post('/accounts', requireWorkforceRoles(...Array.from(FINANCE_ROLES)), async (req, res) => {
  try {
    const account = await createBankAccount(req.body || {}, req.verifiedWorkforceUser);
    res.status(201).json({ success: true, account });
  } catch (err) { handleErr(res, err); }
});

router.post(
  '/import',
  requireWorkforceRoles(...Array.from(FINANCE_ROLES)),
  upload.single('statement'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, error: 'Please select an HDFC CSV or Excel (.xls/.xlsx) statement file.' });
      }
      const bankAccountId = req.body?.bank_account_id;
      if (!bankAccountId) {
        return res.status(400).json({ success: false, error: 'bank_account_id is required.' });
      }
      const autoConfirmExact = req.body?.auto_confirm_exact !== 'false';
      const result = await importHdfcStatement({
        bankAccountId,
        fileBuffer: req.file.buffer,
        fileName: req.file.originalname || 'hdfc_statement.xlsx',
        autoConfirmExact,
      }, req.verifiedWorkforceUser);
      res.status(201).json({ success: true, ...result });
    } catch (err) { handleErr(res, err); }
  }
);

router.post('/transactions/:txnId/match', requireWorkforceRoles(...Array.from(FINANCE_ROLES)), async (req, res) => {
  try {
    const { allocations, match_method, notes } = req.body || {};
    const result = await confirmBankMatch(
      req.params.txnId,
      allocations || [],
      match_method || 'manual_exact',
      req.verifiedWorkforceUser,
      notes || ''
    );
    res.json({ success: true, ...result });
  } catch (err) { handleErr(res, err); }
});

router.post('/matches/:matchId/reverse', requireWorkforceRoles(...Array.from(SUPERUSER_ROLES)), async (req, res) => {
  try {
    const result = await reverseBankMatch(req.params.matchId, req.verifiedWorkforceUser, req.body?.reason || '');
    res.json({ success: true, ...result });
  } catch (err) { handleErr(res, err); }
});

export default router;
