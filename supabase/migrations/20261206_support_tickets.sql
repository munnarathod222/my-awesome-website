-- =============================================================================
-- Two-Way Support, Disputes & Escalation System
-- Tables: public.support_tickets, public.ticket_messages, public.ticket_evidence
-- =============================================================================

CREATE SEQUENCE IF NOT EXISTS public.jbc_support_ticket_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number TEXT UNIQUE NOT NULL DEFAULT ('JBC/TKT/' || lpad(nextval('public.jbc_support_ticket_seq')::text, 4, '0')),
  client_id TEXT NOT NULL,
  client_name TEXT NOT NULL DEFAULT 'Client Partner',
  client_email TEXT DEFAULT '',
  client_phone TEXT DEFAULT '',
  trip_id TEXT NULL,
  trip_number TEXT DEFAULT '',
  lr_number TEXT DEFAULT '',
  truck_number TEXT DEFAULT '',
  driver_id TEXT NULL,
  driver_name TEXT DEFAULT '',
  driver_phone TEXT DEFAULT '',
  category TEXT NOT NULL DEFAULT 'OTHER' CHECK (category IN ('DELAY', 'DAMAGE', 'POD', 'BILLING', 'DRIVER', 'OTHER')),
  priority TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'INVESTIGATING', 'ESCALATED', 'RESOLVED', 'CLOSED')),
  subject TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  evidence_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  escalation_level INTEGER NOT NULL DEFAULT 0 CHECK (escalation_level BETWEEN 0 AND 2),
  escalated_at TIMESTAMPTZ NULL,
  escalation_reason TEXT DEFAULT '',
  assigned_to TEXT DEFAULT '',
  resolution_summary TEXT DEFAULT '',
  sla_due_at TIMESTAMPTZ NOT NULL,
  resolved_at TIMESTAMPTZ NULL,
  csat_rating INTEGER NULL CHECK (csat_rating BETWEEN 1 AND 5),
  csat_feedback TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ticket_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('CLIENT', 'OPS', 'SYSTEM')),
  sender_name TEXT NOT NULL DEFAULT 'Operations Team',
  message TEXT NOT NULL,
  is_internal_note BOOLEAN NOT NULL DEFAULT FALSE,
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ticket_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  uploaded_by_role TEXT NOT NULL DEFAULT 'CLIENT' CHECK (uploaded_by_role IN ('CLIENT', 'OPS')),
  file_name TEXT NOT NULL DEFAULT 'evidence',
  file_url TEXT NOT NULL,
  mime_type TEXT DEFAULT 'application/octet-stream',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_client_id ON public.support_tickets(client_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status_prio ON public.support_tickets(status, priority, sla_due_at);
CREATE INDEX IF NOT EXISTS idx_support_tickets_escalated ON public.support_tickets(escalation_level, status);
CREATE INDEX IF NOT EXISTS idx_ticket_messages_ticket_id ON public.ticket_messages(ticket_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_ticket_evidence_ticket_id ON public.ticket_evidence(ticket_id, created_at ASC);

-- Row Level Security
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_evidence ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.support_tickets FROM anon;
REVOKE ALL ON public.ticket_messages FROM anon;
REVOKE ALL ON public.ticket_evidence FROM anon;

CREATE OR REPLACE FUNCTION public.jbc_jwt_is_ops_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(auth.jwt() ->> 'role', '') IN ('superuser', 'super_admin', 'owner', 'admin', 'manager', 'fleet_manager', 'supervisor', 'ops');
$$;

CREATE OR REPLACE FUNCTION public.jbc_jwt_client_id()
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(COALESCE(auth.jwt() ->> 'client_id', ''), '');
$$;

-- Support Tickets Policies
DROP POLICY IF EXISTS p_support_tickets_ops_all ON public.support_tickets;
CREATE POLICY p_support_tickets_ops_all ON public.support_tickets FOR ALL
  TO authenticated USING (public.jbc_jwt_is_ops_admin()) WITH CHECK (public.jbc_jwt_is_ops_admin());

DROP POLICY IF EXISTS p_support_tickets_client_select ON public.support_tickets;
CREATE POLICY p_support_tickets_client_select ON public.support_tickets FOR SELECT
  TO authenticated USING (client_id = public.jbc_jwt_client_id());

DROP POLICY IF EXISTS p_support_tickets_client_insert ON public.support_tickets;
CREATE POLICY p_support_tickets_client_insert ON public.support_tickets FOR INSERT
  TO authenticated WITH CHECK (client_id = public.jbc_jwt_client_id());

-- Ticket Messages Policies (Clients cannot see internal ops notes)
DROP POLICY IF EXISTS p_ticket_messages_ops_all ON public.ticket_messages;
CREATE POLICY p_ticket_messages_ops_all ON public.ticket_messages FOR ALL
  TO authenticated USING (public.jbc_jwt_is_ops_admin()) WITH CHECK (public.jbc_jwt_is_ops_admin());

DROP POLICY IF EXISTS p_ticket_messages_client_select ON public.ticket_messages;
CREATE POLICY p_ticket_messages_client_select ON public.ticket_messages FOR SELECT
  TO authenticated USING (
    is_internal_note = FALSE AND EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id = ticket_messages.ticket_id AND t.client_id = public.jbc_jwt_client_id()
    )
  );

DROP POLICY IF EXISTS p_ticket_messages_client_insert ON public.ticket_messages;
CREATE POLICY p_ticket_messages_client_insert ON public.ticket_messages FOR INSERT
  TO authenticated WITH CHECK (
    sender_role = 'CLIENT' AND is_internal_note = FALSE AND EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id = ticket_messages.ticket_id AND t.client_id = public.jbc_jwt_client_id()
    )
  );

-- Ticket Evidence Policies
DROP POLICY IF EXISTS p_ticket_evidence_ops_all ON public.ticket_evidence;
CREATE POLICY p_ticket_evidence_ops_all ON public.ticket_evidence FOR ALL
  TO authenticated USING (public.jbc_jwt_is_ops_admin()) WITH CHECK (public.jbc_jwt_is_ops_admin());

DROP POLICY IF EXISTS p_ticket_evidence_client_select ON public.ticket_evidence;
CREATE POLICY p_ticket_evidence_client_select ON public.ticket_evidence FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id = ticket_evidence.ticket_id AND t.client_id = public.jbc_jwt_client_id()
    )
  );
