-- =============================================================================
-- JAI BHAVANI CARGO - BIOMETRIC ATTENDANCE & WORKFORCE MANAGEMENT SCHEMA
-- Target: Supabase PostgreSQL 15+ (Idempotent, Timezone-Aware: Asia/Kolkata)
-- Non-destructive: Does NOT modify or drop existing PocketBase/Supabase tables.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ── Common updated_at trigger function ────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.jbc_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ── Strict append-only immutability trigger function ──────────────────────────
CREATE OR REPLACE FUNCTION public.jbc_prevent_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Table % is immutable (% operations are prohibited for audit integrity)', TG_TABLE_NAME, TG_OP;
END;
$$;

-- ── 1. EMPLOYEE SHIFTS ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.employee_shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_code VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  description TEXT DEFAULT '',
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_overnight BOOLEAN NOT NULL DEFAULT FALSE,
  timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
  grace_late_minutes INTEGER NOT NULL DEFAULT 15 CHECK (grace_late_minutes >= 0 AND grace_late_minutes <= 180),
  grace_early_minutes INTEGER NOT NULL DEFAULT 10 CHECK (grace_early_minutes >= 0 AND grace_early_minutes <= 180),
  half_day_threshold_minutes INTEGER NOT NULL DEFAULT 240 CHECK (half_day_threshold_minutes > 0),
  full_day_threshold_minutes INTEGER NOT NULL DEFAULT 480 CHECK (full_day_threshold_minutes > 0),
  overtime_threshold_minutes INTEGER NOT NULL DEFAULT 540 CHECK (overtime_threshold_minutes > 0),
  break_minutes INTEGER NOT NULL DEFAULT 0 CHECK (break_minutes >= 0 AND break_minutes <= 180),
  punch_debounce_seconds INTEGER NOT NULL DEFAULT 120 CHECK (punch_debounce_seconds >= 0 AND punch_debounce_seconds <= 1800),
  weekly_off_days INTEGER[] NOT NULL DEFAULT ARRAY[0], -- 0=Sunday .. 6=Saturday
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_shift_thresholds CHECK (half_day_threshold_minutes <= full_day_threshold_minutes)
);

CREATE INDEX IF NOT EXISTS idx_employee_shifts_active ON public.employee_shifts (is_active);

DROP TRIGGER IF EXISTS trg_employee_shifts_updated_at ON public.employee_shifts;
CREATE TRIGGER trg_employee_shifts_updated_at
  BEFORE UPDATE ON public.employee_shifts
  FOR EACH ROW EXECUTE FUNCTION public.jbc_set_updated_at();

-- ── 2. ATTENDANCE DEVICES ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.attendance_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_code VARCHAR(50) NOT NULL UNIQUE,
  serial_number VARCHAR(100) NOT NULL UNIQUE,
  device_name VARCHAR(150) NOT NULL,
  location VARCHAR(180) DEFAULT '',
  vendor VARCHAR(80) NOT NULL DEFAULT 'ZKTeco',
  model VARCHAR(120) DEFAULT 'TBD',
  firmware_version VARCHAR(120) DEFAULT '',
  integration_mode VARCHAR(30) NOT NULL DEFAULT 'ADMS_PUSH'
    CHECK (integration_mode IN ('ADMS_PUSH', 'VENDOR_API', 'LAN_CONNECTOR')),
  ip_address TEXT DEFAULT '',
  port INTEGER DEFAULT 4370,
  -- Store only hashed secret / reference in DB; never expose raw credentials to frontend
  api_secret_hash TEXT,
  timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
  heartbeat_interval_sec INTEGER NOT NULL DEFAULT 60 CHECK (heartbeat_interval_sec >= 15),
  last_seen_at TIMESTAMPTZ,
  last_sync_at TIMESTAMPTZ,
  last_sync_status VARCHAR(40) DEFAULT 'never',
  last_error TEXT DEFAULT '',
  status VARCHAR(30) NOT NULL DEFAULT 'offline' CHECK (status IN ('online', 'offline', 'maintenance', 'decommissioned')),
  device_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_attendance_devices_sn ON public.attendance_devices (serial_number);
