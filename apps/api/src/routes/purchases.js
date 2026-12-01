import express from 'express';
import logger from '../utils/logger.js';
import getWorkforceDb from '../services/supabaseWorkforceClient.js';
import {
  requireVerifiedWorkforceAuth,
  requireWorkforceRoles,
  resolveCallerEmployee,
} from '../middleware/workforceAuth.js';
import {
  ADMIN_OVERRIDE_ROLES,
  FINANCE_STAGE_ROLES,
  MANAGER_STAGE_ROLES,
  PURCHASE_CATEGORIES,
  DEFAULT_APPROVAL_RULES,
  createPurchaseRequest,
  hydratePurchaseRequest,
  decidePurchaseRequest,
  cancelOwnPurchaseRequest,
  issuePurchaseOrderAndSettle,
  recordPurchaseAudit,
} from '../services/purchaseService.js';

const router = express.Router();

const ALL_REVIEWER_ROLES = new Set([...MANAGER_STAGE_ROLES, ...FINANCE_STAGE_ROLES]);

function clientIp(req) {
  return req.headers['x-forwarded-for']?.split(',')?.[0]?.trim() || req.ip || '';
}

function handleErr(res, err) {
  const status = err.status || 500;
  if (status >= 500) logger.error(`[PurchasesAPI] ${err.code || 'ERROR'}: ${err.message}`);
  return res.status(status).json({
    success: false,
    code: err.code || 'PURCHASES_ERROR',
    error: err.message,
  });
}

router.use(requireVerifiedWorkforceAuth);

// ── Health & Schema Check ─────────────────────────────────────────────────────
router.get('/health', async (req, res) => {
  try {
    const db = getWorkforceDb();
    if (!db.isConfigured()) {
      return res.json({ success: true, configured: false, schemaReady: false, role: req.workforceAuth.role });
    }
    try {
      const rows = await db.select('purchase_requests', { select: 'id,status', limit: '50' });
      return res.json({
        success: true,
        configured: true,
        schemaReady: true,
        sampleCount: (rows || []).length,
        role: req.workforceAuth.role,
      });
    } catch (schemaErr) {
      return res.json({
        success: true,
        configured: true,
        schemaReady: false,
        code: schemaErr.code || 'SCHEMA_NOT_MIGRATED',
        message: schemaErr.message,
        role: req.workforceAuth.role,
      });
    }
  } catch (err) {
    return handleErr(res, err);
  }
});

