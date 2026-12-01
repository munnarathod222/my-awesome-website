/**
 * purchaseService.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Jai Bhavani Cargo — Purchase Requisition & Multi-Stage Approval Service.
 *
 * Stages:
 *   1. Employee Request (Stationery, Fuel Cards, Repairs, Equipment, Other)
 *   2. Manager Approval (Department / Fleet Manager)
 *   3. Director / Owner Approval (Threshold or Restricted Category -> Owner Inbox + Phone)
 *   4. Finance Review, PO Issuance & Expense/Cashbook Settlement
 */

import crypto from 'node:crypto';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import getWorkforceDb from './supabaseWorkforceClient.js';
import { ingestEvent } from './auditService.js';
import { sendAisensyNotification, isAisensyConfigured } from './whatsappService.js';

export const PURCHASE_CATEGORIES = new Set(['STATIONERY', 'FUEL_CARD', 'REPAIR', 'EQUIPMENT', 'OTHER']);
export const DIRECTOR_ROLES = new Set(['superuser', 'super_admin', 'owner']);
export const ADMIN_OVERRIDE_ROLES = new Set(['superuser', 'super_admin', 'owner', 'admin']);
export const MANAGER_STAGE_ROLES = new Set(['superuser', 'super_admin', 'owner', 'admin', 'manager', 'fleet_manager', 'supervisor']);
export const FINANCE_STAGE_ROLES = new Set(['superuser', 'super_admin', 'owner', 'admin', 'accounts', 'accountant']);

export const DEFAULT_APPROVAL_RULES = {
  STATIONERY: {
    category: 'STATIONERY',
    display_name: 'Stationery & Office Supplies',
    manager_required: true,
    director_threshold_inr: 2500,
    always_require_director: false,
    finance_review_required: true,
    auto_create_expense_on_settle: true,
  },
  FUEL_CARD: {
    category: 'FUEL_CARD',
    display_name: 'Fuel Cards & Fleet Top-Ups',
    manager_required: true,
    director_threshold_inr: 0,
    always_require_director: true,
    finance_review_required: true,
    auto_create_expense_on_settle: true,
  },
  REPAIR: {
    category: 'REPAIR',
    display_name: 'Vehicle Repairs & Spare Parts',
    manager_required: true,
    director_threshold_inr: 5000,
    always_require_director: false,
    finance_review_required: true,
    auto_create_expense_on_settle: true,
  },
  EQUIPMENT: {
    category: 'EQUIPMENT',
    display_name: 'IT & Operational Equipment',
    manager_required: true,
    director_threshold_inr: 0,
    always_require_director: true,
    finance_review_required: true,
    auto_create_expense_on_settle: true,
  },
  OTHER: {
    category: 'OTHER',
    display_name: 'Miscellaneous Branch Purchases',
    manager_required: true,
    director_threshold_inr: 2500,
    always_require_director: false,
    finance_review_required: true,
    auto_create_expense_on_settle: true,
  },
};

function makeErr(message, status = 400, code = 'PURCHASE_ERROR') {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

function istYmPrefix() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
  }).format(new Date()).replace('-', '');
}