CREATE INDEX IF NOT EXISTS idx_attendance_devices_status ON public.attendance_devices (status, is_active);

DROP TRIGGER IF EXISTS trg_attendance_devices_updated_at ON public.attendance_devices;
CREATE TRIGGER trg_attendance_devices_updated_at
  BEFORE UPDATE ON public.attendance_devices
  FOR EACH ROW EXECUTE FUNCTION public.jbc_set_updated_at();

-- ── 3. EMPLOYEES ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pb_employee_id VARCHAR(64) UNIQUE,
  pb_user_id VARCHAR(64) UNIQUE,
  employee_code VARCHAR(40) NOT NULL UNIQUE,
  biometric_pin VARCHAR(64),
  full_name VARCHAR(180) NOT NULL,
  department VARCHAR(120) NOT NULL DEFAULT 'Operations',
  designation VARCHAR(120) NOT NULL DEFAULT 'Staff',
  employee_type VARCHAR(60) NOT NULL DEFAULT 'staff',
  phone VARCHAR(40) DEFAULT '',
  email VARCHAR(200) DEFAULT '',
  joining_date DATE,
  employment_status VARCHAR(30) NOT NULL DEFAULT 'active'
    CHECK (employment_status IN ('active', 'inactive', 'on_leave', 'terminated')),
  default_shift_id UUID REFERENCES public.employee_shifts(id) ON DELETE SET NULL,
  primary_device_id UUID REFERENCES public.attendance_devices(id) ON DELETE SET NULL,
  reporting_manager_id UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  is_biometric_enrolled BOOLEAN NOT NULL DEFAULT FALSE,
  base_monthly_salary NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_employees_biometric_pin_unique
  ON public.employees (biometric_pin) WHERE biometric_pin IS NOT NULL AND biometric_pin <> '';
CREATE INDEX IF NOT EXISTS idx_employees_department_status ON public.employees (department, employment_status);
CREATE INDEX IF NOT EXISTS idx_employees_email ON public.employees (LOWER(email)) WHERE email <> '';

DROP TRIGGER IF EXISTS trg_employees_updated_at ON public.employees;
CREATE TRIGGER trg_employees_updated_at
  BEFORE UPDATE ON public.employees
  FOR EACH ROW EXECUTE FUNCTION public.jbc_set_updated_at();

-- ── 4. ATTENDANCE EVENTS (Immutable Biometric Punch Ledger) ───────────────────
CREATE TABLE IF NOT EXISTS public.attendance_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id UUID REFERENCES public.attendance_devices(id) ON DELETE RESTRICT,
  device_serial VARCHAR(100) NOT NULL,
  employee_id UUID REFERENCES public.employees(id) ON DELETE RESTRICT,
  biometric_pin VARCHAR(64) NOT NULL,
  punch_time TIMESTAMPTZ NOT NULL,
  punch_date_ist DATE NOT NULL,
  punch_type VARCHAR(20) NOT NULL DEFAULT 'UNKNOWN'
    CHECK (punch_type IN ('IN', 'OUT', 'BREAK_OUT', 'BREAK_IN', 'OT_IN', 'OT_OUT', 'UNKNOWN')),
  verify_mode VARCHAR(20) NOT NULL DEFAULT 'UNKNOWN'
    CHECK (verify_mode IN ('FACE', 'FINGERPRINT', 'CARD', 'PIN', 'PALM', 'UNKNOWN')),
  work_code VARCHAR(40) DEFAULT '',
  external_event_id VARCHAR(150),
  dedup_hash VARCHAR(128) NOT NULL UNIQUE,
  sync_source VARCHAR(30) NOT NULL DEFAULT 'ADMS'
    CHECK (sync_source IN ('ADMS', 'VENDOR_API', 'LAN_CONNECTOR', 'MANUAL_IMPORT')),
  mapping_status VARCHAR(30) NOT NULL DEFAULT 'mapped'
    CHECK (mapping_status IN ('mapped', 'unmapped_pin', 'ignored')),
  raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_attendance_events_emp_date ON public.attendance_events (employee_id, punch_date_ist, punch_time);