// ── Rules & Vendors (Readable by Staff for Submission Forms) ──────────────────
router.get('/rules', async (_req, res) => {
  try {
    const db = getWorkforceDb();
    const rows = await db.select('purchase_approval_rules', { order: 'category.asc', select: '*' }).catch(() => []);
    const rules = rows?.length ? rows : Object.values(DEFAULT_APPROVAL_RULES);
    return res.json({ success: true, rules });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.put('/rules/:category', requireWorkforceRoles(ADMIN_OVERRIDE_ROLES), async (req, res) => {
  try {
    const category = String(req.params.category || '').toUpperCase();
    if (!PURCHASE_CATEGORIES.has(category)) {
      return res.status(400).json({ success: false, error: 'Invalid purchase category' });
    }
    const db = getWorkforceDb();
    const existing = await db.select('purchase_approval_rules', { category: `eq.${category}`, select: '*', limit: '1' });
    const patch = {
      category,
      display_name: req.body.display_name || existing?.[0]?.display_name || DEFAULT_APPROVAL_RULES[category].display_name,
      manager_required: req.body.manager_required !== undefined ? Boolean(req.body.manager_required) : true,
      director_threshold_inr: Math.max(0, Number(req.body.director_threshold_inr ?? 2500)),
      always_require_director: Boolean(req.body.always_require_director),
      finance_review_required: req.body.finance_review_required !== undefined ? Boolean(req.body.finance_review_required) : true,
      auto_create_expense_on_settle: req.body.auto_create_expense_on_settle !== undefined ? Boolean(req.body.auto_create_expense_on_settle) : true,
      description: String(req.body.description ?? existing?.[0]?.description ?? ''),
      updated_by: req.workforceAuth.fullName,
    };
    const saved = await db.upsert('purchase_approval_rules', patch, 'category');
    await recordPurchaseAudit({
      action: 'PURCHASE_RULE_UPDATED',
      actor: req.workforceAuth,
      beforeState: existing?.[0] || null,
      afterState: saved?.[0] || patch,
      reason: `Updated policy for ${category}`,
      ipAddress: clientIp(req),
    });
    return res.json({ success: true, rule: saved?.[0] || patch });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.get('/vendors', async (_req, res) => {
  try {
    const db = getWorkforceDb();
    const vendors = await db.select('purchase_vendors', { order: 'name.asc', select: '*' });
    return res.json({ success: true, vendors: vendors || [] });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/vendors', requireWorkforceRoles(new Set([...ADMIN_OVERRIDE_ROLES, ...FINANCE_STAGE_ROLES])), async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) return res.status(400).json({ success: false, error: 'Vendor name is required' });
    const db = getWorkforceDb();
    const vendorCode = String(req.body.vendor_code || `VND-${Date.now().toString(36).toUpperCase()}`).trim();
    const created = await db.insert('purchase_vendors', {
      vendor_code: vendorCode,
      name,
      category: String(req.body.category || 'GENERAL').toUpperCase(),
      contact_person: String(req.body.contact_person || '').trim(),
      phone: String(req.body.phone || '').trim(),
      email: String(req.body.email || '').trim(),
      gstin: String(req.body.gstin || '').trim().toUpperCase(),
      upi_or_bank_note: String(req.body.upi_or_bank_note || '').trim(),
      is_active: true,
      created_by: req.workforceAuth.fullName,
    });
    return res.status(201).json({ success: true, vendor: Array.isArray(created) ? created[0] : created });
  } catch (err) {
    return handleErr(res, err);
  }
});

// ══════════════════════════════════════════════════════════════════════════════
// EMPLOYEE SELF-SERVICE ENDPOINTS (/me/*) — strictly isolated to caller's own PRs
// ══════════════════════════════════════════════════════════════════════════════
router.get('/me/requests', async (req, res) => {
  try {
    if (req.query.requester_user_id && req.query.requester_user_id !== req.workforceAuth.userId) {
      return res.status(403).json({ success: false, code: 'FORBIDDEN', error: 'Employees can only view their own purchase requests.' });
    }
    const emp = await resolveCallerEmployee(req.workforceAuth).catch(() => null);
    const db = getWorkforceDb();
    const orExpr = emp?.id
      ? `(requester_user_id.eq.${req.workforceAuth.userId},requester_employee_id.eq.${emp.id})`
      : `(requester_user_id.eq.${req.workforceAuth.userId})`;
    const prs = await db.select('purchase_requests', {
      or: orExpr,
      order: 'created_at.desc',
      select: '*',
      limit: '100',
    });

    const ids = (prs || []).map(p => p.id);
    let itemsByPr = {};
    let stepsByPr = {};
    let ordersByPr = {};
    if (ids.length) {
      const inClause = `in.(${ids.join(',')})`;
      const [items, steps, orders] = await Promise.all([
        db.select('purchase_request_items', { purchase_request_id: inClause, select: '*' }),
        db.select('purchase_approval_steps', { purchase_request_id: inClause, order: 'step_order.asc', select: '*' }),
        db.select('purchase_orders', { purchase_request_id: inClause, select: '*' }),
      ]);
      for (const it of items || []) (itemsByPr[it.purchase_request_id] ||= []).push(it);
      for (const st of steps || []) (stepsByPr[st.purchase_request_id] ||= []).push(st);
      for (const po of orders || []) if (!ordersByPr[po.purchase_request_id]) ordersByPr[po.purchase_request_id] = po;
    }

    const enriched = (prs || []).map(p => ({
      ...p,
      items: itemsByPr[p.id] || [],
      steps: stepsByPr[p.id] || [],
      purchase_order: ordersByPr[p.id] || null,
    }));
    return res.json({ success: true, requests: enriched });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/me/requests', async (req, res) => {
  try {
    const emp = await resolveCallerEmployee(req.workforceAuth).catch(() => null);
    const pr = await createPurchaseRequest({
      authUser: req.workforceAuth,
      callerEmployee: emp,
      payload: req.body,
      ipAddress: clientIp(req),
    });
    return res.status(201).json({ success: true, request: pr });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.get('/me/requests/:id', async (req, res) => {
  try {
    const emp = await resolveCallerEmployee(req.workforceAuth).catch(() => null);
    const pr = await hydratePurchaseRequest(req.params.id);
    if (!pr) return res.status(404).json({ success: false, error: 'Purchase request not found' });

    const isOwnerOfPr =
      String(pr.requester_user_id) === String(req.workforceAuth.userId) ||
      (emp?.id && pr.requester_employee_id === emp.id);
    if (!isOwnerOfPr && !ALL_REVIEWER_ROLES.has(String(req.workforceAuth.role || '').toLowerCase())) {
      return res.status(403).json({ success: false, code: 'FORBIDDEN', error: 'Access denied to another employee\'s requisition.' });
    }
    return res.json({ success: true, request: pr });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/me/requests/:id/cancel', async (req, res) => {
  try {
    const emp = await resolveCallerEmployee(req.workforceAuth).catch(() => null);
    const updated = await cancelOwnPurchaseRequest({
      requestId: req.params.id,
      callerEmployee: emp,
      authUser: req.workforceAuth,
      reason: req.body?.reason || 'Cancelled by employee',
      ipAddress: clientIp(req),
    });
    return res.json({ success: true, request: updated });
  } catch (err) {
    return handleErr(res, err);
  }
});

// ══════════════════════════════════════════════════════════════════════════════
// MANAGER / DIRECTOR / FINANCE APPROVAL QUEUE & PO SETTLEMENT
// ══════════════════════════════════════════════════════════════════════════════
router.get('/queue', requireWorkforceRoles(ALL_REVIEWER_ROLES), async (req, res) => {
  try {
    const db = getWorkforceDb();
    const statusFilter = String(req.query.status || '').trim().toUpperCase();
    const categoryFilter = String(req.query.category || '').trim().toUpperCase();
    const search = String(req.query.search || '').trim().toLowerCase();

    const q = { order: 'created_at.desc', select: '*', limit: '250' };
    if (statusFilter && statusFilter !== 'ALL' && statusFilter !== 'PENDING_MY_ACTION') {
      q.status = `eq.${statusFilter}`;
    }
    if (categoryFilter && categoryFilter !== 'ALL') {
      q.category = `eq.${categoryFilter}`;
    }

    const prs = await db.select('purchase_requests', q);
    const ids = (prs || []).map(p => p.id);
    let itemsByPr = {};
    let stepsByPr = {};
    let ordersByPr = {};
    if (ids.length) {
      const inClause = `in.(${ids.join(',')})`;
      const [items, steps, orders] = await Promise.all([
        db.select('purchase_request_items', { purchase_request_id: inClause, select: '*' }),
        db.select('purchase_approval_steps', { purchase_request_id: inClause, order: 'step_order.asc', select: '*' }),
        db.select('purchase_orders', { purchase_request_id: inClause, select: '*' }),
      ]);
      for (const it of items || []) (itemsByPr[it.purchase_request_id] ||= []).push(it);
      for (const st of steps || []) (stepsByPr[st.purchase_request_id] ||= []).push(st);
      for (const po of orders || []) if (!ordersByPr[po.purchase_request_id]) ordersByPr[po.purchase_request_id] = po;
    }

    const role = String(req.workforceAuth.role || '').toLowerCase();
    const isMyActionable = (p) => {
      if (p.status === 'PENDING_MANAGER' && MANAGER_STAGE_ROLES.has(role)) return true;
      if (p.status === 'PENDING_DIRECTOR' && ADMIN_OVERRIDE_ROLES.has(role)) return true;
      if ((p.status === 'PENDING_FINANCE' || p.status === 'APPROVED' || p.status === 'PO_ISSUED') && FINANCE_STAGE_ROLES.has(role)) return true;
      return false;
    };

    let allEnriched = (prs || []).map(p => ({
      ...p,
      items: itemsByPr[p.id] || [],
      steps: stepsByPr[p.id] || [],
      purchase_order: ordersByPr[p.id] || null,
      can_act_now: isMyActionable(p),
    }));

    const summary = {
      total: allEnriched.length,
      pending_my_action: allEnriched.filter(x => x.can_act_now).length,
      pending_manager: allEnriched.filter(x => x.status === 'PENDING_MANAGER').length,
      pending_director: allEnriched.filter(x => x.status === 'PENDING_DIRECTOR').length,
      pending_director_amount: allEnriched.filter(x => x.status === 'PENDING_DIRECTOR').reduce((s, r) => s + Number(r.estimated_total_inr || 0), 0),
      pending_finance: allEnriched.filter(x => ['PENDING_FINANCE', 'APPROVED', 'PO_ISSUED'].includes(x.status)).length,
      settled_total_inr: allEnriched.filter(x => x.status === 'PAID').reduce((s, r) => s + Number(r.approved_amount_inr || r.estimated_total_inr || 0), 0),
    };

    if (statusFilter === 'PENDING_MY_ACTION') {
      allEnriched = allEnriched.filter(x => x.can_act_now);
    }
    if (search) {
      allEnriched = allEnriched.filter(p =>
        `${p.request_number} ${p.title} ${p.requester_name} ${p.department} ${p.truck_number} ${p.preferred_vendor_name}`.toLowerCase().includes(search)
      );
    }

    return res.json({ success: true, summary, requests: allEnriched });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.get('/requests/:id', requireWorkforceRoles(ALL_REVIEWER_ROLES), async (req, res) => {
  try {
    const pr = await hydratePurchaseRequest(req.params.id);
    if (!pr) return res.status(404).json({ success: false, error: 'Purchase request not found' });
    return res.json({ success: true, request: pr });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/requests/:id/decide', requireWorkforceRoles(ALL_REVIEWER_ROLES), async (req, res) => {
  try {
    const updated = await decidePurchaseRequest({
      requestId: req.params.id,
      decision: req.body.decision,
      remarks: req.body.remarks,
      approvedAmountInr: req.body.approved_amount_inr ?? null,
      channel: req.body.channel || 'WEB',
      authUser: req.workforceAuth,
      ipAddress: clientIp(req),
    });
    return res.json({ success: true, request: updated });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.post('/requests/:id/po-settle', requireWorkforceRoles(FINANCE_STAGE_ROLES), async (req, res) => {
  try {
    const updated = await issuePurchaseOrderAndSettle({
      requestId: req.params.id,
      payload: req.body,
      authUser: req.workforceAuth,
      ipAddress: clientIp(req),
    });
    return res.json({ success: true, request: updated });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.get('/orders', requireWorkforceRoles(ALL_REVIEWER_ROLES), async (_req, res) => {
  try {
    const db = getWorkforceDb();
    const orders = await db.select('purchase_orders', { order: 'created_at.desc', select: '*', limit: '200' });
    return res.json({ success: true, orders: orders || [] });
  } catch (err) {
    return handleErr(res, err);
  }
});

router.get('/audit-logs', requireWorkforceRoles(new Set([...ADMIN_OVERRIDE_ROLES, ...FINANCE_STAGE_ROLES])), async (_req, res) => {
  try {
    const db = getWorkforceDb();
    const logs = await db.select('purchase_audit_logs', { order: 'created_at.desc', select: '*', limit: '200' });
    return res.json({ success: true, logs: logs || [] });
  } catch (err) {
    return handleErr(res, err);
  }
});

export default router;