function generateDocNumber(prefix) {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${istYmPrefix()}-${rand}`;
}

export function normalizeItemsAndTotal(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw makeErr('At least one requisition line item is required.', 400, 'ITEMS_REQUIRED');
  }
  const clean = [];
  let grandTotal = 0;
  for (const raw of items) {
    const itemName = String(raw?.item_name || raw?.name || '').trim();
    const qty = Number(raw?.quantity ?? 1);
    const unitPrice = Number(raw?.estimated_unit_price ?? raw?.unit_price ?? 0);
    if (!itemName) throw makeErr('Every line item must have an item_name.', 400, 'INVALID_ITEM');
    if (!Number.isFinite(qty) || qty <= 0) throw makeErr(`Invalid quantity for "${itemName}".`, 400, 'INVALID_QUANTITY');
    if (!Number.isFinite(unitPrice) || unitPrice < 0) throw makeErr(`Invalid unit price for "${itemName}".`, 400, 'INVALID_PRICE');
    const lineTotal = Math.round(qty * unitPrice * 100) / 100;
    grandTotal += lineTotal;
    clean.push({
      item_name: itemName.slice(0, 200),
      specification: String(raw?.specification || '').trim().slice(0, 500),
      quantity: qty,
      unit: String(raw?.unit || 'pcs').trim().slice(0, 40) || 'pcs',
      estimated_unit_price: Math.round(unitPrice * 100) / 100,
      estimated_line_total: lineTotal,
    });
  }
  grandTotal = Math.round(grandTotal * 100) / 100;
  if (grandTotal <= 0) {
    throw makeErr('Estimated requisition total must be greater than ₹0.', 400, 'INVALID_TOTAL');
  }
  return { items: clean, estimatedTotalInr: grandTotal };
}

/**
 * Computes ordered workflow stages purely from category rules, amount, urgency, and requester role.
 */
export function buildApprovalChain({ category, urgency = 'NORMAL', estimatedTotalInr = 0, requesterRole = 'user', rule }) {
  const effectiveRule = rule || DEFAULT_APPROVAL_RULES[category] || DEFAULT_APPROVAL_RULES.OTHER;
  const cleanRole = String(requesterRole || 'user').toLowerCase();
  const isOwner = DIRECTOR_ROLES.has(cleanRole);
  const isManagerPlus = MANAGER_STAGE_ROLES.has(cleanRole);
  const total = Number(estimatedTotalInr || 0);

  const needsManager = Boolean(effectiveRule.manager_required) && !isManagerPlus;
  const threshold = Number(effectiveRule.director_threshold_inr ?? 2500);
  const needsDirector = !isOwner && (
    Boolean(effectiveRule.always_require_director) ||
    String(urgency).toUpperCase() === 'EMERGENCY' ||
    total > threshold
  );
  const needsFinance = effectiveRule.finance_review_required !== false;

  const steps = [];
  if (needsManager) steps.push('MANAGER');
  if (needsDirector) steps.push('DIRECTOR');
  if (needsFinance) steps.push('FINANCE');

  if (steps.length === 0) {
    steps.push('FINANCE');
  }

  const firstStage = steps[0];
  const initialStatus =
    firstStage === 'MANAGER' ? 'PENDING_MANAGER' :
    firstStage === 'DIRECTOR' ? 'PENDING_DIRECTOR' :
    'PENDING_FINANCE';

  return { steps, firstStage, initialStatus };
}

export async function recordPurchaseAudit({ purchaseRequestId = null, action, actor, beforeState = null, afterState = null, reason = '', ipAddress = '' }) {
  const db = getWorkforceDb();
  const safeActor = {
    userId: actor?.userId || actor?.id || 'system',
    fullName: actor?.fullName || actor?.name || 'System',
    role: actor?.role || 'system',
  };
  try {
    await db.insert('purchase_audit_logs', {
      purchase_request_id: purchaseRequestId,
      action,
      actor_user_id: String(safeActor.userId),
      actor_name: String(safeActor.fullName),
      actor_role: String(safeActor.role),
      before_state: beforeState,
      after_state: afterState,
      reason: String(reason || ''),
      ip_address: String(ipAddress || ''),
    });
  } catch (err) {
    logger.warn(`[PurchaseAudit] Supabase log skipped: ${err.message}`);
  }
  try {
    ingestEvent({
      action,
      module: 'PURCHASES',
      entity_type: 'PURCHASE_REQUEST',
      entity_id: purchaseRequestId || 'SYSTEM',
      severity: action.includes('REJECT') ? 'HIGH' : 'INFO',
      details: `${action}: ${reason || ''}`,
      actor: { id: safeActor.userId, name: safeActor.fullName, role: safeActor.role },
      new_values: afterState || undefined,
    });
  } catch (_) {}
}

async function getRuleForCategory(category) {
  const db = getWorkforceDb();
  try {
    const rows = await db.select('purchase_approval_rules', { category: `eq.${category}`, select: '*', limit: '1' });
    if (rows?.[0]) return rows[0];
  } catch (_) {}
  return DEFAULT_APPROVAL_RULES[category] || DEFAULT_APPROVAL_RULES.OTHER;
}

async function bridgeDirectorRequestToOwnerInbox(pr, items = []) {
  try {
    const itemSummary = items.slice(0, 4).map(i => `${i.item_name} (${i.quantity} ${i.unit})`).join(', ');
    const workflowNumber = pr.request_number;
    let wfId = pr.pb_workflow_id || '';
    if (!wfId) {
      const wf = await pb.collection('operations_workflows').create({
        workflow_number: workflowNumber,
        workflow_type: 'Purchase Approval',
        title: `Purchase [${pr.category}]: ₹${Number(pr.estimated_total_inr).toLocaleString('en-IN')} — ${pr.title}`,
        description: `${pr.requester_name} (${pr.department})${pr.truck_number ? ` • Truck ${pr.truck_number}` : ''} • Items: ${itemSummary || pr.justification}`,
        amount: Number(pr.estimated_total_inr),
        status: 'Pending',
        requested_by_id: pr.requester_user_id,
        requested_by_name: pr.requester_name,
        approver_id: 'usr_munna_superadmin',
        approver_name: 'Vinod Kumar Rathod',
        related_entity_type: 'purchase_requests',
        related_entity_id: pr.id,
      }, { $autoCancel: false });
      wfId = wf?.id || '';
      if (wfId) {
        const db = getWorkforceDb();
        await db.update('purchase_requests', { id: `eq.${pr.id}` }, { pb_workflow_id: wfId }).catch(() => {});
      }
    }

    // Optional WhatsApp notification to Director/Owner phone if Aisensy configured
    const ownerPhone = process.env.OWNER_WHATSAPP_PHONE || process.env.OWNER_ALERT_PHONE || '';
    if (ownerPhone && isAisensyConfigured()) {
      await sendAisensyNotification({
        campaignName: 'payment_reminder',
        destination: ownerPhone,
        userName: 'Director Approval Needed',
        templateParams: [
          pr.request_number,
          `₹${Number(pr.estimated_total_inr).toLocaleString('en-IN')}`,
          `${pr.title} by ${pr.requester_name}`,
        ],
      }).catch(() => {});
    }
    return wfId;
  } catch (err) {
    logger.warn(`[PurchaseService] Owner Inbox bridge warning for ${pr.request_number}: ${err.message}`);
    return '';
  }
}

async function syncPocketBaseWorkflowStatus(pbWorkflowId, status, decisionNotes = '') {
  if (!pbWorkflowId) return;
  try {
    await pb.collection('operations_workflows').update(pbWorkflowId, {
      status,
      approved_at: new Date().toISOString(),
      decision_notes: decisionNotes || status,
    }, { $autoCancel: false });
  } catch (err) {
    logger.warn(`[PurchaseService] PB workflow sync skipped (${pbWorkflowId}): ${err.message}`);
  }
}

export async function createPurchaseRequest({ authUser, callerEmployee = null, payload, ipAddress = '' }) {
  const category = String(payload?.category || '').trim().toUpperCase();
  if (!PURCHASE_CATEGORIES.has(category)) {
    throw makeErr('Invalid purchase category. Must be STATIONERY, FUEL_CARD, REPAIR, EQUIPMENT, or OTHER.', 400, 'INVALID_CATEGORY');
  }
  const title = String(payload?.title || '').trim();
  const justification = String(payload?.justification || '').trim();
  if (!title) throw makeErr('Requisition title is required.', 400, 'TITLE_REQUIRED');
  if (!justification) throw makeErr('Business justification is required.', 400, 'JUSTIFICATION_REQUIRED');

  const urgency = ['LOW', 'NORMAL', 'HIGH', 'EMERGENCY'].includes(String(payload?.urgency || 'NORMAL').toUpperCase())
    ? String(payload.urgency).toUpperCase()
    : 'NORMAL';

  const { items, estimatedTotalInr } = normalizeItemsAndTotal(payload?.items);
  const rule = await getRuleForCategory(category);
  const chain = buildApprovalChain({
    category,
    urgency,
    estimatedTotalInr,
    requesterRole: authUser.role,
    rule,
  });

  const db = getWorkforceDb();
  const requestNumber = generateDocNumber('PR');

  const prRows = await db.insert('purchase_requests', {
    request_number: requestNumber,
    requester_employee_id: callerEmployee?.id || null,
    requester_user_id: String(authUser.userId),
    requester_email: String(authUser.email || ''),
    requester_name: String(callerEmployee?.full_name || authUser.fullName || 'Employee'),
    requester_role: String(authUser.role || 'user'),
    department: String(payload?.department || callerEmployee?.department || 'Operations'),
    branch_location: String(payload?.branch_location || callerEmployee?.branch_location || 'Hyderabad HQ'),
    category,
    urgency,
    title: title.slice(0, 200),
    justification,
    truck_number: String(payload?.truck_number || '').trim().slice(0, 40),
    preferred_vendor_id: payload?.preferred_vendor_id || null,
    preferred_vendor_name: String(payload?.preferred_vendor_name || '').trim().slice(0, 150),
    needed_by_date: payload?.needed_by_date || null,
    estimated_total_inr: estimatedTotalInr,
    quote_attachment_url: String(payload?.quote_attachment_url || '').trim(),
    current_stage: chain.firstStage,
    status: chain.initialStatus,
  });
  const pr = Array.isArray(prRows) ? prRows[0] : prRows;

  await db.insert('purchase_request_items', items.map(it => ({
    ...it,
    purchase_request_id: pr.id,
  })));

  await db.insert('purchase_approval_steps', chain.steps.map((stage, idx) => ({
    purchase_request_id: pr.id,
    step_order: idx + 1,
    stage,
    decision: 'PENDING',
  })));

  if (pr.current_stage === 'DIRECTOR') {
    await bridgeDirectorRequestToOwnerInbox(pr, items);
  }

  await recordPurchaseAudit({
    purchaseRequestId: pr.id,
    action: 'PURCHASE_REQUEST_CREATED',
    actor: authUser,
    afterState: { request_number: pr.request_number, category, estimated_total_inr: estimatedTotalInr, status: pr.status, stages: chain.steps },
    reason: title,
    ipAddress,
  });

  return hydratePurchaseRequest(pr.id);
}

export async function hydratePurchaseRequest(requestId) {
  const db = getWorkforceDb();
  const [prs, items, steps, orders, audits] = await Promise.all([
    db.select('purchase_requests', { id: `eq.${requestId}`, select: '*', limit: '1' }),
    db.select('purchase_request_items', { purchase_request_id: `eq.${requestId}`, order: 'created_at.asc', select: '*' }),
    db.select('purchase_approval_steps', { purchase_request_id: `eq.${requestId}`, order: 'step_order.asc', select: '*' }),
    db.select('purchase_orders', { purchase_request_id: `eq.${requestId}`, order: 'created_at.desc', select: '*' }),
    db.select('purchase_audit_logs', { purchase_request_id: `eq.${requestId}`, order: 'created_at.desc', select: '*' }).catch(() => []),
  ]);
  const pr = prs?.[0];
  if (!pr) return null;
  return {
    ...pr,
    items: items || [],
    steps: steps || [],
    purchase_order: (orders || []).find(o => o.status !== 'CANCELLED') || orders?.[0] || null,
    audit_logs: audits || [],
  };
}

export function canRoleDecideStage(role, stage) {
  const r = String(role || '').toLowerCase();
  if (stage === 'MANAGER') return MANAGER_STAGE_ROLES.has(r);
  if (stage === 'DIRECTOR') return ADMIN_OVERRIDE_ROLES.has(r);
  if (stage === 'FINANCE') return FINANCE_STAGE_ROLES.has(r);
  return false;
}

export async function decidePurchaseRequest({ requestId, decision, remarks = '', approvedAmountInr = null, channel = 'WEB', authUser, ipAddress = '' }) {
  const cleanDecision = String(decision || '').trim().toUpperCase();
  if (!['APPROVE', 'REJECT'].includes(cleanDecision)) {
    throw makeErr('Decision must be APPROVE or REJECT.', 400, 'INVALID_DECISION');
  }
  if (cleanDecision === 'REJECT' && !String(remarks || '').trim()) {
    throw makeErr('Rejection reason is mandatory.', 400, 'REJECTION_REASON_REQUIRED');
  }

  const db = getWorkforceDb();
  const prs = await db.select('purchase_requests', { id: `eq.${requestId}`, select: '*', limit: '1' });
  const pr = prs?.[0];
  if (!pr) throw makeErr('Purchase request not found.', 404, 'NOT_FOUND');

  if (!['PENDING_MANAGER', 'PENDING_DIRECTOR', 'PENDING_FINANCE'].includes(pr.status)) {
    throw makeErr(`Purchase request ${pr.request_number} is already in terminal/post-approval state (${pr.status}).`, 409, 'INVALID_STATE');
  }

  if (!canRoleDecideStage(authUser.role, pr.current_stage)) {
    throw makeErr(`Role "${authUser.role}" is not authorized to decide stage ${pr.current_stage}.`, 403, 'FORBIDDEN');
  }

  // Prevent non-owner self-approval at Manager or Finance stage
  if (pr.requester_user_id === authUser.userId && !DIRECTOR_ROLES.has(String(authUser.role || '').toLowerCase())) {
    throw makeErr('Requesters cannot approve their own purchase request.', 403, 'SELF_APPROVAL_FORBIDDEN');
  }

  const steps = await db.select('purchase_approval_steps', {
    purchase_request_id: `eq.${pr.id}`,
    order: 'step_order.asc',
    select: '*',
  });
  const currentStep = (steps || []).find(s => s.stage === pr.current_stage && s.decision === 'PENDING');
  const nowIso = new Date().toISOString();

  if (cleanDecision === 'REJECT') {
    if (currentStep) {
      await db.update('purchase_approval_steps', { id: `eq.${currentStep.id}` }, {
        decision: 'REJECTED',
        actor_user_id: String(authUser.userId),
        actor_name: String(authUser.fullName || 'Reviewer'),
        actor_role: String(authUser.role || ''),
        remarks: String(remarks).trim(),
        channel,
        decided_at: nowIso,
      });
    }
    const updated = await db.update('purchase_requests', { id: `eq.${pr.id}` }, {
      status: 'REJECTED',
      current_stage: 'REJECTED',
      rejection_reason: String(remarks).trim(),
      ...(pr.current_stage === 'DIRECTOR' ? {
        decided_by_director_name: String(authUser.fullName || 'Director'),
        decided_by_director_at: nowIso,
      } : {}),
    });
    await syncPocketBaseWorkflowStatus(pr.pb_workflow_id, 'Rejected', remarks);
    await recordPurchaseAudit({
      purchaseRequestId: pr.id,
      action: `PURCHASE_${pr.current_stage}_REJECTED`,
      actor: authUser,
      beforeState: { status: pr.status, stage: pr.current_stage },
      afterState: { status: 'REJECTED', stage: 'REJECTED', rejection_reason: remarks },
      reason: remarks,
      ipAddress,
    });
    return hydratePurchaseRequest((updated?.[0] || pr).id);
  }

  // APPROVE transition
  if (currentStep) {
    await db.update('purchase_approval_steps', { id: `eq.${currentStep.id}` }, {
      decision: 'APPROVED',
      actor_user_id: String(authUser.userId),
      actor_name: String(authUser.fullName || 'Reviewer'),
      actor_role: String(authUser.role || ''),
      remarks: String(remarks || 'Approved').trim(),
      channel,
      decided_at: nowIso,
    });
  }

  const remaining = (steps || []).filter(s => s.decision === 'PENDING' && (!currentStep || s.id !== currentStep.id));
  const nextStep = remaining[0] || null;

  let nextStatus = 'APPROVED';
  let nextStage = 'FINANCE';
  if (nextStep) {
    nextStage = nextStep.stage;
    nextStatus = nextStep.stage === 'DIRECTOR' ? 'PENDING_DIRECTOR' : 'PENDING_FINANCE';
  }

  const patch = {
    status: nextStatus,
    current_stage: nextStage,
    ...(approvedAmountInr !== null && Number.isFinite(Number(approvedAmountInr)) && Number(approvedAmountInr) > 0
      ? { approved_amount_inr: Number(approvedAmountInr) }
      : {}),
    ...(pr.current_stage === 'DIRECTOR' ? {
      decided_by_director_name: String(authUser.fullName || 'Director'),
      decided_by_director_at: nowIso,
    } : {}),
  };

  await db.update('purchase_requests', { id: `eq.${pr.id}` }, patch);

  if (nextStage === 'DIRECTOR') {
    const items = await db.select('purchase_request_items', { purchase_request_id: `eq.${pr.id}`, select: '*' });
    await bridgeDirectorRequestToOwnerInbox({ ...pr, ...patch }, items || []);
  } else if (pr.current_stage === 'DIRECTOR' && pr.pb_workflow_id) {
    await syncPocketBaseWorkflowStatus(pr.pb_workflow_id, 'Approved', remarks || 'Approved by Director/Owner');
  }

  await recordPurchaseAudit({
    purchaseRequestId: pr.id,
    action: `PURCHASE_${pr.current_stage}_APPROVED`,
    actor: authUser,
    beforeState: { status: pr.status, stage: pr.current_stage },
    afterState: { status: nextStatus, stage: nextStage },
    reason: remarks || `Approved stage ${pr.current_stage}`,
    ipAddress,
  });

  return hydratePurchaseRequest(pr.id);
}

export async function cancelOwnPurchaseRequest({ requestId, callerEmployee = null, authUser, reason = 'Cancelled by requester', ipAddress = '' }) {
  const db = getWorkforceDb();
  const prs = await db.select('purchase_requests', { id: `eq.${requestId}`, select: '*', limit: '1' });
  const pr = prs?.[0];
  if (!pr) throw makeErr('Purchase request not found.', 404, 'NOT_FOUND');

  const isOwnerOfPr =
    String(pr.requester_user_id) === String(authUser.userId) ||
    (callerEmployee?.id && pr.requester_employee_id === callerEmployee.id);

  if (!isOwnerOfPr && !ADMIN_OVERRIDE_ROLES.has(String(authUser.role || '').toLowerCase())) {
    throw makeErr('You can only cancel your own purchase requests.', 403, 'FORBIDDEN');
  }
  if (!['PENDING_MANAGER', 'PENDING_DIRECTOR'].includes(pr.status)) {
    throw makeErr(`Cannot cancel request in status ${pr.status}.`, 409, 'INVALID_STATE');
  }

  await db.update('purchase_requests', { id: `eq.${pr.id}` }, {
    status: 'CANCELLED',
    current_stage: 'CANCELLED',
    rejection_reason: String(reason || 'Cancelled by requester'),
  });
  await syncPocketBaseWorkflowStatus(pr.pb_workflow_id, 'Cancelled', reason);

  await recordPurchaseAudit({
    purchaseRequestId: pr.id,
    action: 'PURCHASE_CANCELLED',
    actor: authUser,
    beforeState: { status: pr.status },
    afterState: { status: 'CANCELLED' },
    reason,
    ipAddress,
  });

  return hydratePurchaseRequest(pr.id);
}

export async function issuePurchaseOrderAndSettle({ requestId, payload, authUser, ipAddress = '' }) {
  if (!FINANCE_STAGE_ROLES.has(String(authUser.role || '').toLowerCase())) {
    throw makeErr('Only Finance or Admin roles can issue POs or settle purchases.', 403, 'FORBIDDEN');
  }
  const db = getWorkforceDb();
  const prs = await db.select('purchase_requests', { id: `eq.${requestId}`, select: '*', limit: '1' });
  const pr = prs?.[0];
  if (!pr) throw makeErr('Purchase request not found.', 404, 'NOT_FOUND');

  if (!['PENDING_FINANCE', 'APPROVED', 'PO_ISSUED'].includes(pr.status)) {
    throw makeErr(`Purchase request must clear approvals before PO/settlement (current status: ${pr.status}).`, 409, 'APPROVAL_INCOMPLETE');
  }

  const settleNow = Boolean(payload?.settle_now ?? payload?.payment_reference ?? payload?.paid_amount_inr);
  const vendorName = String(payload?.vendor_name || pr.preferred_vendor_name || 'Approved Vendor').trim();
  const poAmount = Number(payload?.po_amount_inr || pr.approved_amount_inr || pr.estimated_total_inr);
  if (!Number.isFinite(poAmount) || poAmount <= 0) {
    throw makeErr('PO amount must be greater than ₹0.', 400, 'INVALID_PO_AMOUNT');
  }

  // Mark FINANCE step approved if still pending
  const steps = await db.select('purchase_approval_steps', { purchase_request_id: `eq.${pr.id}`, select: '*' });
  const finStep = (steps || []).find(s => s.stage === 'FINANCE' && s.decision === 'PENDING');
  if (finStep) {
    await db.update('purchase_approval_steps', { id: `eq.${finStep.id}` }, {
      decision: 'APPROVED',
      actor_user_id: String(authUser.userId),
      actor_name: String(authUser.fullName || 'Finance'),
      actor_role: String(authUser.role || ''),
      remarks: settleNow ? 'PO issued & payment settled' : 'Purchase Order issued',
      channel: 'WEB',
      decided_at: new Date().toISOString(),
    });
  }

  const existingOrders = await db.select('purchase_orders', { purchase_request_id: `eq.${pr.id}`, status: 'neq.CANCELLED', select: '*', limit: '1' });
  let po = existingOrders?.[0] || null;
  const nowIso = new Date().toISOString();

  if (!po) {
    const created = await db.insert('purchase_orders', {
      po_number: generateDocNumber('PO'),
      purchase_request_id: pr.id,
      vendor_name: vendorName,
      vendor_gstin: String(payload?.vendor_gstin || '').trim().toUpperCase(),
      po_amount_inr: poAmount,
      invoice_number: String(payload?.invoice_number || '').trim(),
      paid_amount_inr: settleNow ? Number(payload?.paid_amount_inr || poAmount) : 0,
      payment_mode: String(payload?.payment_mode || 'NEFT').trim(),
      payment_reference: String(payload?.payment_reference || '').trim(),
      status: settleNow ? 'PAID' : 'ISSUED',
      issued_by: String(authUser.userId),
      issued_by_name: String(authUser.fullName || 'Finance'),
      issued_at: nowIso,
      ...(settleNow ? {
        settled_by: String(authUser.userId),
        settled_by_name: String(authUser.fullName || 'Finance'),
        settled_at: nowIso,
      } : {}),
    });
    po = Array.isArray(created) ? created[0] : created;
  } else {
    const updatedPo = await db.update('purchase_orders', { id: `eq.${po.id}` }, {
      vendor_name: vendorName,
      vendor_gstin: String(payload?.vendor_gstin ?? po.vendor_gstin ?? '').trim().toUpperCase(),
      po_amount_inr: poAmount,
      invoice_number: String(payload?.invoice_number ?? po.invoice_number ?? '').trim(),
      paid_amount_inr: settleNow ? Number(payload?.paid_amount_inr || poAmount) : Number(po.paid_amount_inr || 0),
      payment_mode: String(payload?.payment_mode || po.payment_mode || 'NEFT').trim(),
      payment_reference: String(payload?.payment_reference ?? po.payment_reference ?? '').trim(),
      status: settleNow ? 'PAID' : po.status,
      ...(settleNow ? {
        settled_by: String(authUser.userId),
        settled_by_name: String(authUser.fullName || 'Finance'),
        settled_at: nowIso,
      } : {}),
    });
    po = updatedPo?.[0] || po;
  }

  let pbExpenseId = po.pb_expense_id || '';
  if (settleNow && payload?.create_expense_entry !== false && !pbExpenseId) {
    try {
      const catMap = {
        STATIONERY: 'Office & Admin',
        FUEL_CARD: 'Fuel',
        REPAIR: 'Maintenance',
        EQUIPMENT: 'Equipment',
        OTHER: 'General',
      };
      const exp = await pb.collection('expenses').create({
        amount: Number(po.paid_amount_inr || po.po_amount_inr),
        description: `${po.po_number} (${pr.request_number}) — ${pr.title} | Vendor: ${po.vendor_name}${po.invoice_number ? ` | Inv: ${po.invoice_number}` : ''}`,
        category: catMap[pr.category] || 'General',
        subcategory: pr.category,
        date: nowIso,
        userId: String(pr.requester_user_id || authUser.userId),
        status: 'Approved',
        created_by: String(authUser.userId),
      }, { $autoCancel: false });
      pbExpenseId = exp?.id || '';
      if (pbExpenseId) {
        await db.update('purchase_orders', { id: `eq.${po.id}` }, { pb_expense_id: pbExpenseId });
      }
    } catch (pbErr) {
      logger.warn(`[PurchaseService] PocketBase expense sync skipped for ${po.po_number}: ${pbErr.message}`);
    }
  }

  await db.update('purchase_requests', { id: `eq.${pr.id}` }, {
    status: settleNow ? 'PAID' : 'PO_ISSUED',
    current_stage: settleNow ? 'COMPLETED' : 'FINANCE',
    approved_amount_inr: poAmount,
  });

  await recordPurchaseAudit({
    purchaseRequestId: pr.id,
    action: settleNow ? 'PURCHASE_SETTLED_PAID' : 'PURCHASE_ORDER_ISSUED',
    actor: authUser,
    beforeState: { status: pr.status },
    afterState: { status: settleNow ? 'PAID' : 'PO_ISSUED', po_number: po.po_number, pb_expense_id: pbExpenseId },
    reason: payload?.payment_reference || po.po_number,
    ipAddress,
  });

  return hydratePurchaseRequest(pr.id);
}

/**
 * Sync Owner Inbox Approve/Reject back into Supabase Purchase Request steps.
 */
export async function syncOwnerInboxPurchaseDecision({ pbWorkflowId, entityId, decision, remarks, actor, ipAddress = '' }) {
  const db = getWorkforceDb();
  if (!db.isConfigured()) return null;
  let targetId = entityId;
  if (!targetId && pbWorkflowId) {
    const rows = await db.select('purchase_requests', { pb_workflow_id: `eq.${pbWorkflowId}`, select: 'id', limit: '1' }).catch(() => []);
    targetId = rows?.[0]?.id;
  }
  if (!targetId) return null;
  return decidePurchaseRequest({
    requestId: targetId,
    decision,
    remarks,
    channel: 'MOBILE_INBOX',
    authUser: actor,
    ipAddress,
  });
}