CREATE INDEX IF NOT EXISTS idx_attendance_events_device_time ON public.attendance_events (device_serial, punch_time DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_events_unmapped ON public.attendance_events (mapping_status) WHERE mapping_status = 'unmapped_pin';

-- Keep raw punch payloads immutable; allow ONLY backend service to bind unmapped_pin -> employee_id later via controlled check
CREATE OR REPLACE FUNCTION public.jbc_guard_attendance_events_immutable()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Deleting raw attendance_events is prohibited';
  END IF;
  IF OLD.punch_time IS DISTINCT FROM NEW.punch_time
     OR OLD.device_serial IS DISTINCT FROM NEW.device_serial
     OR OLD.biometric_pin IS DISTINCT FROM NEW.biometric_pin
     OR OLD.dedup_hash IS DISTINCT FROM NEW.dedup_hash
     OR OLD.raw_payload IS DISTINCT FROM NEW.raw_payload
     OR OLD.verify_mode IS DISTINCT FROM NEW.verify_mode THEN
    RAISE EXCEPTION 'Original biometric punch fields in attendance_events are immutable';
  END IF;
  -- Only allow binding an unmapped PIN to an employee_id
  IF OLD.mapping_status <> 'unmapped_pin' AND NEW.employee_id IS DISTINCT FROM OLD.employee_id THEN
    RAISE EXCEPTION 'Cannot reassign already-mapped attendance_events row';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_attendance_events_immutable ON public.attendance_events;
CREATE TRIGGER trg_attendance_events_immutable
  BEFORE UPDATE OR DELETE ON public.attendance_events
  FOR EACH ROW EXECUTE FUNCTION public.jbc_guard_attendance_events_immutable();

-- ── 4B. ISOLATED TEST SANDBOX EVENTS (Never mixes into real attendance/payroll) ──
CREATE TABLE IF NOT EXISTS public.sandbox_attendance_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_serial VARCHAR(100) NOT NULL DEFAULT 'SIM-ZK-001',
  biometric_pin VARCHAR(64) NOT NULL,
  employee_id UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  punch_time TIMESTAMPTZ NOT NULL,
  punch_date_ist DATE NOT NULL,
  punch_type VARCHAR(20) NOT NULL DEFAULT 'IN',
  verify_mode VARCHAR(20) NOT NULL DEFAULT 'FACE',
  is_simulated BOOLEAN NOT NULL DEFAULT TRUE CHECK (is_simulated = TRUE),
  simulated_by TEXT NOT NULL,
  raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sandbox_events_created ON public.sandbox_attendance_events (created_at DESC);

-- ── 5. COMPANY HOLIDAYS ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.company_holidays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  holiday_date DATE NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  holiday_type VARCHAR(30) NOT NULL DEFAULT 'PUBLIC'
    CHECK (holiday_type IN ('PUBLIC', 'RESTRICTED', 'COMPANY')),
  applicable_departments TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  is_paid BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT DEFAULT '',
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_company_holidays_date ON public.company_holidays (holiday_date);

-- ── 6. DAILY ATTENDANCE ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.daily_attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE RESTRICT,
  attendance_date DATE NOT NULL,
  shift_id UUID REFERENCES public.employee_shifts(id) ON DELETE SET NULL,
  first_in_at TIMESTAMPTZ,
  last_out_at TIMESTAMPTZ,
  total_work_minutes INTEGER NOT NULL DEFAULT 0 CHECK (total_work_minutes >= 0),
  overtime_minutes INTEGER NOT NULL DEFAULT 0 CHECK (overtime_minutes >= 0),
  late_minutes INTEGER NOT NULL DEFAULT 0 CHECK (late_minutes >= 0),
  early_exit_minutes INTEGER NOT NULL DEFAULT 0 CHECK (early_exit_minutes >= 0),
  status VARCHAR(30) NOT NULL DEFAULT 'ABSENT'
    CHECK (status IN ('PRESENT', 'ABSENT', 'HALF_DAY', 'LEAVE', 'WEEKLY_OFF', 'HOLIDAY', 'MISSING_PUNCH', 'ON_TRIP')),
  is_late BOOLEAN NOT NULL DEFAULT FALSE,
  is_early_departure BOOLEAN NOT NULL DEFAULT FALSE,
  has_missing_punch BOOLEAN NOT NULL DEFAULT FALSE,
  punch_count INTEGER NOT NULL DEFAULT 0,
  source_event_ids UUID[] NOT NULL DEFAULT ARRAY[]::UUID[],
  source_mode VARCHAR(30) NOT NULL DEFAULT 'BIOMETRIC'
    CHECK (source_mode IN ('BIOMETRIC', 'MANUAL_CORRECTION', 'LEAVE', 'HOLIDAY', 'WEEKLY_OFF', 'SYSTEM')),
  remarks TEXT DEFAULT '',
  locked_for_payroll BOOLEAN NOT NULL DEFAULT FALSE,
  computed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_daily_attendance_emp_date UNIQUE (employee_id, attendance_date)
);

