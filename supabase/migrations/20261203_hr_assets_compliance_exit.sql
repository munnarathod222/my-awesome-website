-- ============================================================================
-- Jai Bhavani Cargo — HR Asset Register, Doc Expiry Alerts & Exit Checklists
-- Migration: 20261203_hr_assets_compliance_exit.sql
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── 6. Company Asset Register ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.company_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_code text NOT NULL UNIQUE,
  category text NOT NULL CHECK (category IN (
    'laptop', 'phone', 'sim_card', 'uniform', 'keys', 'fastag_device', 'equipment', 'id_card', 'other'
  )),
  name text NOT NULL,
  brand_model text DEFAULT '',
  serial_or_imei text DEFAULT '',
  sim_number text DEFAULT '',
  tag_or_key_ref text DEFAULT '',
  purchase_date date NULL,
  purchase_cost numeric(12,2) NOT NULL DEFAULT 0,
  replacement_value numeric(12,2) NOT NULL DEFAULT 0,
  condition text NOT NULL DEFAULT 'good' CHECK (condition IN ('new', 'good', 'fair', 'damaged', 'lost')),
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'assigned', 'under_repair', 'retired', 'lost')),
  assigned_pb_employee_id text DEFAULT '',
  assigned_supabase_employee_id uuid NULL,
  assigned_employee_name text DEFAULT '',
  assigned_department text DEFAULT '',
  assigned_truck_id text DEFAULT '',
  assigned_at timestamptz NULL,
  expected_return_date date NULL,
  acknowledgment_ref text DEFAULT '',
  notes text DEFAULT '',
  created_by text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_company_assets_status ON public.company_assets(status);
CREATE INDEX IF NOT EXISTS idx_company_assets_category ON public.company_assets(category);
CREATE INDEX IF NOT EXISTS idx_company_assets_pb_emp ON public.company_assets(assigned_pb_employee_id);

CREATE TABLE IF NOT EXISTS public.asset_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id uuid NOT NULL REFERENCES public.company_assets(id) ON DELETE CASCADE,
  asset_code text NOT NULL DEFAULT '',
  asset_name text NOT NULL DEFAULT '',
  action text NOT NULL CHECK (action IN (
    'created', 'issued', 'transferred', 'returned', 'marked_damaged', 'marked_lost', 'unreturned_deducted', 'retired'
  )),
  pb_employee_id text DEFAULT '',
  employee_name text DEFAULT '',
  asset_value_at_action numeric(12,2) NOT NULL DEFAULT 0,
  recovery_deducted numeric(12,2) NOT NULL DEFAULT 0,
  condition_at_action text NOT NULL DEFAULT 'good',
  remarks text DEFAULT '',
  actor_id text DEFAULT '',
  actor_name text DEFAULT '',
  action_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_asset_assignments_asset ON public.asset_assignments(asset_id, action_at DESC);
CREATE INDEX IF NOT EXISTS idx_asset_assignments_emp ON public.asset_assignments(pb_employee_id);

-- ── 7. Employee Document Expiry Alerts ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.hr_document_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_key text NOT NULL UNIQUE,
  pb_employee_id text NOT NULL,
  employee_name text NOT NULL DEFAULT '',
  employee_type text NOT NULL DEFAULT 'staff',
  pb_doc_id text DEFAULT '',
  doc_type text NOT NULL,
  doc_number text DEFAULT '',
  expiry_date date NULL,
  days_remaining integer NULL,
  severity text NOT NULL CHECK (severity IN ('expired', 'critical_7d', 'warning_15d', 'upcoming_30d', 'upcoming_60d', 'missing_doc')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'snoozed', 'renewed', 'dismissed')),
  snooze_until date NULL,
  last_notified_severity text DEFAULT '',
  last_notified_at timestamptz NULL,
  resolved_by text DEFAULT '',
  resolved_at timestamptz NULL,
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hr_doc_alerts_status_sev ON public.hr_document_alerts(status, severity);
CREATE INDEX IF NOT EXISTS idx_hr_doc_alerts_emp ON public.hr_document_alerts(pb_employee_id);

