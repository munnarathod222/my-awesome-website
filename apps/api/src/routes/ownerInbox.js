/**
 * ownerInbox.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Owner Inbox - Consolidated Executive Command Center Backend.
 *
 * Unifies:
 *   1. Financial & Operational Approvals (operations_workflows)
 *   2. In-Transit Delays & Vehicle Breakdown Exceptions (trip_logs, operations_tasks, maintenance_problems)
 *   3. Strategic Decisions (Pending high-value quotes, employee exit clearances)
 */

import express from 'express';
import fs from 'fs';
import path from 'path';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';
import { ingestEvent } from '../services/auditService.js';
import { verifyBearerCredential, ADMIN_ROLES } from '../middleware/workforceAuth.js';
import { syncOwnerInboxPurchaseDecision } from '../services/purchaseService.js';
import { listDocumentAlerts } from '../services/hrComplianceService.js';
import { listExitChecklists } from '../services/exitChecklistService.js';
import { listEscalations } from '../services/escalationLedgerService.js';
import { listTickets } from '../services/supportTicketsService.js';

const router = express.Router();

// GET /api/owner-inbox/feed
router.get('/feed', async (req, res) => {
  try {
    const now = new Date();
    const nowMs = now.getTime();

    // 1. Fetch Pending Workflows (Approvals)
    const pendingWorkflows = await pb.collection('operations_workflows').getFullList({
      filter: 'status = "Pending"',
      sort: '-created',
      $autoCancel: false,
    }).catch(() => []);

    // 2. Fetch Operational Exceptions (Delayed trips > 45m & Breakdowns)
    const inTransitTrips = await pb.collection('trip_logs').getFullList({
      filter: 'trip_status = "In Transit" || trip_status = "Dispatched"',
      sort: '-date',
      $autoCancel: false,
    }).catch(() => []);

    const delayedTrips = inTransitTrips.filter(t => {
      if (!t.delivery_eta) return false;
      const etaMs = new Date(t.delivery_eta).getTime();
      return !isNaN(etaMs) && (nowMs - etaMs) >= (45 * 60 * 1000); // 45m delay grace
    });

    const openBreakdowns = await pb.collection('maintenance_problems').getFullList({
      filter: 'status = "Open"',
      sort: '-created',
      $autoCancel: false,
    }).catch(() => []);

    const escalatedTasks = await pb.collection('operations_tasks').getFullList({
      filter: 'escalation_level != "" && status != "Completed"',
      sort: '-priority',
      $autoCancel: false,
    }).catch(() => []);

    // 3. Fetch Decisions (Pending Quotes & Exit Audits)
    const pendingQuotes = await pb.collection('quotes').getFullList({
      filter: 'status = "Pending" || status = "Draft" || status = "Requested"',
      sort: '-created',
      $autoCancel: false,
    }).catch(() => []);

    // Build unified feed items
    const feed = [];

    // Map Workflows to Approvals
    pendingWorkflows.forEach(wf => {
      const isCritical = Number(wf.amount || 0) > 25000;
      feed.push({
        id: wf.id,
        itemType: 'APPROVAL',
        category: wf.workflow_type || 'Approval Request',
        urgency: isCritical ? 'Critical' : 'High',
        title: wf.title || `Authorize ${wf.workflow_type || 'Expense'}: ₹${Number(wf.amount || 0).toLocaleString('en-IN')}`,
        subtitle: wf.description || `Exceeds authorized staff threshold. Requires sign-off.`,
        amount: Number(wf.amount || 0),
        requesterName: wf.requested_by_name || 'Operations Staff',
        requesterPhone: wf.requested_by_phone || '',
        approverName: wf.approver_name || 'Jai Bhavani Operations',
        timestamp: wf.created || wf.requested_at || new Date().toISOString(),
        relatedEntityType: wf.related_entity_type || 'expenses',
        relatedEntityId: wf.related_entity_id || '',
        workflowId: wf.id,
        workflowNumber: wf.workflow_number,
        actions: ['APPROVE', 'REJECT', 'WHATSAPP']
      });
    });

    // Map Delayed Trips to Exceptions
    delayedTrips.forEach(trip => {
      const etaMs = new Date(trip.delivery_eta).getTime();
      const delayMinutes = Math.round((nowMs - etaMs) / (60 * 1000));
      const isCritical = delayMinutes >= 180;
      feed.push({
        id: `delay_${trip.id}`,
        itemType: 'EXCEPTION',
        category: 'In-Transit ETA Breach',
        urgency: isCritical ? 'Critical' : 'High',
        title: `${isCritical ? '🔥 CRITICAL DELAY' : '⚡ DELAY ALERT'}: ${trip.route || 'Shipment'} (${trip.truck_number || ''})`,
        subtitle: `Shipment is delayed by ${delayMinutes} mins beyond delivery ETA. Driver: ${trip.driver_name || 'N/A'}.`,
        amount: Number(trip.revenue || 0),
        requesterName: trip.driver_name || 'Assigned Driver',
        requesterPhone: trip.driver_phone || '',
        timestamp: trip.delivery_eta,
        relatedEntityType: 'trip_logs',
        relatedEntityId: trip.id,
        actions: ['CALL_DRIVER', 'WHATSAPP', 'DISMISS']
      });
    });

    // Map Open Breakdowns to Exceptions
    openBreakdowns.forEach(prob => {
      feed.push({
        id: `mnt_${prob.id}`,
        itemType: 'EXCEPTION',
        category: 'Vehicle Breakdown',
        urgency: 'Critical',
        title: `UNRESOLVED BREAKDOWN: Truck ${prob.truck_number || prob.truck_id || 'Fleet'}`,
        subtitle: prob.description || `Mechanical issue open without workshop closure. Assign job card.`,
        amount: Number(prob.estimated_cost || 0),
        requesterName: prob.driver_name || 'Fleet Operator',
        requesterPhone: prob.driver_phone || '',
        timestamp: prob.created || prob.date_reported || new Date().toISOString(),
        relatedEntityType: 'maintenance_problems',
        relatedEntityId: prob.id,
        actions: ['ASSIGN_WORKSHOP', 'WHATSAPP', 'DISMISS']
      });
    });

    // Map Pending Quotes to Decisions
    pendingQuotes.forEach(q => {
      const qAmount = Number(q.total_amount || q.amount || q.rate || 0);
      feed.push({
        id: `quote_${q.id}`,
        itemType: 'DECISION',
        category: 'Customer Quotation',
        urgency: qAmount > 50000 ? 'High' : 'Normal',
        title: `Quotation Review: ${q.customer_name || 'Client'} (₹${qAmount.toLocaleString('en-IN')})`,
        subtitle: `Route: ${q.origin || 'Origin'} -> ${q.destination || 'Destination'}. Vehicle: ${q.truck_size || '32ft Container'}.`,
        amount: qAmount,
        requesterName: q.customer_name || 'Customer Lead',
        requesterPhone: q.contact_number || q.customer_phone || '',
        timestamp: q.created || new Date().toISOString(),
        relatedEntityType: 'quotes',
        relatedEntityId: q.id,
        actions: ['APPROVE_QUOTE', 'CONVERT_TRIP', 'WHATSAPP']
      });
    });

    // Map Open Customer Tickets to Exceptions
    try {
      const ticketsPath = path.resolve(process.cwd(), 'data', 'customer_tickets.json');
      if (fs.existsSync(ticketsPath)) {
        const rawTickets = JSON.parse(fs.readFileSync(ticketsPath, 'utf8') || '[]');
        const openTickets = rawTickets.filter(t => t.status === 'Open' || t.status === 'Under Investigation');
        openTickets.forEach(t => {
          const isUrgent = (t.priority || '').toLowerCase() === 'urgent' || t.category === 'Delivery';
          feed.push({
            id: `tkt_${t.id}`,
            itemType: 'EXCEPTION',
            category: `Customer ${t.category || 'Dispute'}`,
            urgency: isUrgent ? 'Critical' : 'High',
            title: `🚨 ${t.category.toUpperCase()} DISPUTE #${t.ticket_number}: ${t.issue_type}`,
            subtitle: `${t.client_name} - ${t.subject || t.description}. Disputed: ₹${Number(t.disputed_amount || 0).toLocaleString('en-IN')}`,
            amount: Number(t.disputed_amount || 0),
            requesterName: t.client_name || 'Client',
            requesterPhone: t.client_phone || '',
            timestamp: t.created_at || new Date().toISOString(),
            relatedEntityType: 'customer_tickets',
            relatedEntityId: t.id,
            actions: ['CALL_CLIENT', 'RESOLVE_TICKET', 'WHATSAPP']
          });
        });
      }
    } catch (tktErr) {
      logger.warn('[OwnerInbox] Tickets feed warning: ' + tktErr.message);
    }

    // Map Company Vault Expiring / Expired Documents to Exceptions
    try {
      let cs = null;
      try {
        cs = await pb.collection('company_settings').getOne('companysettings', { $autoCancel: false });
      } catch {
        const lst = await pb.collection('company_settings').getList(1, 1, { $autoCancel: false }).catch(() => ({ items: [] }));
        cs = lst?.items?.[0] || null;
      }
      if (cs && cs.company_docs_json) {
        const vDocs = JSON.parse(cs.company_docs_json || '[]');
        const todayDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (Array.isArray(vDocs)) {
          vDocs.forEach(doc => {
            if (!doc || !doc.expiry_date) return;
            const iso = String(doc.expiry_date).split('T')[0].split(' ')[0];
            if (!iso || iso.startsWith('2099-')) return;
            const expDay = new Date(iso + 'T00:00:00');
            if (isNaN(expDay.getTime())) return;
            const daysLeft = Math.round((expDay.getTime() - todayDay.getTime()) / 86400000);
            if (daysLeft <= 60) {
              const urgency = daysLeft <= 7 ? 'Critical' : daysLeft <= 30 ? 'High' : 'Normal';
              const statusTxt = daysLeft < 0 ? `Expired ${Math.abs(daysLeft)} day(s) ago` : daysLeft === 0 ? 'Expires today' : `Expires in ${daysLeft} day(s)`;
              feed.push({
                id: `vault_${doc.id || iso}`,
                itemType: 'EXCEPTION',
                type: 'COMPANY_VAULT_EXPIRY',
                category: 'Company Vault Expiry',
                urgency,
                title: `${daysLeft <= 0 ? '🔴 EXPIRED' : '⚠️ EXPIRING'}: ${doc.title || 'Company Document'}`,
                subtitle: `${doc.category || 'Company Vault'} • ${statusTxt} (${iso})`,
                truck_number: doc.category || 'Company Vault',
                amount: 0,
                requesterName: 'Company Vault Compliance',
                timestamp: expDay.toISOString(),
                relatedEntityType: 'company_vault',
                relatedEntityId: doc.id || '',
                actions: ['OPEN_VAULT', 'DISMISS']
              });
            }
          });
        }
      }
    } catch (vaultErr) {
      logger.warn('[OwnerInbox] Company Vault feed warning: ' + vaultErr.message);
    }

    // Map HR Employee Document Expiry & Missing Docs Alerts to Exceptions
    try {
      const hrRes = await listDocumentAlerts({ status: 'open' }).catch(() => ({ alerts: [] }));
      (hrRes.alerts || []).slice(0, 30).forEach((al) => {
        const urgency = ['expired', 'critical_7d'].includes(al.severity) ? 'Critical' : ['warning_15d', 'missing_doc'].includes(al.severity) ? 'High' : 'Normal';
        const statusTxt = al.severity === 'missing_doc'
          ? 'Missing Mandatory Document'
          : al.days_remaining < 0
            ? `Expired ${Math.abs(al.days_remaining)} day(s) ago`
            : al.days_remaining === 0
              ? 'Expires today'
              : `Expires in ${al.days_remaining} day(s)`;
        feed.push({
          id: `hrdoc_${al.alert_key || al.id}`,
          itemType: 'EXCEPTION',
          type: 'HR_DOC_EXPIRY',
          category: 'HR Document Compliance',
          urgency,
          title: `${al.severity === 'expired' ? '🔴 EXPIRED' : al.severity === 'missing_doc' ? '📄 MISSING' : '⚠️ EXPIRING'}: ${al.employee_name} — ${al.doc_type}`,
          subtitle: `${(al.employee_type || 'Staff').toUpperCase()} • ${statusTxt}${al.expiry_date ? ` (${al.expiry_date})` : ''}`,
          amount: 0,
          requesterName: al.employee_name || 'HR Compliance',
          timestamp: al.expiry_date ? new Date(al.expiry_date + 'T00:00:00Z').toISOString() : new Date().toISOString(),
          relatedEntityType: 'hr_document_alerts',
          relatedEntityId: al.id || al.alert_key,
          actions: ['OPEN_EMPLOYEE_DOCS']
        });
      });

      const inProgExits = await listExitChecklists({ status: 'in_progress' }).catch(() => []);
      (inProgExits || []).forEach((ex) => {
        feed.push({
          id: `exit_${ex.id}`,
          itemType: 'DECISION',
          type: 'EXIT_CHECKLIST_PENDING',
          category: 'Employee Exit Clearance',
          urgency: ex.unreturned_assets_count > 0 ? 'High' : 'Normal',
          title: `Exit Clearance Pending: ${ex.employee_name} (${ex.checklist_code})`,
          subtitle: `${ex.exit_type} • ${ex.unreturned_assets_count || 0} asset(s) pending/deducted • Net F&F ₹${Number(ex.net_settlement_amount || 0).toLocaleString('en-IN')}`,
          amount: Number(ex.net_settlement_amount || 0),
          requesterName: ex.employee_name,
          timestamp: ex.updated_at || new Date().toISOString(),
          relatedEntityType: 'employee_exit_checklists',
          relatedEntityId: ex.id,
          actions: ['OPEN_EXIT_CHECKLIST']
        });
      });
    } catch (hrErr) {
      logger.warn('[OwnerInbox] HR compliance feed warning: ' + hrErr.message);
    }

    // Map SLA & Rule-Triggered Owner Escalations (Rule 01 / Bank Exceptions / Accidents)
    try {
      const openEsc = await listEscalations({ status: 'open' }).catch(() => []);
      (openEsc || []).forEach((esc) => {
        feed.push({
          id: `esc_${esc.id}`,
          itemType: 'EXCEPTION',
          type: 'OWNER_ESCALATION',
          category: `Owner Escalation (${esc.source_module || 'SLA'})`,
          urgency: esc.severity === 'Emergency' ? 'Critical' : (esc.severity || 'Critical'),
          title: `🚨 ${esc.title}`,
          subtitle: `${esc.summary || esc.entity_label} • Escalated to ${esc.owner_name || 'Jai Bhavani Operations'}`,
          amount: 0,
          requesterName: esc.source_module || 'Escalation Engine',
          timestamp: esc.escalated_at || esc.created_at || new Date().toISOString(),
          relatedEntityType: esc.entity_type,
          relatedEntityId: esc.entity_id,
          escalationId: esc.id,
          actions: ['ACKNOWLEDGE_ESCALATION', 'RESOLVE_ESCALATION']
        });
      });
    } catch (escErr) {
      logger.warn('[OwnerInbox] Escalations feed warning: ' + escErr.message);
    }

    // Map Escalated Client Support Tickets (escalation_level >= 2 or status === 'ESCALATED')
    try {
      const escTickets = await listTickets({ status: 'ESCALATED' }).catch(() => []);
      (escTickets || []).forEach((tkt) => {
        const alreadyInFeed = feed.some((f) => f.relatedEntityId === tkt.id);
        if (alreadyInFeed) return;
        feed.push({
          id: `tkt_esc_${tkt.id}`,
          itemType: 'EXCEPTION',
          type: 'SUPPORT_ESCALATION',
          category: `Client Escalation (${tkt.category || 'SUPPORT'})`,
          urgency: 'Critical',
          title: `🚨 ${tkt.ticket_number}: ${tkt.subject}`,
          subtitle: `${tkt.client_name} • ${tkt.truck_number || tkt.lr_number || 'Shipment'} • ${tkt.escalation_reason || 'Management escalation requested'}`,
          amount: 0,
          requesterName: tkt.client_name || 'Client Portal',
          timestamp: tkt.escalated_at || tkt.updated_at || tkt.created_at || new Date().toISOString(),
          relatedEntityType: 'support_ticket',
          relatedEntityId: tkt.id,
          ticketNumber: tkt.ticket_number,
          actions: ['OPEN_SUPPORT_TICKET']
        });
      });
    } catch (tktErr) {
      logger.warn('[OwnerInbox] Support tickets feed warning: ' + tktErr.message);
    }

    // Sort: Critical first, then High, then Normal, newest first
    const urgencyOrder = { Critical: 3, High: 2, Normal: 1 };
    feed.sort((a, b) => {
      const uDiff = (urgencyOrder[b.urgency] || 1) - (urgencyOrder[a.urgency] || 1);
      if (uDiff !== 0) return uDiff;
      return new Date(b.timestamp || 0) - new Date(a.timestamp || 0);
    });

    const pendingApprovalsAmount = pendingWorkflows.reduce((sum, wf) => sum + Number(wf.amount || 0), 0);
    const approvals = feed.filter(x => x.itemType === 'APPROVAL');
    const exceptions = feed.filter(x => x.itemType === 'EXCEPTION');
    const decisions = feed.filter(x => x.itemType === 'DECISION');

    const summary = {
      totalActionable: feed.length,
      pendingApprovalsCount: pendingWorkflows.length,
      pendingApprovalsAmount,
      activeExceptionsCount: exceptions.length,
      decisionsCount: pendingQuotes.length
    };

    res.json({ success: true, summary, feed, approvals, exceptions, decisions });
  } catch (err) {
    logger.error(`[OwnerInbox Error] ${err.message}`);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/owner-inbox/action
router.post('/action', async (req, res) => {
  try {
    const { itemId, workflowId, reason, actor } = req.body;
    const actionType = req.body.actionType || req.body.action;
    let verifiedActor = null;
    if (req.headers.authorization) {
      verifiedActor = await verifyBearerCredential(req.headers.authorization).catch(() => null);
    }
    const actorName = verifiedActor?.fullName || actor?.name || 'Vinod Kumar Rathod';
    const actorId = verifiedActor?.userId || actor?.id || 'usr_vinod_admin';

    if (actionType === 'APPROVE_WORKFLOW') {
      const wf = await pb.collection('operations_workflows').getOne(workflowId || itemId, { $autoCancel: false });
      if (wf) {
        if (wf.related_entity_type === 'purchase_requests') {
          if (!verifiedActor) {
            return res.status(401).json({ success: false, error: 'Authentication required to approve purchase requisitions.' });
          }
          if (!ADMIN_ROLES.has(String(verifiedActor.role || '').toLowerCase())) {
            return res.status(403).json({ success: false, error: 'Only Admin / Director / Owner can approve Director-level purchases.' });
          }
          await syncOwnerInboxPurchaseDecision({
            pbWorkflowId: wf.id,
            entityId: wf.related_entity_id,
            decision: 'APPROVE',
            remarks: reason || 'Approved from Owner Inbox (Phone/Web)',
            actor: verifiedActor,
          });
        }

        await pb.collection('operations_workflows').update(wf.id, {
          status: 'Approved',
          approved_at: new Date().toISOString(),
          decision_notes: reason || 'Approved by Executive Owner'
        }, { $autoCancel: false });

        // Update underlying entity if it was an expense
        if (wf.related_entity_type === 'expenses' && wf.related_entity_id) {
          await pb.collection('expenses').update(wf.related_entity_id, {
            status: 'Approved'
          }, { $autoCancel: false }).catch(() => {});
        }

        // Close associated task in Task Manager
        const tasks = await pb.collection('operations_tasks').getFullList({
          filter: `related_entity_id = "${wf.related_entity_id}" && status != "Completed"`,
          $autoCancel: false
        }).catch(() => []);
        for (const t of tasks) {
          await pb.collection('operations_tasks').update(t.id, {
            status: 'Completed',
            completed_at: new Date().toISOString()
          }, { $autoCancel: false }).catch(() => {});
        }

        ingestEvent({
          action: 'APPROVAL_GRANTED',
          module: 'FINANCE',
          entity_type: wf.related_entity_type || 'WORKFLOW',
          entity_id: wf.related_entity_id || wf.id,
          details: `Workflow ${wf.workflow_number || wf.id} (₹${Number(wf.amount || 0).toLocaleString('en-IN')}) authorized by ${actorName}.`,
          actor: { id: actorId, name: actorName, role: verifiedActor?.role || 'superuser' },
          new_values: { status: 'Approved', amount: wf.amount }
        });
      }
      return res.json({ success: true, message: 'Workflow approved & authorized successfully' });
    }

    if (actionType === 'REJECT_WORKFLOW') {
      const wf = await pb.collection('operations_workflows').getOne(workflowId || itemId, { $autoCancel: false });
      if (wf) {
        if (wf.related_entity_type === 'purchase_requests') {
          if (!verifiedActor) {
            return res.status(401).json({ success: false, error: 'Authentication required to reject purchase requisitions.' });
          }
          if (!ADMIN_ROLES.has(String(verifiedActor.role || '').toLowerCase())) {
            return res.status(403).json({ success: false, error: 'Only Admin / Director / Owner can reject Director-level purchases.' });
          }
          await syncOwnerInboxPurchaseDecision({
            pbWorkflowId: wf.id,
            entityId: wf.related_entity_id,
            decision: 'REJECT',
            remarks: reason || 'Declined from Owner Inbox',
            actor: verifiedActor,
          });
        }

        await pb.collection('operations_workflows').update(wf.id, {
          status: 'Rejected',
          approved_at: new Date().toISOString(),
          decision_notes: reason || 'Declined by Executive Owner'
        }, { $autoCancel: false });

        if (wf.related_entity_type === 'expenses' && wf.related_entity_id) {
          await pb.collection('expenses').update(wf.related_entity_id, {
            status: 'Rejected'
          }, { $autoCancel: false }).catch(() => {});
        }

        ingestEvent({
          action: 'APPROVAL_REJECTED',
          module: 'FINANCE',
          entity_type: wf.related_entity_type || 'WORKFLOW',
          entity_id: wf.related_entity_id || wf.id,
          details: `Workflow ${wf.workflow_number || wf.id} rejected by ${actorName}. Reason: ${reason || 'N/A'}`,
          actor: { id: actorId, name: actorName, role: verifiedActor?.role || 'superuser' },
          new_values: { status: 'Rejected', reason }
        });
      }
      return res.json({ success: true, message: 'Workflow rejected' });
    }

    res.status(400).json({ success: false, error: 'Unknown actionType' });
  } catch (err) {
    logger.error(`[OwnerInbox Action Error] ${err.message}`);
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