CREATE INDEX IF NOT EXISTS idx_daily_attendance_date_status ON public.daily_attendance (attendance_date DESC, status);
CREATE INDEX IF NOT EXISTS idx_daily_attendance_emp_month ON public.daily_attendance (employee_id, attendance_date DESC);
CREATE INDEX IF NOT EXISTS idx_daily_attendance_missing ON public.daily_attendance (has_missing_punch, attendance_date DESC) WHERE has_missing_punch = TRUE;

DROP TRIGGER IF EXISTS trg_daily_attendance_updated_at ON public.daily_attendance;
CREATE TRIGGER trg_daily_attendance_updated_at
  BEFORE UPDATE ON public.daily_attendance
  FOR EACH ROW EXECUTE FUNCTION public.jbc_set_updated_at();

-- ── 7. LEAVE POLICIES, BALANCES & EMPLOYEE LEAVES ─────────────────────────────
CREATE TABLE IF NOT EXISTS public.leave_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  leave_code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  annual_quota NUMERIC(5, 1) NOT NULL DEFAULT 12.0 CHECK (annual_quota >= 0),
  is_paid BOOLEAN NOT NULL DEFAULT TRUE,
  allow_half_day BOOLEAN NOT NULL DEFAULT TRUE,
  requires_manager_approval BOOLEAN NOT NULL DEFAULT TRUE,
  requires_admin_approval BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.leave_policies (leave_code, name, annual_quota, is_paid, allow_half_day)
VALUES
  ('CL', 'Casual Leave', 12.0, TRUE, TRUE),
  ('SL', 'Sick Leave', 10.0, TRUE, TRUE),
  ('EL', 'Earned / Privilege Leave', 15.0, TRUE, FALSE),
  ('LOP', 'Loss of Pay (Unpaid)', 365.0, FALSE, TRUE)
ON CONFLICT (leave_code) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.employee_leave_balances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  leave_code VARCHAR(30) NOT NULL REFERENCES public.leave_policies(leave_code) ON DELETE RESTRICT,
  leave_year INTEGER NOT NULL CHECK (leave_year BETWEEN 2020 AND 2100),
  allocated_days NUMERIC(5, 1) NOT NULL DEFAULT 0.0,
  used_days NUMERIC(5, 1) NOT NULL DEFAULT 0.0,
  pending_days NUMERIC(5, 1) NOT NULL DEFAULT 0.0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_leave_balance UNIQUE (employee_id, leave_code, leave_year)
);

