import express from 'express';
import logger from '../utils/logger.js';
import getWorkforceDb from '../services/supabaseWorkforceClient.js';
import {
  requireVerifiedWorkforceAuth,
  requireWorkforceRoles,
} from '../middleware/workforceAuth.js';
import {
  listDocumentAlerts,
  scanEmployeeDocumentCompliance,
  updateAlertAction,
} from '../services/hrComplianceService.js';
import {
  prefillExitChecklist,
  listExitChecklists,
  saveChecklistDraft,
  finalizeExitChecklist,
} from '../services/exitChecklistService.js';

const router = express.Router();
const HR_ROLES = ['superuser', 'super_admin', 'admin', 'manager', 'supervisor'];

function handleErr(res, err) {
  const status = err.status || 500;
  if (status >= 500) logger.error(`[HRComplianceAPI] ${err.code || 'ERROR'}: ${err.message}`);
  return res.status(status).json({
    success: false,
    code: err.code || 'HR_COMPLIANCE_ERROR',
    error: err.message,
  });
}

router.use(requireVerifiedWorkforceAuth);

router.get('/health', async (req, res) => {
  try {
    const db = getWorkforceDb();
    if (!db.isConfigured()) {
      return res.json({ success: true, configured: false, schemaReady: false });
    }
    try {
      await db.select('hr_document_alerts', { select: 'id', limit: '1' });
      await db.select('employee_exit_checklists', { select: 'id', limit: '1' });
      return res.json({ success: true, configured: true, schemaReady: true });
    } catch (e) {
      return res.json({ success: true, configured: true, schemaReady: false, message: e.message });
    }
  } catch (err) {
    return handleErr(res, err);
  }
});

// ── 7. Employee Document Expiry Alerts ───────────────────────────────────────
router.get('/alerts', requireWorkforceRoles(...HR_ROLES), async (req, res) => {
  try {
    const result = await listDocumentAlerts({
      status: req.query.status || 'open',
      severity: req.query.severity || 'all',
    });
    res.json({ success: true, ...result });
  } catch (err) {
    handleErr(res, err);
  }
});

router.post('/scan-now', requireWorkforceRoles(...HR_ROLES), async (req, res) => {
  try {
    const result = await scanEmployeeDocumentCompliance({ notify: true });
    res.json({ success: true, ...result });
  } catch (err) {
    handleErr(res, err);
  }
});

router.post('/alerts/:id/action', requireWorkforceRoles(...HR_ROLES), async (req, res) => {
  try {
    const actor = { id: req.workforceAuth.userId, name: req.workforceAuth.name, role: req.workforceAuth.role };
    const updated = await updateAlertAction(req.params.id, req.body || {}, actor);
    res.json({ success: true, alert: updated });
  } catch (err) {
    handleErr(res, err);
  }
});

// ── 8. Employee Exit Checklist ───────────────────────────────────────────────
router.get('/exit-checklists', requireWorkforceRoles(...HR_ROLES), async (req, res) => {
  try {
    const checklists = await listExitChecklists({ status: req.query.status || 'all' });
    res.json({ success: true, checklists });
  } catch (err) {
    handleErr(res, err);
  }
});

router.get('/exit-checklists/prefill/:employeeId', requireWorkforceRoles(...HR_ROLES), async (req, res) => {
  try {
    const prefill = await prefillExitChecklist(req.params.employeeId);
    res.json({ success: true, ...prefill });
  } catch (err) {
    handleErr(res, err);
  }
});

router.post('/exit-checklists/draft', requireWorkforceRoles(...HR_ROLES), async (req, res) => {
  try {
    const actor = { id: req.workforceAuth.userId, name: req.workforceAuth.name, role: req.workforceAuth.role };
    const checklist = await saveChecklistDraft(req.body || {}, actor);
    res.json({ success: true, checklist });
  } catch (err) {
    handleErr(res, err);
  }
});

router.post('/exit-checklists/finalize', requireWorkforceRoles(...HR_ROLES), async (req, res) => {
  try {
    const actor = { id: req.workforceAuth.userId, name: req.workforceAuth.name, role: req.workforceAuth.role };
    const result = await finalizeExitChecklist(req.body || {}, actor);
    res.json(result);
  } catch (err) {
    handleErr(res, err);
  }
});

export default router;
