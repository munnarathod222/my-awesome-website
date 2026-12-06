import express from 'express';
import {
  listTickets,
  getTicketStats,
  getTicketWithMessages,
  createTicket,
  addTicketMessage,
  escalateTicket,
  updateTicketStatus,
  submitTicketCsat,
} from '../services/supportTicketsService.js';
import logger from '../utils/logger.js';

const router = express.Router();

// 1. Ops: List all tickets with filters
router.get('/', async (req, res) => {
  try {
    const tickets = await listTickets({
      status: req.query.status || '',
      category: req.query.category || '',
      priority: req.query.priority || '',
      search: req.query.search || '',
    });
    return res.json({ success: true, count: tickets.length, tickets });
  } catch (err) {
    logger.error('[Tickets] List error: ' + err.message);
    return res.status(err.statusCode || 500).json({ success: false, error: err.message, tickets: [] });
  }
});

// 2. Ops: Real-time KPI aggregations
router.get('/stats', async (req, res) => {
  try {
    const stats = await getTicketStats();
    return res.json({ success: true, stats });
  } catch (err) {
    logger.error('[Tickets] Stats error: ' + err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

// 3. Client Portal: Fetch tickets scoped to client (internal notes stripped)
router.get('/client/my-tickets', async (req, res) => {
  try {
    const { clientId, email, clientName } = req.query;
    const tickets = await listTickets({
      clientId,
      email,
      clientName,
      forClient: true,
    });
    return res.json({ success: true, count: tickets.length, tickets });
  } catch (err) {
    logger.error('[Tickets] Client list error: ' + err.message);
    return res.status(500).json({ success: false, error: err.message, tickets: [] });
  }
});

// 4. Create new support ticket (Client Portal or Ops)
router.post('/create', async (req, res) => {
  try {
    const ticket = await createTicket(req.body || {});
    return res.status(201).json({
      success: true,
      message: `Support Ticket ${ticket.ticket_number} raised successfully.`,
      ticket,
    });
  } catch (err) {
    logger.error('[Tickets] Create error: ' + err.message);
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

// 5. Get single ticket + hydrated consignment + messages
router.get('/:id', async (req, res) => {
  try {
    const forClient = String(req.query.scope || '').toLowerCase() === 'client';
    const data = await getTicketWithMessages(req.params.id, { forClient });
    return res.json({ success: true, ...data });
  } catch (err) {
    return res.status(err.statusCode || 404).json({ success: false, error: err.message });
  }
});

// 6. Two-way messaging (Public Reply or Internal Ops Note)
router.post('/:id/messages', async (req, res) => {
  try {
    const { senderRole, senderName, message, isInternalNote, attachments } = req.body || {};
    const out = await addTicketMessage(req.params.id, {
      senderRole,
      senderName,
      message,
      isInternalNote,
      attachments,
    });
    return res.status(201).json({ success: true, ...out });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

// Legacy client reply endpoint
router.post('/client/reply', async (req, res) => {
  try {
    const { ticketId, ticketNumber, message, author = 'Client', evidenceUrl = '' } = req.body || {};
    const out = await addTicketMessage(ticketId || ticketNumber, {
      senderRole: 'CLIENT',
      senderName: author,
      message,
      isInternalNote: false,
      attachments: evidenceUrl ? [evidenceUrl] : [],
    });
    return res.json({ success: true, message: 'Reply added successfully.', ticket: out.ticket });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

// 7. Escalate ticket to Management / Owner Inbox
router.post('/:id/escalate', async (req, res) => {
  try {
    const { reason, escalatedBy } = req.body || {};
    const ticket = await escalateTicket(req.params.id, { reason, escalatedBy });
    return res.json({
      success: true,
      message: `Ticket ${ticket.ticket_number} escalated to Management & Owner Inbox.`,
      ticket,
    });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

// 8. Update status / priority / assignment / resolution
router.patch('/:id/status', async (req, res) => {
  try {
    const ticket = await updateTicketStatus(req.params.id, req.body || {});
    return res.json({ success: true, ticket });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

// 9. Client CSAT Rating (1-5 stars)
router.post('/:id/csat', async (req, res) => {
  try {
    const ticket = await submitTicketCsat(req.params.id, req.body || {});
    return res.json({
      success: true,
      message: `Thank you for rating ${ticket.ticket_number}!`,
      ticket,
    });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

// Legacy client resolve endpoint
router.post('/client/resolve', async (req, res) => {
  try {
    const { ticketId, ticketNumber, rating = 5, feedback = '' } = req.body || {};
    const ticket = await submitTicketCsat(ticketId || ticketNumber, { rating, feedback });
    return res.json({
      success: true,
      message: `Ticket ${ticket.ticket_number} marked as Resolved. Thank you for your feedback!`,
      ticket,
    });
  } catch (err) {
    return res.status(err.statusCode || 400).json({ success: false, error: err.message });
  }
});

export default router;
