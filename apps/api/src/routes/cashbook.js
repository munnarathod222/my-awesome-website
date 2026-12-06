import express from 'express';
import { requireVerifiedWorkforceAuth } from '../middleware/workforceAuth.js';
import { enforceFinancialLockdown } from '../middleware/financial-lockdown.js';
import {
  getCashbookLedger,
  createCashbookEntry,
  createContraTransfer,
  voidCashbookEntry,
  saveDailyReconciliation,
} from '../services/cashbookLedgerService.js';

const router = express.Router();

router.use(requireVerifiedWorkforceAuth);
router.use(enforceFinancialLockdown('cashbook'));

// ── GET /api/cashbook/ledger ──────────────────────────────────────────────────
router.get('/ledger', async (req, res) => {
  try {
    const data = await getCashbookLedger({
      account_id: req.query.account_id || 'all',
      dateFrom: req.query.dateFrom || '',
      dateTo: req.query.dateTo || '',
      entry_type: req.query.entry_type || 'all',
      category: req.query.category || 'all',
      status: req.query.status || 'POSTED',
      search: req.query.search || '',
    });
    return res.json({ success: true, ...data });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ success: false, error: err.message });
  }
});

// Backward-compatible GET /api/cashbook
router.get('/', async (req, res) => {
  try {
    const data = await getCashbookLedger({ status: 'POSTED' });
    return res.json({ success: true, data: data.entries, summary: data.summary, accounts: data.accounts });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// ── POST /api/cashbook/entries ────────────────────────────────────────────────
router.post('/entries', async (req, res) => {
  try {
    const entry = await createCashbookEntry(req.body || {}, req.workforceAuth || req.workforceUser || {});
    return res.status(201).json({ success: true, data: entry });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

// ── POST /api/cashbook/contra ─────────────────────────────────────────────────
router.post('/contra', async (req, res) => {
  try {
    const out = await createContraTransfer(req.body || {}, req.workforceAuth || req.workforceUser || {});
    return res.status(201).json({ success: true, data: out });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

// ── POST /api/cashbook/entries/:id/void ───────────────────────────────────────
router.post('/entries/:id/void', async (req, res) => {
  try {
    const out = await voidCashbookEntry(req.params.id, req.body?.void_reason, req.workforceAuth || req.workforceUser || {});
    return res.json({ success: true, ...out });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

// ── POST /api/cashbook/reconcile ──────────────────────────────────────────────
router.post('/reconcile', async (req, res) => {
  try {
    const rec = await saveDailyReconciliation(req.body || {}, req.workforceAuth || req.workforceUser || {});
    return res.status(201).json({ success: true, data: rec });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

// Hard delete disabled on posted financial entries — enforce Reverse / Void workflow
router.delete('/:id', async (req, res) => {
  return res.status(405).json({
    success: false,
    error: 'Hard delete is disabled on posted Cashbook entries. Use POST /api/cashbook/entries/:id/void with a void_reason.',
  });
});

export default router;