-- ── 8. Employee Exit Checklists ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.employee_exit_checklists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  checklist_code text NOT NULL UNIQUE,
  pb_employee_id text NOT NULL,
  supabase_employee_id uuid NULL,
  employee_name text NOT NULL,
  employee_type text NOT NULL DEFAULT 'driver',
  exit_type text NOT NULL DEFAULT 'Relieved',
  separation_reason text DEFAULT 'Resignation',
  exit_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'cleared', 'cancelled')),
  asset_recovery_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  access_revocation_state jsonb NOT NULL DEFAULT '{}'::jsonb,
  advance_settlement_state jsonb NOT NULL DEFAULT '{}'::jsonb,
  final_payroll_state jsonb NOT NULL DEFAULT '{}'::jsonb,
  unreturned_assets_count integer NOT NULL DEFAULT 0,
  unreturned_asset_deduction numeric(12,2) NOT NULL DEFAULT 0,
  pending_advances_total numeric(12,2) NOT NULL DEFAULT 0,
  gross_final_pay numeric(12,2) NOT NULL DEFAULT 0,
  net_settlement_amount numeric(12,2) NOT NULL DEFAULT 0,
  pb_exit_audit_id text DEFAULT '',
  remarks text DEFAULT '',
  cleared_by_id text DEFAULT '',
  cleared_by_name text DEFAULT '',
  cleared_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_exit_checklists_emp ON public.employee_exit_checklists(pb_employee_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_exit_checklists_status ON public.employee_exit_checklists(status);

-- ── Row Level Security (Backend Service Role Only) ───────────────────────────
ALTER TABLE public.company_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hr_document_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_exit_checklists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service_role_all_company_assets" ON public.company_assets;
CREATE POLICY "service_role_all_company_assets" ON public.company_assets FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "service_role_all_asset_assignments" ON public.asset_assignments;
CREATE POLICY "service_role_all_asset_assignments" ON public.asset_assignments FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "service_role_all_hr_document_alerts" ON public.hr_document_alerts;
CREATE POLICY "service_role_all_hr_document_alerts" ON public.hr_document_alerts FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "service_role_all_employee_exit_checklists" ON public.employee_exit_checklists;
CREATE POLICY "service_role_all_employee_exit_checklists" ON public.employee_exit_checklists FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ── 9. Persistent Organization Users, Roles & Teams (Zero Data Loss) ─────────
CREATE TABLE IF NOT EXISTS public.org_users (
  id text PRIMARY KEY,
  pb_user_id text DEFAULT '',
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  phone text DEFAULT '',
  designation text DEFAULT '',
  role_id text DEFAULT '',
  role_name text DEFAULT '',
  role_slug text NOT NULL DEFAULT 'operations_lead',
  team_id text DEFAULT '',
  team_name text DEFAULT '',
  manager_id text NULL,
  manager_name text DEFAULT '',
  hierarchy_level integer NOT NULL DEFAULT 3,
  status text NOT NULL DEFAULT 'ACTIVE',
  password_hash text NULL,
  revocation_reason text DEFAULT '',
  revoked_at timestamptz NULL,
  revoked_by text DEFAULT '',
  is_deleted boolean NOT NULL DEFAULT false,
  custom_permissions jsonb NULL,
  avatar_color text DEFAULT 'blue',
  last_login timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_org_users_email ON public.org_users(email);
CREATE INDEX IF NOT EXISTS idx_org_users_deleted ON public.org_users(is_deleted);

CREATE TABLE IF NOT EXISTS public.org_roles (
  id text PRIMARY KEY,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  tier integer NOT NULL DEFAULT 3,
  tier_name text DEFAULT '',
  badge_color text DEFAULT '',
  description text DEFAULT '',
  is_system boolean NOT NULL DEFAULT false,
  permissions jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.org_teams (
  id text PRIMARY KEY,
  name text NOT NULL,
  code text NOT NULL,
  icon text DEFAULT 'Users',
  color text DEFAULT 'blue',
  lead_id text NULL,
  lead_name text DEFAULT '',
  description text DEFAULT '',
  cost_center text DEFAULT '',
  is_system boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.org_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.org_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.org_teams ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service_role_all_org_users" ON public.org_users;
CREATE POLICY "service_role_all_org_users" ON public.org_users FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "service_role_all_org_roles" ON public.org_roles;
CREATE POLICY "service_role_all_org_roles" ON public.org_roles FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "service_role_all_org_teams" ON public.org_teams;
CREATE POLICY "service_role_all_org_teams" ON public.org_teams FOR ALL TO service_role USING (true) WITH CHECK (true);