CREATE TABLE IF NOT EXISTS public.employee_leaves (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE RESTRICT,
  leave_code VARCHAR(30) NOT NULL REFERENCES public.leave_policies(leave_code) ON DELETE RESTRICT,
  leave_type_name VARCHAR(100) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  total_days NUMERIC(5, 1) NOT NULL CHECK (total_days > 0),
  is_half_day BOOLEAN NOT NULL DEFAULT FALSE,
  is_paid BOOLEAN NOT NULL DEFAULT TRUE,
  reason TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'PENDING_MANAGER'
    CHECK (status IN ('PENDING_MANAGER', 'PENDING_ADMIN', 'APPROVED', 'REJECTED', 'CANCELLED')),
  manager_reviewed_by TEXT,
  manager_reviewed_name TEXT,
  manager_reviewed_at TIMESTAMPTZ,
  manager_remarks TEXT DEFAULT '',
  admin_reviewed_by TEXT,
  admin_reviewed_name TEXT,
  admin_reviewed_at TIMESTAMPTZ,
  admin_remarks TEXT DEFAULT '',
  applied_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_leave_dates CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_employee_leaves_emp_dates ON public.employee_leaves (employee_id, start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_employee_leaves_status ON public.employee_leaves (status, created_at DESC);

DROP TRIGGER IF EXISTS trg_employee_leaves_updated_at ON public.employee_leaves;
CREATE TRIGGER trg_employee_leaves_updated_at
  BEFORE UPDATE ON public.employee_leaves
  FOR EACH ROW EXECUTE FUNCTION public.jbc_set_updated_at();

-- ── 8. ATTENDANCE ADJUSTMENTS (Corrections & Missing Punch Resolution) ─────────
CREATE TABLE IF NOT EXISTS public.attendance_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  daily_attendance_id UUID REFERENCES public.daily_attendance(id) ON DELETE SET NULL,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE RESTRICT,
  attendance_date DATE NOT NULL,
  adjustment_type VARCHAR(40) NOT NULL
    CHECK (adjustment_type IN ('MISSING_IN', 'MISSING_OUT', 'TIME_CORRECTION', 'STATUS_OVERRIDE', 'ON_DUTY')),
  requested_in_at TIMESTAMPTZ,
  requested_out_at TIMESTAMPTZ,
  requested_status VARCHAR(30) CHECK (requested_status IN ('PRESENT', 'HALF_DAY', 'LEAVE', 'WEEKLY_OFF', 'HOLIDAY', 'ABSENT', 'ON_TRIP')),
  reason TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED')),
  requested_by TEXT NOT NULL,
  requested_by_name TEXT DEFAULT '',
  reviewed_by TEXT,
  reviewed_by_name TEXT DEFAULT '',
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_attendance_adjustments_emp_date ON public.attendance_adjustments (employee_id, attendance_date DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_adjustments_status ON public.attendance_adjustments (status, created_at DESC);

DROP TRIGGER IF EXISTS trg_attendance_adjustments_updated_at ON public.attendance_adjustments;
CREATE TRIGGER trg_attendance_adjustments_updated_at
  BEFORE UPDATE ON public.attendance_adjustments
  FOR EACH ROW EXECUTE FUNCTION public.jbc_set_updated_at();

-- ── 9. PAYROLL ATTENDANCE SUMMARY ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.payroll_attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE RESTRICT,
  payroll_month INTEGER NOT NULL CHECK (payroll_month BETWEEN 1 AND 12),
  payroll_year INTEGER NOT NULL CHECK (payroll_year BETWEEN 2020 AND 2100),
  cycle_start DATE NOT NULL,
  cycle_end DATE NOT NULL,
  total_calendar_days INTEGER NOT NULL,
  present_days NUMERIC(5, 2) NOT NULL DEFAULT 0,
  half_days NUMERIC(5, 2) NOT NULL DEFAULT 0,
  paid_leave_days NUMERIC(5, 2) NOT NULL DEFAULT 0,
  unpaid_leave_days NUMERIC(5, 2) NOT NULL DEFAULT 0,
  absent_days NUMERIC(5, 2) NOT NULL DEFAULT 0,
  weekly_off_days INTEGER NOT NULL DEFAULT 0,
  holiday_days INTEGER NOT NULL DEFAULT 0,
  missing_punch_days INTEGER NOT NULL DEFAULT 0,
  payable_days NUMERIC(5, 2) NOT NULL DEFAULT 0,
  total_work_hours NUMERIC(7, 2) NOT NULL DEFAULT 0,
  overtime_hours NUMERIC(7, 2) NOT NULL DEFAULT 0,
  late_count INTEGER NOT NULL DEFAULT 0,
  early_exit_count INTEGER NOT NULL DEFAULT 0,
  is_finalized BOOLEAN NOT NULL DEFAULT FALSE,
  synced_to_pb_payroll BOOLEAN NOT NULL DEFAULT FALSE,
  pb_payroll_id VARCHAR(64) DEFAULT '',
  generated_by TEXT,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_payroll_attendance_emp_period UNIQUE (employee_id, payroll_year, payroll_month)
);

CREATE INDEX IF NOT EXISTS idx_payroll_attendance_period ON public.payroll_attendance (payroll_year DESC, payroll_month DESC);

DROP TRIGGER IF EXISTS trg_payroll_attendance_updated_at ON public.payroll_attendance;
CREATE TRIGGER trg_payroll_attendance_updated_at
  BEFORE UPDATE ON public.payroll_attendance
  FOR EACH ROW EXECUTE FUNCTION public.jbc_set_updated_at();

-- ── 10. ATTENDANCE AUDIT LOGS (Strictly Append-Only) ──────────────────────────
CREATE TABLE IF NOT EXISTS public.attendance_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id TEXT NOT NULL,
  actor_name TEXT NOT NULL DEFAULT '',
  actor_role TEXT NOT NULL DEFAULT '',
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(60) NOT NULL,
  entity_id TEXT NOT NULL,
  employee_id UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  before_state JSONB,
  after_state JSONB,
  reason TEXT DEFAULT '',
  ip_address TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_attendance_audit_entity ON public.attendance_audit_logs (entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_audit_emp ON public.attendance_audit_logs (employee_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_attendance_audit_immutable ON public.attendance_audit_logs;
CREATE TRIGGER trg_attendance_audit_immutable
  BEFORE UPDATE OR DELETE ON public.attendance_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.jbc_prevent_mutation();

-- =============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Backend Express server authenticates requests and communicates using service_role.
-- Anonymous role has ZERO access. Optional JWT-scoped claims permit self-only reads.
-- =============================================================================
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'employee_shifts',
    'attendance_devices',
    'employees',
    'attendance_events',
    'sandbox_attendance_events',
    'company_holidays',
    'daily_attendance',
    'leave_policies',
    'employee_leave_balances',
    'employee_leaves',
    'attendance_adjustments',
    'payroll_attendance',
    'attendance_audit_logs'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon;', tbl);
  END LOOP;
END $$;

-- Helper expression for self-service employee scoping when using Supabase JWT claims
CREATE OR REPLACE FUNCTION public.jbc_jwt_employee_id()
RETURNS UUID
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(COALESCE(auth.jwt() ->> 'employee_id', ''), '')::uuid;
$$;

CREATE OR REPLACE FUNCTION public.jbc_jwt_is_hr_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(auth.jwt() ->> 'role', '') IN ('superuser', 'super_admin', 'owner', 'admin', 'manager', 'fleet_manager', 'supervisor');
$$;

-- Self-service & Admin RLS policies
DROP POLICY IF EXISTS p_employees_select ON public.employees;
CREATE POLICY p_employees_select ON public.employees FOR SELECT
  TO authenticated USING (id = public.jbc_jwt_employee_id() OR public.jbc_jwt_is_hr_admin());

DROP POLICY IF EXISTS p_shifts_select ON public.employee_shifts;
CREATE POLICY p_shifts_select ON public.employee_shifts FOR SELECT
  TO authenticated USING (TRUE);

DROP POLICY IF EXISTS p_holidays_select ON public.company_holidays;
CREATE POLICY p_holidays_select ON public.company_holidays FOR SELECT
  TO authenticated USING (TRUE);

DROP POLICY IF EXISTS p_leave_policies_select ON public.leave_policies;
CREATE POLICY p_leave_policies_select ON public.leave_policies FOR SELECT
  TO authenticated USING (TRUE);

DROP POLICY IF EXISTS p_daily_att_select ON public.daily_attendance;
CREATE POLICY p_daily_att_select ON public.daily_attendance FOR SELECT
  TO authenticated USING (employee_id = public.jbc_jwt_employee_id() OR public.jbc_jwt_is_hr_admin());

DROP POLICY IF EXISTS p_events_select ON public.attendance_events;
CREATE POLICY p_events_select ON public.attendance_events FOR SELECT
  TO authenticated USING (employee_id = public.jbc_jwt_employee_id() OR public.jbc_jwt_is_hr_admin());

DROP POLICY IF EXISTS p_leave_bal_select ON public.employee_leave_balances;
CREATE POLICY p_leave_bal_select ON public.employee_leave_balances FOR SELECT
  TO authenticated USING (employee_id = public.jbc_jwt_employee_id() OR public.jbc_jwt_is_hr_admin());

DROP POLICY IF EXISTS p_leaves_select ON public.employee_leaves;
CREATE POLICY p_leaves_select ON public.employee_leaves FOR SELECT
  TO authenticated USING (employee_id = public.jbc_jwt_employee_id() OR public.jbc_jwt_is_hr_admin());

DROP POLICY IF EXISTS p_leaves_insert ON public.employee_leaves;
CREATE POLICY p_leaves_insert ON public.employee_leaves FOR INSERT
  TO authenticated WITH CHECK (employee_id = public.jbc_jwt_employee_id() AND status = 'PENDING_MANAGER');

DROP POLICY IF EXISTS p_adj_select ON public.attendance_adjustments;
CREATE POLICY p_adj_select ON public.attendance_adjustments FOR SELECT
  TO authenticated USING (employee_id = public.jbc_jwt_employee_id() OR public.jbc_jwt_is_hr_admin());

DROP POLICY IF EXISTS p_adj_insert ON public.attendance_adjustments;
CREATE POLICY p_adj_insert ON public.attendance_adjustments FOR INSERT
  TO authenticated WITH CHECK (employee_id = public.jbc_jwt_employee_id() AND status = 'PENDING');

DROP POLICY IF EXISTS p_payroll_att_select ON public.payroll_attendance;
CREATE POLICY p_payroll_att_select ON public.payroll_attendance FOR SELECT
  TO authenticated USING (employee_id = public.jbc_jwt_employee_id() OR public.jbc_jwt_is_hr_admin());

DROP POLICY IF EXISTS p_devices_admin ON public.attendance_devices;
CREATE POLICY p_devices_admin ON public.attendance_devices FOR ALL
  TO authenticated USING (public.jbc_jwt_is_hr_admin()) WITH CHECK (public.jbc_jwt_is_hr_admin());

DROP POLICY IF EXISTS p_sandbox_admin ON public.sandbox_attendance_events;
CREATE POLICY p_sandbox_admin ON public.sandbox_attendance_events FOR ALL
  TO authenticated USING (public.jbc_jwt_is_hr_admin()) WITH CHECK (public.jbc_jwt_is_hr_admin());

DROP POLICY IF EXISTS p_audit_admin ON public.attendance_audit_logs;
CREATE POLICY p_audit_admin ON public.attendance_audit_logs FOR SELECT
  TO authenticated USING (public.jbc_jwt_is_hr_admin());
