-- =============================================================================
-- JAI BHAVANI CARGO - PURCHASE APPROVAL SYSTEM SCHEMA
-- Target: Supabase PostgreSQL 15+ (Idempotent, Timezone-Aware: Asia/Kolkata)
-- Depends on: 20261201_biometric_attendance.sql (public.employees, helper funcs)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION public.jbc_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.jbc_prevent_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Table % is immutable (% operations are prohibited for audit integrity)', TG_TABLE_NAME, TG_OP;
END;
$$;

-- ── 1. PREFERRED PURCHASE VENDORS ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.purchase_vendors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_code VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  category VARCHAR(40) NOT NULL DEFAULT 'GENERAL'
    CHECK (category IN ('STATIONERY', 'FUEL_CARD', 'REPAIR', 'EQUIPMENT', 'GENERAL')),
  contact_person VARCHAR(120) DEFAULT '',
  phone VARCHAR(40) DEFAULT '',
  email VARCHAR(160) DEFAULT '',
  gstin VARCHAR(30) DEFAULT '',
  upi_or_bank_note TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_purchase_vendors_cat ON public.purchase_vendors (category, is_active);

DROP TRIGGER IF EXISTS trg_purchase_vendors_updated_at ON public.purchase_vendors;
CREATE TRIGGER trg_purchase_vendors_updated_at
  BEFORE UPDATE ON public.purchase_vendors
  FOR EACH ROW EXECUTE FUNCTION public.jbc_set_updated_at();

-- ── 2. CONFIGURABLE CATEGORY APPROVAL POLICY RULES ────────────────────────────
CREATE TABLE IF NOT EXISTS public.purchase_approval_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category VARCHAR(40) NOT NULL UNIQUE
    CHECK (category IN ('STATIONERY', 'FUEL_CARD', 'REPAIR', 'EQUIPMENT', 'OTHER')),
  display_name VARCHAR(120) NOT NULL,
  manager_required BOOLEAN NOT NULL DEFAULT TRUE,
  director_threshold_inr NUMERIC(12, 2) NOT NULL DEFAULT 2500.00 CHECK (director_threshold_inr >= 0),
  always_require_director BOOLEAN NOT NULL DEFAULT FALSE,
  finance_review_required BOOLEAN NOT NULL DEFAULT TRUE,
  auto_create_expense_on_settle BOOLEAN NOT NULL DEFAULT TRUE,
  description TEXT DEFAULT '',
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.purchase_approval_rules (
  category, display_name, manager_required, director_threshold_inr, always_require_director, finance_review_required, auto_create_expense_on_settle, description
)
VALUES
  ('STATIONERY', 'Stationery & Office Supplies', TRUE, 2500.00, FALSE, TRUE, TRUE, 'Manager approves up to ₹2,500; Director/Owner approval required above ₹2,500.'),
  ('FUEL_CARD', 'Fuel Cards & Fleet Top-Ups', TRUE, 0.00, TRUE, TRUE, TRUE, 'Manager + Director/Owner approval always required for fuel card issuance or top-up.'),
  ('REPAIR', 'Vehicle Repairs & Spare Parts', TRUE, 5000.00, FALSE, TRUE, TRUE, 'Fleet Manager approves up to ₹5,000; Director/Owner approval required above ₹5,000 or on Emergency breakdown.'),
  ('EQUIPMENT', 'IT & Operational Equipment', TRUE, 0.00, TRUE, TRUE, TRUE, 'Capital equipment requests require both Manager and Director/Owner approval.'),
  ('OTHER', 'Miscellaneous Branch Purchases', TRUE, 2500.00, FALSE, TRUE, TRUE, 'General branch requisitions above ₹2,500 require Director/Owner sign-off.')
ON CONFLICT (category) DO NOTHING;

