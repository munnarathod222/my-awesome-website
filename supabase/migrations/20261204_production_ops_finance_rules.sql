-- ============================================================================
-- Jai Bhavani Cargo — Production Finance, Fleet Custody & Workflow Rules Suite
-- Migration: 20261204_production_ops_finance_rules.sql
-- Prerequisite: 20261203_hr_assets_compliance_exit.sql
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Shared updated_at trigger helper (idempotent)
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- PILLAR A: BANK ACCOUNTS & HDFC TRANSACTION RECONCILIATION (57)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.bank_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_name text NOT NULL,
  bank_name text NOT NULL DEFAULT 'HDFC Bank',
  account_number_masked text NOT NULL,
  account_last4 text NOT NULL,
  ifsc_code text DEFAULT '',
  branch_name text DEFAULT '',
  opening_balance numeric(14,2) NOT NULL DEFAULT 0,
  current_balance numeric(14,2) NOT NULL DEFAULT 0,
  is_primary boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_by text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bank_statement_imports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bank_account_id uuid NOT NULL REFERENCES public.bank_accounts(id) ON DELETE RESTRICT,
  file_name text NOT NULL,
  file_hash text NOT NULL,
  file_type text NOT NULL CHECK (file_type IN ('csv', 'xls', 'xlsx')),
  statement_from date NULL,
  statement_to date NULL,
  total_rows integer NOT NULL DEFAULT 0,
  imported_rows integer NOT NULL DEFAULT 0,
  duplicate_rows_skipped integer NOT NULL DEFAULT 0,
  exact_matched_rows integer NOT NULL DEFAULT 0,
  exception_rows integer NOT NULL DEFAULT 0,
  continuity_verified boolean NOT NULL DEFAULT true,
  continuity_warnings jsonb NOT NULL DEFAULT '[]'::jsonb,
  uploaded_by_id text DEFAULT '',
  uploaded_by_name text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bank_imports_account ON public.bank_statement_imports(bank_account_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.bank_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  import_id uuid NOT NULL REFERENCES public.bank_statement_imports(id) ON DELETE CASCADE,
  bank_account_id uuid NOT NULL REFERENCES public.bank_accounts(id) ON DELETE RESTRICT,
  row_fingerprint text NOT NULL UNIQUE,
  txn_date date NOT NULL,
  value_date date NULL,
  narration text NOT NULL DEFAULT '',
  chq_ref_no text NOT NULL DEFAULT '',
  extracted_utr text NOT NULL DEFAULT '',
  payment_mode text NOT NULL DEFAULT 'OTHER',
  direction text NOT NULL CHECK (direction IN ('credit', 'debit')),
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  amount_paise bigint NOT NULL CHECK (amount_paise > 0),
  closing_balance numeric(14,2) NULL,
  matched_amount numeric(14,2) NOT NULL DEFAULT 0,
  unmatched_amount numeric(14,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'unmatched' CHECK (
    status IN ('unmatched', 'exact_candidate', 'partially_matched', 'matched', 'exception', 'ignored_internal')
  ),
  match_confidence integer NOT NULL DEFAULT 0,
  candidate_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  exception_reason text DEFAULT '',
  escalated_at timestamptz NULL,
  reconciled_by text DEFAULT '',
  reconciled_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bank_txn_status ON public.bank_transactions(status, txn_date DESC);
CREATE INDEX IF NOT EXISTS idx_bank_txn_utr ON public.bank_transactions(extracted_utr) WHERE extracted_utr <> '';
CREATE INDEX IF NOT EXISTS idx_bank_txn_account_date ON public.bank_transactions(bank_account_id, txn_date DESC);

CREATE TABLE IF NOT EXISTS public.bank_reconciliation_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bank_transaction_id uuid NOT NULL REFERENCES public.bank_transactions(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (
    target_type IN (
      'payment_request', 'invoice', 'expense', 'driver_advance', 'driver_settlement',
      'fuel_card_transaction', 'cashbook', 'accident_claim', 'internal_transfer', 'bank_charge'
    )
  ),
  target_id text NOT NULL,
  target_label text NOT NULL DEFAULT '',
  matched_amount numeric(14,2) NOT NULL CHECK (matched_amount > 0),
  tds_amount numeric(14,2) NOT NULL DEFAULT 0 CHECK (tds_amount >= 0),
  match_method text NOT NULL CHECK (match_method IN ('exact_utr_amount', 'manual_exact', 'split_allocation', 'internal_tag')),
  notes text DEFAULT '',
  cashbook_pb_id text DEFAULT '',
  is_reversed boolean NOT NULL DEFAULT false,
  reversed_by text DEFAULT '',
  reversed_at timestamptz NULL,
  reversal_reason text DEFAULT '',
  created_by text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bank_matches_txn ON public.bank_reconciliation_matches(bank_transaction_id) WHERE is_reversed = false;
CREATE INDEX IF NOT EXISTS idx_bank_matches_target ON public.bank_reconciliation_matches(target_type, target_id) WHERE is_reversed = false;

-- Atomic Confirm Bank Match RPC (locks row & enforces exact sum parity)
CREATE OR REPLACE FUNCTION public.confirm_bank_reconciliation_match(
  p_txn_id uuid,
  p_allocations jsonb,
  p_match_method text,
  p_actor text,
  p_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  v_txn public.bank_transactions%ROWTYPE;
  v_alloc jsonb;
  v_total_new numeric(14,2) := 0;
  v_alloc_amt numeric(14,2);
  v_tds_amt numeric(14,2);
  v_new_matched numeric(14,2);
  v_new_unmatched numeric(14,2);
  v_new_status text;
  v_inserted_ids uuid[] := '{}';
  v_match_id uuid;
BEGIN
  SELECT * INTO v_txn
  FROM public.bank_transactions
  WHERE id = p_txn_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'BANK_TXN_NOT_FOUND';
  END IF;

  IF v_txn.status IN ('matched', 'ignored_internal') THEN
    RAISE EXCEPTION 'BANK_TXN_ALREADY_RECONCILED';
  END IF;

  IF p_allocations IS NULL OR jsonb_array_length(p_allocations) = 0 THEN
    RAISE EXCEPTION 'EMPTY_ALLOCATIONS';
  END IF;

  FOR v_alloc IN SELECT * FROM jsonb_array_elements(p_allocations)
  LOOP
    v_alloc_amt := COALESCE((v_alloc->>'matched_amount')::numeric(14,2), 0);
    v_tds_amt := COALESCE((v_alloc->>'tds_amount')::numeric(14,2), 0);
    IF v_alloc_amt <= 0 THEN
      RAISE EXCEPTION 'INVALID_MATCH_AMOUNT';
    END IF;
    v_total_new := v_total_new + v_alloc_amt;
  END LOOP;

  IF (v_txn.matched_amount + v_total_new) > (v_txn.amount + 0.01) THEN
    RAISE EXCEPTION 'MATCH_EXCEEDS_BANK_AMOUNT';
  END IF;

  FOR v_alloc IN SELECT * FROM jsonb_array_elements(p_allocations)
  LOOP
    v_alloc_amt := (v_alloc->>'matched_amount')::numeric(14,2);
    v_tds_amt := COALESCE((v_alloc->>'tds_amount')::numeric(14,2), 0);
    INSERT INTO public.bank_reconciliation_matches (
      bank_transaction_id, target_type, target_id, target_label,
      matched_amount, tds_amount, match_method, notes, cashbook_pb_id, created_by
    ) VALUES (
      p_txn_id,
      v_alloc->>'target_type',
      v_alloc->>'target_id',
      COALESCE(v_alloc->>'target_label', ''),
      v_alloc_amt,
      v_tds_amt,
      COALESCE(p_match_method, 'manual_exact'),
      COALESCE(p_notes, ''),
      COALESCE(v_alloc->>'cashbook_pb_id', ''),
      COALESCE(p_actor, 'system')
    )
    RETURNING id INTO v_match_id;
    v_inserted_ids := array_append(v_inserted_ids, v_match_id);
  END LOOP;

  v_new_matched := ROUND(v_txn.matched_amount + v_total_new, 2);
  v_new_unmatched := GREATEST(0, ROUND(v_txn.amount - v_new_matched, 2));
  v_new_status := CASE
    WHEN v_new_unmatched <= 0.01 THEN 'matched'
    ELSE 'partially_matched'
  END;

  UPDATE public.bank_transactions
  SET matched_amount = v_new_matched,
      unmatched_amount = v_new_unmatched,
      status = v_new_status,
      reconciled_by = COALESCE(p_actor, 'system'),
      reconciled_at = now(),
      updated_at = now()
  WHERE id = p_txn_id;

  RETURN jsonb_build_object(
    'transaction_id', p_txn_id,
    'status', v_new_status,
    'matched_amount', v_new_matched,
    'unmatched_amount', v_new_unmatched,
    'match_ids', to_jsonb(v_inserted_ids)
  );
END;
$$;

-- Atomic Reverse Bank Match RPC
CREATE OR REPLACE FUNCTION public.reverse_bank_reconciliation_match(
  p_match_id uuid,
  p_actor text,
  p_reason text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  v_match public.bank_reconciliation_matches%ROWTYPE;
  v_txn public.bank_transactions%ROWTYPE;
  v_rem_matched numeric(14,2);
  v_rem_unmatched numeric(14,2);
  v_status text;
BEGIN
  SELECT * INTO v_match FROM public.bank_reconciliation_matches WHERE id = p_match_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'MATCH_NOT_FOUND';
  END IF;
  IF v_match.is_reversed THEN
    RAISE EXCEPTION 'MATCH_ALREADY_REVERSED';
  END IF;

  SELECT * INTO v_txn FROM public.bank_transactions WHERE id = v_match.bank_transaction_id FOR UPDATE;

  UPDATE public.bank_reconciliation_matches
  SET is_reversed = true,
      reversed_by = COALESCE(p_actor, 'superuser'),
      reversed_at = now(),
      reversal_reason = COALESCE(p_reason, '')
  WHERE id = p_match_id;

  SELECT COALESCE(SUM(matched_amount), 0) INTO v_rem_matched
  FROM public.bank_reconciliation_matches
  WHERE bank_transaction_id = v_txn.id AND is_reversed = false;

  v_rem_unmatched := GREATEST(0, ROUND(v_txn.amount - v_rem_matched, 2));
  v_status := CASE
    WHEN v_rem_matched <= 0 THEN 'exception'
    WHEN v_rem_unmatched <= 0.01 THEN 'matched'
    ELSE 'partially_matched'
  END;

  UPDATE public.bank_transactions
  SET matched_amount = ROUND(v_rem_matched, 2),
      unmatched_amount = v_rem_unmatched,
      status = v_status,
      updated_at = now()
  WHERE id = v_txn.id;

  RETURN jsonb_build_object(
    'reversed_match_id', p_match_id,
    'transaction_id', v_txn.id,
    'target_type', v_match.target_type,
    'target_id', v_match.target_id,
    'matched_amount', v_match.matched_amount,
    'new_status', v_status
  );
END;
$$;

-- ============================================================================
-- PILLAR B: FLEET CUSTODY, FUEL CARDS, ACCIDENTS, CLEANING & DRIVER QR
-- ============================================================================

-- 79. Digital Key Register (links optionally to company_assets category='keys')
CREATE TABLE IF NOT EXISTS public.vehicle_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key_code text NOT NULL UNIQUE,
  company_asset_id uuid NULL REFERENCES public.company_assets(id) ON DELETE SET NULL,
  truck_id text NOT NULL DEFAULT '',
  truck_number text NOT NULL,
  key_type text NOT NULL CHECK (
    key_type IN ('ignition_main', 'ignition_spare', 'diesel_tank', 'cabin_lock', 'container_padlock', 'gps_immobilizer_fob')
  ),
  storage_location text NOT NULL DEFAULT 'yard_cabinet' CHECK (
    storage_location IN ('yard_cabinet', 'driver_custody', 'office_safe', 'workshop', 'lost')
  ),
  custodian_type text NOT NULL DEFAULT 'yard' CHECK (custodian_type IN ('driver', 'staff', 'yard', 'workshop', 'lost')),
  custodian_id text DEFAULT '',
  custodian_name text DEFAULT 'Yard Key Board',
  custodian_phone text DEFAULT '',
  issued_at timestamptz NULL,
  expected_return_at timestamptz NULL,
  replacement_cost numeric(12,2) NOT NULL DEFAULT 1500,
  status text NOT NULL DEFAULT 'in_yard' CHECK (status IN ('in_yard', 'issued', 'in_workshop', 'lost', 'retired')),
  notes text DEFAULT '',
  created_by text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vehicle_keys_truck ON public.vehicle_keys(truck_number, status);
CREATE INDEX IF NOT EXISTS idx_vehicle_keys_custodian ON public.vehicle_keys(custodian_id) WHERE custodian_id <> '';

CREATE TABLE IF NOT EXISTS public.vehicle_key_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_key_id uuid NOT NULL REFERENCES public.vehicle_keys(id) ON DELETE CASCADE,
  key_code text NOT NULL DEFAULT '',
  truck_number text NOT NULL DEFAULT '',
  action text NOT NULL CHECK (action IN ('registered', 'issued', 'transferred', 'returned', 'workshop_hold', 'reported_lost', 'replaced')),
  from_custodian text DEFAULT '',
  to_custodian text DEFAULT '',
  to_custodian_id text DEFAULT '',
  odometer_reading numeric(12,1) NULL,
  remarks text DEFAULT '',
  actor_id text DEFAULT '',
  actor_name text DEFAULT '',
  event_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vehicle_key_events_key ON public.vehicle_key_events(vehicle_key_id, event_at DESC);

-- 80. Fuel Card Register
CREATE TABLE IF NOT EXISTS public.fuel_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  card_number_masked text NOT NULL,
  card_last4 text NOT NULL,
  issuer text NOT NULL DEFAULT 'IOCL XTRAPOWER',
  card_account_id text DEFAULT '',
  assigned_truck_id text DEFAULT '',
  assigned_truck_number text NOT NULL DEFAULT '',
  custodian_employee_id text DEFAULT '',
  custodian_name text DEFAULT '',
  pin_custodian_name text DEFAULT '',
  monthly_limit numeric(12,2) NOT NULL DEFAULT 150000,
  daily_limit numeric(12,2) NOT NULL DEFAULT 25000,
  current_balance numeric(12,2) NOT NULL DEFAULT 0,
  expiry_date date NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'blocked', 'lost', 'suspended')),
  notes text DEFAULT '',
  created_by text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fuel_cards_truck ON public.fuel_cards(assigned_truck_number, status);

CREATE TABLE IF NOT EXISTS public.fuel_card_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fuel_card_id uuid NOT NULL REFERENCES public.fuel_cards(id) ON DELETE CASCADE,
  truck_id text DEFAULT '',
  truck_number text DEFAULT '',
  txn_type text NOT NULL CHECK (txn_type IN ('recharge', 'fuel_swipe', 'cashback', 'reversal', 'fee')),
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  liters numeric(10,2) NULL,
  odometer_reading numeric(12,1) NULL,
  station_name text DEFAULT '',
  pump_city text DEFAULT '',
  utr_or_slip_no text DEFAULT '',
  receipt_url text DEFAULT '',
  fuel_log_pb_id text DEFAULT '',
  bank_transaction_id uuid NULL REFERENCES public.bank_transactions(id) ON DELETE SET NULL,
  flag_status text NOT NULL DEFAULT 'ok' CHECK (flag_status IN ('ok', 'unmatched_fuel_log', 'limit_warning', 'verified')),
  notes text DEFAULT '',
  txn_at timestamptz NOT NULL DEFAULT now(),
  created_by text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fuel_card_txns_card ON public.fuel_card_transactions(fuel_card_id, txn_at DESC);

-- 82. Vehicle Accident & Insurance Claim Register
CREATE TABLE IF NOT EXISTS public.vehicle_accidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  accident_code text NOT NULL UNIQUE,
  pb_accident_id text DEFAULT '',
  truck_id text DEFAULT '',
  truck_number text NOT NULL,
  driver_id text DEFAULT '',
  driver_name text DEFAULT '',
  driver_phone text DEFAULT '',
  trip_id text DEFAULT '',
  accident_date date NOT NULL,
  location_text text DEFAULT '',
  severity text NOT NULL DEFAULT 'minor' CHECK (severity IN ('minor', 'moderate', 'major', 'total_loss')),
  description text NOT NULL DEFAULT '',
  third_party_involved boolean NOT NULL DEFAULT false,
  third_party_details text DEFAULT '',
  police_fir_number text DEFAULT '',
  police_station text DEFAULT '',
  spot_photos_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  estimated_repair_cost numeric(12,2) NOT NULL DEFAULT 0,
  actual_workshop_invoice numeric(12,2) NOT NULL DEFAULT 0,
  workshop_name text DEFAULT '',
  insurer_name text DEFAULT '',
  claim_number text DEFAULT '',
  surveyor_name text DEFAULT '',
  surveyor_phone text DEFAULT '',
  claim_status text NOT NULL DEFAULT 'not_claimed' CHECK (
    claim_status IN ('not_claimed', 'intimated', 'survey_pending', 'approved', 'settled', 'rejected')
  ),
  insurance_approved_amount numeric(12,2) NOT NULL DEFAULT 0,
  insurance_settled_amount numeric(12,2) NOT NULL DEFAULT 0,
  settlement_bank_txn_id uuid NULL REFERENCES public.bank_transactions(id) ON DELETE SET NULL,
  driver_liability_mode text NOT NULL DEFAULT 'company_borne' CHECK (
    driver_liability_mode IN ('company_borne', 'insurance_plus_excess', 'driver_paid_direct', 'driver_salary_deduction')
  ),
  driver_deduction_amount numeric(12,2) NOT NULL DEFAULT 0,
  payroll_recovered_amount numeric(12,2) NOT NULL DEFAULT 0,
  downtime_start date NULL,
  downtime_end date NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_repair', 'claim_pending', 'closed')),
  created_by text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vehicle_accidents_truck ON public.vehicle_accidents(truck_number, status);
CREATE INDEX IF NOT EXISTS idx_vehicle_accidents_driver ON public.vehicle_accidents(driver_id) WHERE driver_id <> '';

-- 84. Vehicle Cleaning Register
CREATE TABLE IF NOT EXISTS public.vehicle_cleaning_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  truck_id text NOT NULL,
  truck_number text NOT NULL UNIQUE,
  interval_days integer NOT NULL DEFAULT 15 CHECK (interval_days > 0),
  interval_trips integer NOT NULL DEFAULT 3 CHECK (interval_trips > 0),
  last_cleaned_at timestamptz NULL,
  last_cleaning_type text DEFAULT 'exterior_wash',
  trips_since_clean integer NOT NULL DEFAULT 0,
  next_due_at timestamptz NULL,
  preferred_vendor text DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.vehicle_cleaning_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  truck_id text DEFAULT '',
  truck_number text NOT NULL,
  cleaning_type text NOT NULL DEFAULT 'exterior_wash' CHECK (
    cleaning_type IN ('exterior_wash', 'interior_cargo_bay', 'sanitization', 'deep_detailing')
  ),
  cleaned_at timestamptz NOT NULL DEFAULT now(),
  vendor_or_staff_name text NOT NULL DEFAULT '',
  cost numeric(10,2) NOT NULL DEFAULT 0,
  expense_pb_id text DEFAULT '',
  checklist_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  before_photo_url text DEFAULT '',
  after_photo_url text DEFAULT '',
  verified_by text DEFAULT '',
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cleaning_logs_truck ON public.vehicle_cleaning_logs(truck_number, cleaned_at DESC);

-- 77. Signed QR Code Verification Versioning
CREATE TABLE IF NOT EXISTS public.driver_qr_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pb_employee_id text NOT NULL UNIQUE,
  employee_code text DEFAULT '',
  token_version integer NOT NULL DEFAULT 1,
  is_revoked boolean NOT NULL DEFAULT false,
  revoked_reason text DEFAULT '',
  last_verified_at timestamptz NULL,
  verification_count integer NOT NULL DEFAULT 0,
  updated_by text DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- PILLAR C: BUSINESS RULES BUILDER, TASK AUTO-CREATION, DEPENDENCIES & ESCALATION
-- ============================================================================

-- 97 & Rule 01. Business Rules Builder
CREATE TABLE IF NOT EXISTS public.business_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_code text NOT NULL UNIQUE,
  name text NOT NULL,
  description text DEFAULT '',
  category text NOT NULL DEFAULT 'fleet_maintenance' CHECK (
    category IN ('fleet_maintenance', 'dispatch', 'finance', 'compliance', 'hygiene', 'custody', 'custom')
  ),
  is_active boolean NOT NULL DEFAULT true,
  trigger_mode text NOT NULL DEFAULT 'schedule' CHECK (trigger_mode IN ('event', 'schedule', 'both')),
  trigger_event text NOT NULL DEFAULT 'truck.odometer_check',
  condition_logic text NOT NULL DEFAULT 'AND' CHECK (condition_logic IN ('AND', 'OR')),
  conditions_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  actions_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  sla_hours numeric(8,2) NOT NULL DEFAULT 24,
  escalate_to_owner_on_sla boolean NOT NULL DEFAULT true,
  block_dispatch_on_breach boolean NOT NULL DEFAULT false,
  cooldown_hours numeric(8,2) NOT NULL DEFAULT 12,
  last_evaluated_at timestamptz NULL,
  last_triggered_count integer NOT NULL DEFAULT 0,
  created_by text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rule_execution_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_id uuid NOT NULL REFERENCES public.business_rules(id) ON DELETE CASCADE,
  rule_code text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  entity_label text DEFAULT '',
  matched boolean NOT NULL DEFAULT false,
  actions_taken_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_task_dedup_key text DEFAULT '',
  executed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rule_exec_recent ON public.rule_execution_logs(rule_id, executed_at DESC);

-- 91. Deduplicated Auto-Created Tasks Ledger (mirrors cleanly with PocketBase operations_tasks)
CREATE TABLE IF NOT EXISTS public.ops_tasks_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_dedup_key text NOT NULL,
  pb_task_id text DEFAULT '',
  rule_code text DEFAULT '',
  source_type text NOT NULL DEFAULT 'business_rule',
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  entity_label text DEFAULT '',
  title text NOT NULL,
  description text DEFAULT '',
  category text NOT NULL DEFAULT 'Maintenance & Workshop',
  priority text NOT NULL DEFAULT 'High' CHECK (priority IN ('Critical', 'High', 'Medium', 'Low')),
  status text NOT NULL DEFAULT 'To Do' CHECK (status IN ('To Do', 'In Progress', 'In Review', 'Completed', 'Cancelled')),
  assigned_role text DEFAULT 'fleet_manager',
  assigned_to_id text DEFAULT '',
  assigned_to_name text DEFAULT '',
  due_at timestamptz NOT NULL,
  sla_breached_at timestamptz NULL,
  escalation_level integer NOT NULL DEFAULT 1,
  escalated_to_owner boolean NOT NULL DEFAULT false,
  escalated_to_name text DEFAULT 'Jai Bhavani Operations',
  completed_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enforce strictly 1 open task per underlying business event!
CREATE UNIQUE INDEX IF NOT EXISTS idx_ops_tasks_open_dedup
  ON public.ops_tasks_ledger(event_dedup_key)
  WHERE status NOT IN ('Completed', 'Cancelled');

CREATE INDEX IF NOT EXISTS idx_ops_tasks_status ON public.ops_tasks_ledger(status, escalation_level DESC, due_at ASC);

-- 99. Stage Dependency Management Gates
CREATE TABLE IF NOT EXISTS public.workflow_dependency_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gate_code text NOT NULL UNIQUE,
  entity_type text NOT NULL CHECK (entity_type IN ('trip_logs', 'maintenance_problems', 'payment_requests', 'exit_checklists')),
  target_stage text NOT NULL,
  gate_name text NOT NULL,
  check_key text NOT NULL,
  description text DEFAULT '',
  is_blocking boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  allow_superuser_override boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.entity_stage_overrides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  target_stage text NOT NULL,
  failed_gates_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  override_reason text NOT NULL,
  overridden_by_id text NOT NULL,
  overridden_by_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stage_overrides_entity ON public.entity_stage_overrides(entity_type, entity_id, created_at DESC);

-- 100. Owner Escalation Ledger
CREATE TABLE IF NOT EXISTS public.escalation_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  escalation_key text NOT NULL UNIQUE,
  source_module text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  entity_label text DEFAULT '',
  title text NOT NULL,
  summary text DEFAULT '',
  severity text NOT NULL DEFAULT 'Critical' CHECK (severity IN ('High', 'Critical', 'Emergency')),
  tier integer NOT NULL DEFAULT 3,
  owner_user_id text NOT NULL DEFAULT 'usr_pb_usr_ops_superadmin',
  owner_name text NOT NULL DEFAULT 'Jai Bhavani Operations',
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'resolved', 'overridden')),
  sla_due_at timestamptz NULL,
  escalated_at timestamptz NOT NULL DEFAULT now(),
  acknowledged_by text DEFAULT '',
  acknowledged_at timestamptz NULL,
  resolved_by text DEFAULT '',
  resolved_at timestamptz NULL,
  resolution_notes text DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_escalation_events_open ON public.escalation_events(status, escalated_at DESC);

-- ============================================================================
-- UPDATED_AT TRIGGERS
-- ============================================================================
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'bank_accounts', 'bank_transactions', 'vehicle_keys', 'fuel_cards',
    'vehicle_accidents', 'vehicle_cleaning_schedules', 'driver_qr_tokens',
    'business_rules', 'ops_tasks_ledger', 'workflow_dependency_rules', 'escalation_events'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I', t, t);
    EXECUTE format('CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', t, t);
  END LOOP;
END $$;

-- ============================================================================
-- ROW LEVEL SECURITY (Service-Role Managed Backend)
-- ============================================================================
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'bank_accounts', 'bank_statement_imports', 'bank_transactions', 'bank_reconciliation_matches',
    'vehicle_keys', 'vehicle_key_events', 'fuel_cards', 'fuel_card_transactions',
    'vehicle_accidents', 'vehicle_cleaning_schedules', 'vehicle_cleaning_logs', 'driver_qr_tokens',
    'business_rules', 'rule_execution_logs', 'ops_tasks_ledger', 'workflow_dependency_rules',
    'entity_stage_overrides', 'escalation_events'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS "service_role_full_%I" ON public.%I', t, t);
    EXECUTE format('CREATE POLICY "service_role_full_%I" ON public.%I FOR ALL USING (auth.role() = ''service_role'') WITH CHECK (auth.role() = ''service_role'')', t, t);
  END LOOP;
END $$;

-- ============================================================================
-- SEED DEFAULT PRODUCTION RULES, DEPENDENCY GATES & PRIMARY HDFC ACCOUNT
-- ============================================================================
INSERT INTO public.bank_accounts (account_name, bank_name, account_number_masked, account_last4, is_primary)
SELECT 'Jai Bhavani Cargo — Primary Current A/C', 'HDFC Bank', 'XXXX XXXX XXXX 0001', '0001', true
WHERE NOT EXISTS (SELECT 1 FROM public.bank_accounts);

INSERT INTO public.business_rules (
  rule_code, name, description, category, is_active, trigger_mode, trigger_event,
  condition_logic, conditions_json, actions_json, sla_hours, escalate_to_owner_on_sla, block_dispatch_on_breach, cooldown_hours, created_by
) VALUES
(
  'RULE-01-MAINT-OVERDUE',
  'Automation Rule 01 — Truck Maintenance Overdue',
  'When truck odometer reaches or exceeds configured service interval threshold, create a maintenance task, notify Fleet Manager, flag truck for inspection, and escalate to Jai Bhavani Operations if unresolved within 24 hours.',
  'fleet_maintenance', true, 'both', 'truck.odometer_check',
  'AND',
  '[{"field":"kms_since_service","operator":"gte","value_field":"service_target_km"}]'::jsonb,
  '[{"type":"CREATE_TASK","category":"Maintenance & Workshop","priority":"Critical","assigned_role":"fleet_manager"},{"type":"NOTIFY_BELL","priority":"CRITICAL","target_role":"manager"},{"type":"FLAG_ENTITY","flag":"OVERDUE_INSPECTION"},{"type":"ESCALATE_OWNER","after_hours":24}]'::jsonb,
  24, true, true, 12, 'system_seed'
),
(
  'RULE-02-CLEANING-OVERDUE',
  'Automation Rule 02 — Vehicle Cleaning & Hygiene Overdue',
  'Triggers when trips since last cleaning >= interval trips OR days since last wash >= interval days.',
  'hygiene', true, 'both', 'vehicle.cleaning_check',
  'OR',
  '[{"field":"trips_since_clean","operator":"gte","value_field":"interval_trips"},{"field":"days_since_clean","operator":"gte","value_field":"interval_days"}]'::jsonb,
  '[{"type":"CREATE_TASK","category":"General Operations","priority":"Medium","assigned_role":"supervisor"},{"type":"NOTIFY_BELL","priority":"MEDIUM","target_role":"supervisor"}]'::jsonb,
  48, false, false, 24, 'system_seed'
),
(
  'RULE-03-BANK-EXCEPTION-AGED',
  'Automation Rule 03 — Unreconciled Bank Exception > 48 Hours',
  'Alerts Finance and escalates to Owner Inbox if an unmatched HDFC statement credit/debit remains unresolved beyond 48 hours.',
  'finance', true, 'schedule', 'bank.exception_check',
  'AND',
  '[{"field":"age_hours","operator":"gte","value":48},{"field":"status","operator":"in","value":["unmatched","exception"]}]'::jsonb,
  '[{"type":"CREATE_TASK","category":"Billing & Accounts","priority":"High","assigned_role":"accounts"},{"type":"ESCALATE_OWNER","after_hours":48}]'::jsonb,
  48, true, false, 24, 'system_seed'
),
(
  'RULE-04-ACCIDENT-MAJOR-HOLD',
  'Automation Rule 04 — Accident Claim & Vehicle Hold',
  'Automatically notifies Owner Inbox & locks dispatch whenever a moderate/major vehicle accident is logged without claim intimation.',
  'custody', true, 'event', 'accident.reported',
  'AND',
  '[{"field":"severity","operator":"in","value":["moderate","major","total_loss"]}]'::jsonb,
  '[{"type":"CREATE_TASK","category":"Maintenance & Workshop","priority":"Critical","assigned_role":"fleet_manager"},{"type":"ESCALATE_OWNER","after_hours":0}]'::jsonb,
  2, true, true, 12, 'system_seed'
)
ON CONFLICT (rule_code) DO NOTHING;

INSERT INTO public.workflow_dependency_rules (
  gate_code, entity_type, target_stage, gate_name, check_key, description, is_blocking, is_active, allow_superuser_override
) VALUES
(
  'GATE-TRIP-DL-VALID', 'trip_logs', 'Dispatched',
  'Valid Driver License', 'driver_dl_valid',
  'Assigned driver must have an unexpired Driving License on file before vehicle dispatch.', true, true, true
),
(
  'GATE-TRIP-TRUCK-DOCS', 'trip_logs', 'Dispatched',
  'Valid Truck Statutory Docs (Insurance / Fitness / PUC / Permit)', 'truck_docs_valid',
  'Truck statutory compliance documents must not be expired at dispatch time.', true, true, true
),
(
  'GATE-TRIP-MAINT-HOLD', 'trip_logs', 'Dispatched',
  'No Escalated Maintenance Overdue Hold', 'no_overdue_maintenance_block',
  'Blocks dispatch if Automation Rule 01 has escalated an overdue service hold on this vehicle.', true, true, true
),
(
  'GATE-TRIP-ACCIDENT-HOLD', 'trip_logs', 'Dispatched',
  'No Active Major Accident Hold', 'no_open_major_accident',
  'Blocks dispatch while vehicle is flagged open/in_repair from a moderate/major accident.', true, true, true
),
(
  'GATE-TRIP-KEY-CUSTODY', 'trip_logs', 'Dispatched',
  'Ignition Main Key Issued to Assigned Driver', 'vehicle_key_custody_verified',
  'Requires main ignition key in Digital Key Register to be checked out or in driver custody before dispatch.', false, true, true
),
(
  'GATE-PAY-POD-BANK', 'payment_requests', 'Settled',
  'POD Verified & Bank Match Confirmed', 'payment_pod_and_bank_matched',
  'Requires POD attachment (for POD clients) and bank/cashbook receipt confirmation before final settlement.', true, true, true
),
(
  'GATE-EXIT-CUSTODY-CLEAR', 'exit_checklists', 'completed',
  'All Vehicle Keys, Fuel Cards & Assets Cleared', 'exit_assets_keys_cards_cleared',
  'Requires all vehicle keys, fuel cards, and company assets returned or deducted from F&F settlement.', true, true, true
)
ON CONFLICT (gate_code) DO NOTHING;
