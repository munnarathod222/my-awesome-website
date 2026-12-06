import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pb from '../utils/pocketbaseClient.js';
import getWorkforceDb from './supabaseWorkforceClient.js';
import { escalateToOwner, resolvePrimaryOwner } from './escalationLedgerService.js';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_FILE = path.resolve(__dirname, '../../../../data/support_tickets_store.json');

function readLocalStore() {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const d = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      if (d && Array.isArray(d.tickets)) return { tickets: d.tickets, messages: Array.isArray(d.messages) ? d.messages : [] };
    }
  } catch (_) {}
  return { tickets: [], messages: [] };
}

function writeLocalStore(store) {
  try {
    const dir = path.dirname(STORE_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch (_) {}
}

export const VALID_CATEGORIES = new Set(['DELAY', 'DAMAGE', 'POD', 'BILLING', 'DRIVER', 'OTHER']);
export const VALID_PRIORITIES = new Set(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
export const VALID_STATUSES = new Set(['OPEN', 'INVESTIGATING', 'ESCALATED', 'RESOLVED', 'CLOSED']);

function normalizeCategory(raw) {
  const s = String(raw || 'OTHER').trim().toUpperCase();
  if (VALID_CATEGORIES.has(s)) return s;
  if (s.includes('DELAY') || s.includes('DELIVERY')) return 'DELAY';
  if (s.includes('DAMAGE') || s.includes('SHORT')) return 'DAMAGE';
  if (s.includes('POD') || s.includes('DOC')) return 'POD';
  if (s.includes('BILL') || s.includes('INV')) return 'BILLING';
  if (s.includes('DRIVER')) return 'DRIVER';
  return 'OTHER';
}

function normalizePriority(raw) {
  const s = String(raw || 'MEDIUM').trim().toUpperCase();
  if (VALID_PRIORITIES.has(s)) return s;
  if (s.includes('URGENT') || s.includes('CRIT')) return 'CRITICAL';
  if (s.includes('HIGH')) return 'HIGH';
  if (s.includes('LOW')) return 'LOW';
  return 'MEDIUM';
}

function normalizeStatus(raw) {
  const s = String(raw || 'OPEN').trim().toUpperCase();
  if (VALID_STATUSES.has(s)) return s;
  if (s.includes('INVEST')) return 'INVESTIGATING';
  if (s.includes('ESCAL')) return 'ESCALATED';
  if (s.includes('RESOLV')) return 'RESOLVED';
  if (s.includes('CLOS')) return 'CLOSED';
  return 'OPEN';
}

export function computeSlaDueAt(category, priority, fromMs = Date.now()) {
  const p = normalizePriority(priority);
  const c = normalizeCategory(category);
  let hours = 12;
  if (p === 'CRITICAL') hours = 2;
  else if (p === 'HIGH' || c === 'DELAY' || c === 'DAMAGE') hours = 4;
  else if (p === 'MEDIUM' || c === 'POD' || c === 'BILLING' || c === 'DRIVER') hours = 12;
  else hours = 24;
  return new Date(fromMs + hours * 3600 * 1000).toISOString();
}

let pbTicketsReady = false;
let pbMessagesReady = false;

async function ensurePbCollections() {
  if (!pbTicketsReady) {
    try {
      await pb.collections.getOne('support_tickets', { $autoCancel: false });
      pbTicketsReady = true;
    } catch {
      try {
        await pb.collections.create({
          name: 'support_tickets',
          type: 'base',
          fields: [
            { name: 'ticket_id', type: 'text', required: true },
            { name: 'ticket_number', type: 'text', required: false },
            { name: 'client_id', type: 'text', required: false },
            { name: 'status', type: 'text', required: false },
            { name: 'payload', type: 'json', required: false },
          ],
        }, { $autoCancel: false });
        pbTicketsReady = true;
      } catch (e) {
        logger.warn('[SupportTickets] PB support_tickets init warning:', e.message);
      }
    }
  }
  if (!pbMessagesReady) {
    try {
      await pb.collections.getOne('ticket_messages', { $autoCancel: false });
      pbMessagesReady = true;
    } catch {
      try {
        await pb.collections.create({
          name: 'ticket_messages',
          type: 'base',
          fields: [
            { name: 'msg_id', type: 'text', required: true },
            { name: 'ticket_id', type: 'text', required: true },
            { name: 'payload', type: 'json', required: false },
          ],
        }, { $autoCancel: false });
        pbMessagesReady = true;
      } catch (e) {
        logger.warn('[SupportTickets] PB ticket_messages init warning:', e.message);
      }
    }
  }
}

async function listTicketsRaw() {
  try {
    const db = getWorkforceDb();
    if (db.isConfigured()) {
      const rows = await db.select('support_tickets', { select: '*', order: 'created_at.desc', limit: '500' });
      if (Array.isArray(rows)) return rows;
    }
  } catch (_) {}

  await ensurePbCollections();
  try {
    const recs = await pb.collection('support_tickets').getFullList({ sort: '-created', $autoCancel: false });
    const pbTickets = (recs || []).map((r) => {
      const p = typeof r.payload === 'string' ? JSON.parse(r.payload) : (r.payload || {});
      return { ...p, id: p.id || r.ticket_id || r.id };
    });
    if (pbTickets.length > 0) return pbTickets;
  } catch (e) {
    logger.warn('[SupportTickets] PB list error:', e.message);
  }
  return readLocalStore().tickets;
}

async function listMessagesRaw(ticketId) {
  try {
    const db = getWorkforceDb();
    if (db.isConfigured()) {
      const rows = await db.select('ticket_messages', {
        select: '*',
        ticket_id: `eq.${ticketId}`,
        order: 'created_at.asc',
        limit: '500',
      });
      if (Array.isArray(rows)) return rows;
    }
  } catch (_) {}

  await ensurePbCollections();
  try {
    const recs = await pb.collection('ticket_messages').getFullList({
      filter: `ticket_id="${String(ticketId).replace(/"/g, '')}"`,
      sort: 'created',
      $autoCancel: false,
    });
    const pbMsgs = (recs || [])
      .map((r) => (typeof r.payload === 'string' ? JSON.parse(r.payload) : (r.payload || {})))
      .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0));
    if (pbMsgs.length > 0) return pbMsgs;
  } catch (_) {}
  return readLocalStore().messages.filter((m) => m.ticket_id === ticketId);
}

async function saveTicketRecord(ticket, isNew = false) {
  try {
    const db = getWorkforceDb();
    if (db.isConfigured()) {
      if (isNew) {
        await db.insert('support_tickets', ticket);
      } else {
        await db.update('support_tickets', { id: `eq.${ticket.id}` }, ticket);
      }
    }
  } catch (err) {
    logger.warn('[SupportTickets] Supabase save fallback:', err.message);
  }

  await ensurePbCollections();
  try {
    const existing = await pb.collection('support_tickets').getList(1, 1, {
      filter: `ticket_id="${String(ticket.id).replace(/"/g, '')}"`,
      $autoCancel: false,
    }).catch(() => null);
    const body = {
      ticket_id: ticket.id,
      ticket_number: ticket.ticket_number,
      client_id: ticket.client_id,
      status: ticket.status,
      payload: ticket,
    };
    if (existing?.items?.length) {
      await pb.collection('support_tickets').update(existing.items[0].id, body, { $autoCancel: false });
    } else {
      await pb.collection('support_tickets').create(body, { $autoCancel: false });
    }
  } catch (err) {
    logger.warn('[SupportTickets] PB save warning:', err.message);
  }
  const store = readLocalStore();
  const idx = store.tickets.findIndex((t) => t.id === ticket.id);
  if (idx >= 0) store.tickets[idx] = ticket;
  else store.tickets.unshift(ticket);
  writeLocalStore(store);
  return ticket;
}

async function saveMessageRecord(msg) {
  try {
    const db = getWorkforceDb();
    if (db.isConfigured()) {
      await db.insert('ticket_messages', msg);
    }
  } catch (err) {
    logger.warn('[SupportTickets] Supabase message fallback:', err.message);
  }

  await ensurePbCollections();
  try {
    await pb.collection('ticket_messages').create({
      msg_id: msg.id,
      ticket_id: msg.ticket_id,
      payload: msg,
    }, { $autoCancel: false });
  } catch (err) {
    logger.warn('[SupportTickets] PB message save warning:', err.message);
  }
  const store = readLocalStore();
  store.messages.push(msg);
  writeLocalStore(store);
  return msg;
}

async function nextTicketNumber() {
  const all = await listTicketsRaw();
  let maxNum = 0;
  for (const t of all) {
    const m = String(t.ticket_number || '').match(/JBC\/TKT\/(\d+)/i);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `JBC/TKT/${String(maxNum + 1).padStart(4, '0')}`;
}

async function hydrateTicketDetails(ticket) {
  let trip = null;
  let driver = null;
  let client = null;
  try {
    if (ticket.trip_id) {
      trip = await pb.collection('trip_logs').getOne(ticket.trip_id, { $autoCancel: false }).catch(() => null);
    }
    if (!trip && (ticket.lr_number || ticket.trip_number)) {
      const q = ticket.lr_number || ticket.trip_number;
      const list = await pb.collection('trip_logs').getList(1, 1, {
        filter: `lr_number="${String(q).replace(/"/g, '')}" || trip_number="${String(q).replace(/"/g, '')}"`,
        $autoCancel: false,
      }).catch(() => null);
      trip = list?.items?.[0] || null;
    }
    if (ticket.driver_id) {
      driver = await pb.collection('employees').getOne(ticket.driver_id, { $autoCancel: false }).catch(() => null);
    }
    if (ticket.client_id && ticket.client_id !== 'client-portal') {
      client = await pb.collection('clients').getOne(ticket.client_id, { $autoCancel: false }).catch(() => null);
    }
  } catch (_) {}

  return {
    ...ticket,
    client_name: ticket.client_name || client?.company_name || client?.name || 'Client Partner',
    client_email: ticket.client_email || client?.email || '',
    client_phone: ticket.client_phone || client?.phone || '',
    truck_number: ticket.truck_number || trip?.truck_number || '',
    lr_number: ticket.lr_number || trip?.lr_number || '',
    trip_number: ticket.trip_number || trip?.trip_number || trip?.lr_number || '',
    driver_name: ticket.driver_name || trip?.driver_name || driver?.full_name || driver?.name || '',
    driver_phone: ticket.driver_phone || trip?.driver_phone || driver?.phone || '',
    route_summary: trip ? (trip.route || [trip.origin, trip.destination].filter(Boolean).join(' → ')) : (ticket.route_summary || ''),
    pod_url: trip?.pod_url || trip?.pod_document || '',
    trip_status: trip?.trip_status || '',
  };
}

export async function listTickets({ status = '', category = '', priority = '', search = '', clientId = '', email = '', clientName = '', forClient = false } = {}) {
  const all = await listTicketsRaw();
  const st = status && status !== 'all' ? normalizeStatus(status) : '';
  const cat = category && category !== 'all' ? normalizeCategory(category) : '';
  const pr = priority && priority !== 'all' ? normalizePriority(priority) : '';
  const q = String(search || '').trim().toLowerCase();

  let filtered = all.filter((t) => {
    if (forClient && (clientId || email || clientName)) {
      const cId = String(clientId || '').toLowerCase().trim();
      const em = String(email || '').toLowerCase().trim();
      const cn = String(clientName || '').toLowerCase().trim();
      const matchId = cId && String(t.client_id || '').toLowerCase() === cId;
      const matchEm = em && String(t.client_email || '').toLowerCase() === em;
      const matchNm = cn && (String(t.client_name || '').toLowerCase().includes(cn) || cn.includes(String(t.client_name || '').toLowerCase()));
      if (!matchId && !matchEm && !matchNm) return false;
    }
    if (st && normalizeStatus(t.status) !== st) return false;
    if (cat && normalizeCategory(t.category) !== cat) return false;
    if (pr && normalizePriority(t.priority) !== pr) return false;
    if (q) {
      const hay = `${t.ticket_number || ''} ${t.subject || ''} ${t.client_name || ''} ${t.truck_number || ''} ${t.lr_number || ''} ${t.description || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  return filtered;
}

export async function getTicketStats() {
  const all = await listTicketsRaw();
  const total = all.length;
  const openOrInvestigating = all.filter((t) => ['OPEN', 'INVESTIGATING'].includes(normalizeStatus(t.status))).length;
  const escalatedCritical = all.filter((t) => normalizeStatus(t.status) === 'ESCALATED' || Number(t.escalation_level || 0) >= 2).length;
  const resolved = all.filter((t) => ['RESOLVED', 'CLOSED'].includes(normalizeStatus(t.status))).length;

  const rated = all.filter((t) => Number.isFinite(Number(t.csat_rating)) && Number(t.csat_rating) >= 1);
  const avgCsat = rated.length > 0 ? rated.reduce((s, t) => s + Number(t.csat_rating), 0) / rated.length : 0;
  const csatSatisfactionPct = rated.length > 0 ? Math.round((avgCsat / 5) * 100) : null;

  const categoryCounts = { DELAY: 0, DAMAGE: 0, POD: 0, BILLING: 0, DRIVER: 0, OTHER: 0 };
  for (const t of all) {
    const c = normalizeCategory(t.category);
    categoryCounts[c] = (categoryCounts[c] || 0) + 1;
  }

  return {
    total,
    openOrInvestigating,
    escalatedCritical,
    resolved,
    csatSatisfactionPct,
    avgCsat: rated.length > 0 ? Math.round(avgCsat * 10) / 10 : null,
    csatCount: rated.length,
    categoryCounts,
  };
}

export async function getTicketWithMessages(id, { forClient = false } = {}) {
  const all = await listTicketsRaw();
  const found = all.find((t) => t.id === id || t.ticket_number === id);
  if (!found) {
    const err = new Error('Support ticket not found.');
    err.statusCode = 404;
    throw err;
  }
  const [hydrated, msgs] = await Promise.all([
    hydrateTicketDetails(found),
    listMessagesRaw(found.id),
  ]);
  const visibleMessages = forClient ? msgs.filter((m) => !m.is_internal_note) : msgs;
  return { ticket: hydrated, messages: visibleMessages };
}

export async function createTicket(payload = {}) {
  const category = normalizeCategory(payload.category || payload.issueType);
  const priority = normalizePriority(payload.priority || (category === 'DAMAGE' ? 'HIGH' : 'MEDIUM'));
  const subject = String(payload.subject || payload.issueType || `${category} Issue`).trim();
  const description = String(payload.description || '').trim();
  if (!subject && !description) {
    const err = new Error('Subject or description is required.');
    err.statusCode = 400;
    throw err;
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const ticket_number = await nextTicketNumber();
  const evidenceArr = Array.isArray(payload.evidence_urls)
    ? payload.evidence_urls.filter(Boolean)
    : (payload.evidenceUrl ? [String(payload.evidenceUrl)] : []);

  const ticket = await hydrateTicketDetails({
    id,
    ticket_number,
    client_id: String(payload.clientId || payload.client_id || 'client-portal'),
    client_name: String(payload.clientName || payload.client_name || 'Valued Client').trim(),
    client_email: String(payload.clientEmail || payload.client_email || '').trim(),
    client_phone: String(payload.clientPhone || payload.client_phone || '').trim(),
    trip_id: payload.tripId || payload.trip_id || null,
    trip_number: String(payload.tripNumber || payload.trip_number || '').trim(),
    lr_number: String(payload.lrNumber || payload.lr_number || '').trim(),
    truck_number: String(payload.truckNumber || payload.truck_number || '').trim(),
    driver_id: payload.driverId || payload.driver_id || null,
    driver_name: String(payload.driverName || payload.driver_name || '').trim(),
    driver_phone: String(payload.driverPhone || payload.driver_phone || '').trim(),
    category,
    priority,
    status: 'OPEN',
    subject,
    description,
    evidence_urls: evidenceArr,
    escalation_level: 0,
    escalated_at: null,
    escalation_reason: '',
    assigned_to: '',
    resolution_summary: '',
    sla_due_at: computeSlaDueAt(category, priority),
    resolved_at: null,
    csat_rating: null,
    csat_feedback: null,
    created_at: now,
    updated_at: now,
  });

  await saveTicketRecord(ticket, true);
  await saveMessageRecord({
    id: crypto.randomUUID(),
    ticket_id: id,
    sender_role: 'CLIENT',
    sender_name: ticket.client_name,
    message: description || subject,
    is_internal_note: false,
    attachments: evidenceArr,
    created_at: now,
  });

  // Notify internal operations todo queue
  pb.collection('todos').create({
    title: `🎫 [${ticket.category}] ${ticket.ticket_number}: ${ticket.subject}`,
    description: `Client: ${ticket.client_name}\nTruck/LR: ${ticket.truck_number || ticket.lr_number || 'N/A'}\nPriority: ${ticket.priority}`,
    status: 'pending',
    priority: ['CRITICAL', 'HIGH'].includes(ticket.priority) ? 'high' : 'medium',
    due_date: ticket.sla_due_at.slice(0, 10),
  }, { $autoCancel: false }).catch(() => {});

  return ticket;
}

export async function addTicketMessage(id, { senderRole = 'OPS', senderName = 'Operations Team', message = '', isInternalNote = false, attachments = [] } = {}) {
  const cleanMsg = String(message || '').trim();
  if (!cleanMsg) {
    const err = new Error('Message cannot be empty.');
    err.statusCode = 400;
    throw err;
  }
  const all = await listTicketsRaw();
  const ticket = all.find((t) => t.id === id || t.ticket_number === id);
  if (!ticket) {
    const err = new Error('Support ticket not found.');
    err.statusCode = 404;
    throw err;
  }
  const role = ['CLIENT', 'OPS', 'SYSTEM'].includes(String(senderRole).toUpperCase())
    ? String(senderRole).toUpperCase()
    : 'OPS';
  const now = new Date().toISOString();
  const msg = await saveMessageRecord({
    id: crypto.randomUUID(),
    ticket_id: ticket.id,
    sender_role: role,
    sender_name: String(senderName || (role === 'CLIENT' ? ticket.client_name : 'Operations Team')),
    message: cleanMsg,
    is_internal_note: role === 'OPS' ? Boolean(isInternalNote) : false,
    attachments: Array.isArray(attachments) ? attachments : [],
    created_at: now,
  });

  if (role === 'OPS' && ticket.status === 'OPEN' && !isInternalNote) {
    ticket.status = 'INVESTIGATING';
  }
  ticket.updated_at = now;
  await saveTicketRecord(ticket, false);
  return { ticket, message: msg };
}

export async function escalateTicket(id, { reason = 'Urgent management attention requested', escalatedBy = 'Client / Ops' } = {}) {
  const all = await listTicketsRaw();
  const ticket = all.find((t) => t.id === id || t.ticket_number === id);
  if (!ticket) {
    const err = new Error('Support ticket not found.');
    err.statusCode = 404;
    throw err;
  }
  const now = new Date().toISOString();
  const cleanReason = String(reason || 'Urgent management escalation').trim();

  ticket.status = 'ESCALATED';
  ticket.priority = 'CRITICAL';
  ticket.escalation_level = 2;
  ticket.escalated_at = now;
  ticket.escalation_reason = cleanReason;
  ticket.updated_at = now;

  await saveTicketRecord(ticket, false);
  await saveMessageRecord({
    id: crypto.randomUUID(),
    ticket_id: ticket.id,
    sender_role: 'SYSTEM',
    sender_name: 'Escalation Engine',
    message: `🚨 Escalated to Senior Management / Owner Inbox by ${escalatedBy}: ${cleanReason}`,
    is_internal_note: false,
    attachments: [],
    created_at: now,
  });

  // Surface in Owner Inbox / Escalation Ledger
  const owner = await resolvePrimaryOwner().catch(() => ({ email: 'operations@jaibhavanicargo.com' }));
  escalateToOwner({
    escalationKey: `support_ticket:${ticket.id}`,
    sourceModule: 'Support & Complaints',
    entityType: 'support_ticket',
    entityId: ticket.id,
    entityLabel: ticket.ticket_number,
    title: `🚨 Escalated Ticket ${ticket.ticket_number} (${ticket.client_name})`,
    summary: `${ticket.subject} — ${cleanReason}`,
    severity: 'Critical',
    tier: 3,
    slaDueAt: ticket.sla_due_at,
  }).catch(() => {});

  pb.collection('todos').create({
    title: `🚨 ESCALATED ${ticket.ticket_number}: ${ticket.subject}`,
    description: `Notify ${owner.email}\nClient: ${ticket.client_name}\nReason: ${cleanReason}`,
    status: 'pending',
    priority: 'high',
    due_date: now.slice(0, 10),
  }, { $autoCancel: false }).catch(() => {});

  return ticket;
}

export async function updateTicketStatus(id, { status, priority, assigned_to, resolution_summary, actorName = 'Operations Team' } = {}) {
  const all = await listTicketsRaw();
  const ticket = all.find((t) => t.id === id || t.ticket_number === id);
  if (!ticket) {
    const err = new Error('Support ticket not found.');
    err.statusCode = 404;
    throw err;
  }
  const now = new Date().toISOString();
  if (status) ticket.status = normalizeStatus(status);
  if (priority) ticket.priority = normalizePriority(priority);
  if (assigned_to !== undefined) ticket.assigned_to = String(assigned_to || '');
  if (resolution_summary !== undefined) ticket.resolution_summary = String(resolution_summary || '');
  if (ticket.status === 'RESOLVED' && !ticket.resolved_at) {
    ticket.resolved_at = now;
  }
  ticket.updated_at = now;

  await saveTicketRecord(ticket, false);
  await saveMessageRecord({
    id: crypto.randomUUID(),
    ticket_id: ticket.id,
    sender_role: 'SYSTEM',
    sender_name: actorName,
    message: `Status updated to ${ticket.status}${ticket.resolution_summary ? ` — ${ticket.resolution_summary}` : ''}`,
    is_internal_note: false,
    attachments: [],
    created_at: now,
  });
  return ticket;
}

export async function submitTicketCsat(id, { rating, feedback = '' } = {}) {
  const num = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));
  const all = await listTicketsRaw();
  const ticket = all.find((t) => t.id === id || t.ticket_number === id);
  if (!ticket) {
    const err = new Error('Support ticket not found.');
    err.statusCode = 404;
    throw err;
  }
  const now = new Date().toISOString();
  ticket.csat_rating = num;
  ticket.csat_feedback = String(feedback || '').trim();
  if (ticket.status === 'RESOLVED') ticket.status = 'CLOSED';
  if (!ticket.resolved_at) ticket.resolved_at = now;
  ticket.updated_at = now;

  await saveTicketRecord(ticket, false);
  await saveMessageRecord({
    id: crypto.randomUUID(),
    ticket_id: ticket.id,
    sender_role: 'CLIENT',
    sender_name: ticket.client_name || 'Client',
    message: `Submitted ${num}★ CSAT rating${ticket.csat_feedback ? `: "${ticket.csat_feedback}"` : '.'}`,
    is_internal_note: false,
    attachments: [],
    created_at: now,
  });
  return ticket;
}