-- ── 3. PURCHASE REQUISITIONS ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.purchase_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_number VARCHAR(40) NOT NULL UNIQUE,
  requester_employee_id UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  requester_user_id TEXT NOT NULL,
  requester_email TEXT DEFAULT '',
  requester_name VARCHAR(150) NOT NULL,
  requester_role VARCHAR(60) DEFAULT 'user',
  department VARCHAR(120) DEFAULT 'Operations',
  branch_location VARCHAR(120) DEFAULT 'Hyderabad HQ',
  category VARCHAR(40) NOT NULL
    CHECK (category IN ('STATIONERY', 'FUEL_CARD', 'REPAIR', 'EQUIPMENT', 'OTHER')),
  urgency VARCHAR(20) NOT NULL DEFAULT 'NORMAL'
    CHECK (urgency IN ('LOW', 'NORMAL', 'HIGH', 'EMERGENCY')),
  title VARCHAR(200) NOT NULL,
  justification TEXT NOT NULL,
  truck_number VARCHAR(40) DEFAULT '',
  preferred_vendor_id UUID REFERENCES public.purchase_vendors(id) ON DELETE SET NULL,
  preferred_vendor_name VARCHAR(150) DEFAULT '',
  needed_by_date DATE,
  estimated_total_inr NUMERIC(12, 2) NOT NULL CHECK (estimated_total_inr > 0),
  approved_amount_inr NUMERIC(12, 2),
  quote_attachment_url TEXT DEFAULT '',
  current_stage VARCHAR(30) NOT NULL DEFAULT 'MANAGER'
    CHECK (current_stage IN ('MANAGER', 'DIRECTOR', 'FINANCE', 'COMPLETED', 'REJECTED', 'CANCELLED')),
  status VARCHAR(30) NOT NULL DEFAULT 'PENDING_MANAGER'
    CHECK (status IN ('PENDING_MANAGER', 'PENDING_DIRECTOR', 'PENDING_FINANCE', 'APPROVED', 'PO_ISSUED', 'PAID', 'REJECTED', 'CANCELLED')),
  rejection_reason TEXT DEFAULT '',
  pb_workflow_id TEXT DEFAULT '',
  pb_task_id TEXT DEFAULT '',
  decided_by_director_name VARCHAR(150) DEFAULT '',
  decided_by_director_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_purchase_requests_requester ON public.purchase_requests (requester_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_purchase_requests_emp ON public.purchase_requests (requester_employee_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_purchase_requests_status ON public.purchase_requests (status, current_stage, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_purchase_requests_cat ON public.purchase_requests (category, urgency);

DROP TRIGGER IF EXISTS trg_purchase_requests_updated_at ON public.purchase_requests;
CREATE TRIGGER trg_purchase_requests_updated_at
  BEFORE UPDATE ON public.purchase_requests
  FOR EACH ROW EXECUTE FUNCTION public.jbc_set_updated_at();

-- ── 4. PURCHASE REQUEST LINE ITEMS ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.purchase_request_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_request_id UUID NOT NULL REFERENCES public.purchase_requests(id) ON DELETE CASCADE,
  item_name VARCHAR(200) NOT NULL,
  specification TEXT DEFAULT '',
  quantity NUMERIC(10, 2) NOT NULL CHECK (quantity > 0),
  unit VARCHAR(40) NOT NULL DEFAULT 'pcs',
  estimated_unit_price NUMERIC(12, 2) NOT NULL CHECK (estimated_unit_price >= 0),
  estimated_line_total NUMERIC(12, 2) NOT NULL CHECK (estimated_line_total >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_purchase_req_items_pr ON public.purchase_request_items (purchase_request_id);

-- ── 5. MULTI-STAGE APPROVAL WORKFLOW STEPS ────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.purchase_approval_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_request_id UUID NOT NULL REFERENCES public.purchase_requests(id) ON DELETE CASCADE,
  step_order INTEGER NOT NULL CHECK (step_order BETWEEN 1 AND 5),
  stage VARCHAR(30) NOT NULL CHECK (stage IN ('MANAGER', 'DIRECTOR', 'FINANCE')),
  decision VARCHAR(20) NOT NULL DEFAULT 'PENDING'
    CHECK (decision IN ('PENDING', 'APPROVED', 'REJECTED', 'SKIPPED')),
  actor_user_id TEXT DEFAULT '',
  actor_name VARCHAR(150) DEFAULT '',
  actor_role VARCHAR(60) DEFAULT '',
  remarks TEXT DEFAULT '',
  channel VARCHAR(30) DEFAULT 'WEB'
    CHECK (channel IN ('WEB', 'MOBILE_INBOX', 'API', 'SYSTEM')),
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_pr_step UNIQUE (purchase_request_id, step_order)
);

CREATE INDEX IF NOT EXISTS idx_purchase_steps_pr ON public.purchase_approval_steps (purchase_request_id, step_order);
CREATE INDEX IF NOT EXISTS idx_purchase_steps_pending ON public.purchase_approval_steps (stage, decision);

-- ── 6. PURCHASE ORDERS & FINANCE SETTLEMENT ───────────────────────────────────
CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_number VARCHAR(40) NOT NULL UNIQUE,
  purchase_request_id UUID NOT NULL REFERENCES public.purchase_requests(id) ON DELETE RESTRICT,
  vendor_name VARCHAR(150) NOT NULL,
  vendor_gstin VARCHAR(30) DEFAULT '',
  po_amount_inr NUMERIC(12, 2) NOT NULL CHECK (po_amount_inr > 0),
  invoice_number VARCHAR(80) DEFAULT '',
  paid_amount_inr NUMERIC(12, 2) DEFAULT 0.00 CHECK (paid_amount_inr >= 0),
  payment_mode VARCHAR(40) DEFAULT 'NEFT',
  payment_reference VARCHAR(120) DEFAULT '',
  status VARCHAR(30) NOT NULL DEFAULT 'ISSUED'
    CHECK (status IN ('ISSUED', 'PAID', 'CANCELLED')),
  pb_expense_id TEXT DEFAULT '',
  pb_cashbook_id TEXT DEFAULT '',
  issued_by TEXT NOT NULL,
  issued_by_name VARCHAR(150) NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  settled_by TEXT DEFAULT '',
  settled_by_name VARCHAR(150) DEFAULT '',
  settled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_purchase_order_per_pr
  ON public.purchase_orders (purchase_request_id)
  WHERE status <> 'CANCELLED';

DROP TRIGGER IF EXISTS trg_purchase_orders_updated_at ON public.purchase_orders;
CREATE TRIGGER trg_purchase_orders_updated_at
  BEFORE UPDATE ON public.purchase_orders
  FOR EACH ROW EXECUTE FUNCTION public.jbc_set_updated_at();

-- ── 7. IMMUTABLE PURCHASE AUDIT LOGS ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.purchase_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_request_id UUID REFERENCES public.purchase_requests(id) ON DELETE SET NULL,
  action VARCHAR(60) NOT NULL,
  actor_user_id TEXT NOT NULL,
  actor_name VARCHAR(150) NOT NULL,
  actor_role VARCHAR(60) NOT NULL,
  before_state JSONB,
  after_state JSONB,
  reason TEXT DEFAULT '',
  ip_address TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_purchase_audit_pr ON public.purchase_audit_logs (purchase_request_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_purchase_audit_immutable ON public.purchase_audit_logs;
CREATE TRIGGER trg_purchase_audit_immutable
  BEFORE UPDATE OR DELETE ON public.purchase_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.jbc_prevent_mutation();

-- ── 8. ROW LEVEL SECURITY ─────────────────────────────────────────────────────
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'purchase_vendors',
    'purchase_approval_rules',
    'purchase_requests',
    'purchase_request_items',
    'purchase_approval_steps',
    'purchase_orders',
    'purchase_audit_logs'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon;', tbl);
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.jbc_jwt_user_id()
RETURNS TEXT
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(auth.jwt() ->> 'sub', auth.jwt() ->> 'user_id', '');
$$;

CREATE OR REPLACE FUNCTION public.jbc_jwt_is_purchase_reviewer()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(auth.jwt() ->> 'role', '') IN (
    'superuser', 'super_admin', 'owner', 'admin', 'manager', 'fleet_manager', 'supervisor', 'accounts', 'accountant'
  );
$$;

DROP POLICY IF EXISTS p_purchase_vendors_select ON public.purchase_vendors;
CREATE POLICY p_purchase_vendors_select ON public.purchase_vendors FOR SELECT
  TO authenticated USING (TRUE);

DROP POLICY IF EXISTS p_purchase_rules_select ON public.purchase_approval_rules;
CREATE POLICY p_purchase_rules_select ON public.purchase_approval_rules FOR SELECT
  TO authenticated USING (TRUE);

DROP POLICY IF EXISTS p_purchase_requests_select ON public.purchase_requests;
CREATE POLICY p_purchase_requests_select ON public.purchase_requests FOR SELECT
  TO authenticated USING (
    requester_user_id = public.jbc_jwt_user_id()
    OR requester_employee_id = NULLIF(COALESCE(auth.jwt() ->> 'employee_id', ''), '')::uuid
    OR public.jbc_jwt_is_purchase_reviewer()
  );

DROP POLICY IF EXISTS p_purchase_items_select ON public.purchase_request_items;
CREATE POLICY p_purchase_items_select ON public.purchase_request_items FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.purchase_requests pr
      WHERE pr.id = purchase_request_id
        AND (pr.requester_user_id = public.jbc_jwt_user_id() OR public.jbc_jwt_is_purchase_reviewer())
    )
  );

DROP POLICY IF EXISTS p_purchase_steps_select ON public.purchase_approval_steps;
CREATE POLICY p_purchase_steps_select ON public.purchase_approval_steps FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.purchase_requests pr
      WHERE pr.id = purchase_request_id
        AND (pr.requester_user_id = public.jbc_jwt_user_id() OR public.jbc_jwt_is_purchase_reviewer())
    )
  );

DROP POLICY IF EXISTS p_purchase_orders_select ON public.purchase_orders;
CREATE POLICY p_purchase_orders_select ON public.purchase_orders FOR SELECT
  TO authenticated USING (public.jbc_jwt_is_purchase_reviewer());

DROP POLICY IF EXISTS p_purchase_audit_select ON public.purchase_audit_logs;
CREATE POLICY p_purchase_audit_select ON public.purchase_audit_logs FOR SELECT
  TO authenticated USING (public.jbc_jwt_is_purchase_reviewer());
