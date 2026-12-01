/**
 * automationRules.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Express routes for Business Rules Builder (97), Rule 01 Maintenance Overdue,
 * Auto-Created Tasks (91), Stage Dependency Gates (99), and Owner Escalations (100).
 */

import express from 'express';
import logger from '../utils/logger.js';
import getWorkforceDb from '../services/supabaseWorkforceClient.js';
import {
  requireVerifiedWorkforceAuth,
  requireWorkforceRoles,
  DISPATCH_ROLES,
  ADMIN_ROLES,
  SUPERUSER_ROLES,
} from '../middleware/workforceAuth.js';
import {
  listBusinessRules,
  createOrUpdateRule,
  dryRunRule,
  evaluateAllScheduledRules,
} from '../services/rulesEngineService.js';
import { listOpsTasks, updateOpsTaskStatus } from '../services/taskAutomationService.js';
import { listDependencyGates, updateDependencyGate, evaluateStageGates } from '../services/dependencyGateService.js';
import { listEscalations, actOnEscalation, scanSlaBreaches } from '../services/escalationLedgerService.js';

const router = express.Router();
const OPS_ROLES = Array.from(new Set([...DISPATCH_ROLES, 'accounts', 'accountant']));

function handleErr(res, err) {
  const status = err.status || 500;
  if (status >= 500) logger.error(`[AutomationAPI] ${err.code || 'ERROR'}: ${err.message}`);
  return res.status(status).json({
    success: false,
    code: err.code || 'AUTOMATION_ERROR',
    error: err.message,
    ...(err.blockers ? { blockers: err.blockers, warnings: err.warnings, checks: err.checks } : {}),
  });
}

router.use(requireVerifiedWorkforceAuth);

// ── Business Rules Builder (97) ───────────────────────────────────────────────
router.get('/rules', requireWorkforceRoles(...OPS_ROLES), async (req, res) => {
  try {
    const rules = await listBusinessRules();
    res.json({ success: true, rules });
  } catch (err) { handleErr(res, err); }
});

router.post('/rules', requireWorkforceRoles(...Array.from(ADMIN_ROLES), 'manager'), async (req, res) => {
  try {
    const rule = await createOrUpdateRule(req.body || {}, req.verifiedWorkforceUser);
    res.status(201).json({ success: true, rule });
  } catch (err) { handleErr(res, err); }
});

router.put('/rules/:id', requireWorkforceRoles(...Array.from(ADMIN_ROLES), 'manager'), async (req, res) => {
  try {
    const rule = await createOrUpdateRule({ ...(req.body || {}), id: req.params.id }, req.verifiedWorkforceUser);
    res.json({ success: true, rule });
  } catch (err) { handleErr(res, err); }
});

router.delete('/rules/:id', requireWorkforceRoles(...Array.from(SUPERUSER_ROLES)), async (req, res) => {
  try {
    const db = getWorkforceDb();
    await db.remove('business_rules', { id: `eq.${req.params.id}` });
    res.json({ success: true });
  } catch (err) { handleErr(res, err); }
});

router.post('/rules/dry-run', requireWorkforceRoles(...OPS_ROLES), async (req, res) => {
  try {
    const result = await dryRunRule(req.body || {});
    res.json({ success: true, ...result });
  } catch (err) { handleErr(res, err); }
});

router.post('/rules/evaluate-now', requireWorkforceRoles(...Array.from(ADMIN_ROLES), 'manager'), async (req, res) => {
  try {
    const evalSummary = await evaluateAllScheduledRules({ triggerEvent: req.body?.trigger_event || null });
    const slaSummary = await scanSlaBreaches();
    res.json({ success: true, evalSummary, slaSummary });
  } catch (err) { handleErr(res, err); }
});

router.get('/execution-logs', requireWorkforceRoles(...OPS_ROLES), async (req, res) => {
  try {
    const db = getWorkforceDb();
    const logs = await db.select('rule_execution_logs', { select: '*', order: 'executed_at.desc', limit: '100' });
    res.json({ success: true, logs: logs || [] });
  } catch (err) { handleErr(res, err); }
});

// ── Auto-Created Tasks Ledger (91) ────────────────────────────────────────────
router.get('/tasks', requireWorkforceRoles(...OPS_ROLES), async (req, res) => {
  try {
    const tasks = await listOpsTasks({
      status: req.query.status || 'all',
      priority: req.query.priority || 'all',
      escalatedOnly: req.query.escalatedOnly === 'true',
      limit: req.query.limit || 200,
    });
    res.json({ success: true, tasks });
  } catch (err) { handleErr(res, err); }
});

router.patch('/tasks/:id', requireWorkforceRoles(...OPS_ROLES), async (req, res) => {
  try {
    const task = await updateOpsTaskStatus(req.params.id, req.body || {}, req.verifiedWorkforceUser);
    res.json({ success: true, task });
  } catch (err) { handleErr(res, err); }
});

// ── Stage Dependency Gates (99) ───────────────────────────────────────────────
router.get('/gates', requireWorkforceRoles(...OPS_ROLES), async (req, res) => {
  try {
    const gates = await listDependencyGates(req.query.entityType || 'all');
    res.json({ success: true, gates });
  } catch (err) { handleErr(res, err); }
});

router.patch('/gates/:id', requireWorkforceRoles(...Array.from(ADMIN_ROLES)), async (req, res) => {
  try {
    const gate = await updateDependencyGate(req.params.id, req.body || {}, req.verifiedWorkforceUser);
    res.json({ success: true, gate });
  } catch (err) { handleErr(res, err); }
});

router.post('/gates/check', requireWorkforceRoles(...OPS_ROLES), async (req, res) => {
  try {
    const { entity_type, entity_id, target_stage, ctx } = req.body || {};
    const evaluation = await evaluateStageGates(entity_type, entity_id, target_stage, ctx || {});
    res.json({ success: true, ...evaluation });
  } catch (err) { handleErr(res, err); }
});

// ── Owner Escalations (100) ───────────────────────────────────────────────────
router.get('/escalations', requireWorkforceRoles(...OPS_ROLES), async (req, res) => {
  try {
    const escalations = await listEscalations({ status: req.query.status || 'open' });
    res.json({ success: true, escalations });
  } catch (err) { handleErr(res, err); }
});

router.post('/escalations/:id/action', requireWorkforceRoles(...Array.from(ADMIN_ROLES), 'manager'), async (req, res) => {
  try {
    const updated = await actOnEscalation(req.params.id, req.body || {}, req.verifiedWorkforceUser);
    res.json({ success: true, escalation: updated });
  } catch (err) { handleErr(res, err); }
});

router.post('/escalations/scan-sla', requireWorkforceRoles(...Array.from(ADMIN_ROLES)), async (req, res) => {
  try {
    const summary = await scanSlaBreaches();
    res.json({ success: true, ...summary });
  } catch (err) { handleErr(res, err); }
});

export default router;
