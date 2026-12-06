-- =============================================================================
-- Key Tracker (Digital Key Custody Board)
-- Tables: public.keys_inventory, public.key_handover_logs
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.keys_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key_tag_code TEXT UNIQUE NOT NULL,
  label TEXT NOT NULL DEFAULT 'Primary Ignition Key',
  key_category TEXT NOT NULL CHECK (key_category IN ('PRIMARY_IGNITION', 'SPARE_IGNITION', 'DIESEL_TANK', 'CONTAINER_LOCK', 'WAREHOUSE_LOCK', 'OFFICE_VAULT')),
  truck_id TEXT NULL,
  truck_number TEXT DEFAULT '',
  facility_name TEXT NULL,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  custody_status TEXT NOT NULL DEFAULT 'IN_KEY_BOX' CHECK (custody_status IN ('IN_KEY_BOX', 'IN_COMPANY_VAULT', 'WITH_STAFF', 'MISSING')),
  current_holder_id TEXT NULL,
  current_holder_name TEXT NULL,
  handed_over_at TIMESTAMPTZ NULL,
  purpose TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.key_handover_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key_id UUID NOT NULL REFERENCES public.keys_inventory(id) ON DELETE CASCADE,
  from_holder TEXT NOT NULL,
  to_holder TEXT NOT NULL,
  employee_id TEXT NULL,
  purpose TEXT NOT NULL DEFAULT 'Custody Transfer',
  notes TEXT NULL,
  logged_by TEXT NOT NULL DEFAULT 'Operations',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_keys_inventory_truck ON public.keys_inventory(truck_id, key_category);
CREATE INDEX IF NOT EXISTS idx_keys_inventory_status ON public.keys_inventory(custody_status, is_available);
CREATE INDEX IF NOT EXISTS idx_key_handover_logs_key ON public.key_handover_logs(key_id, created_at DESC);

ALTER TABLE public.keys_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.key_handover_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.keys_inventory FROM anon;
REVOKE ALL ON public.key_handover_logs FROM anon;

DROP POLICY IF EXISTS p_keys_inventory_ops_all ON public.keys_inventory;
CREATE POLICY p_keys_inventory_ops_all ON public.keys_inventory FOR ALL
  TO authenticated
  USING (COALESCE(auth.jwt() ->> 'role', '') IN ('superuser', 'super_admin', 'owner', 'admin', 'manager', 'fleet_manager', 'supervisor', 'dispatcher', 'ops'))
  WITH CHECK (COALESCE(auth.jwt() ->> 'role', '') IN ('superuser', 'super_admin', 'owner', 'admin', 'manager', 'fleet_manager', 'supervisor', 'dispatcher', 'ops'));

DROP POLICY IF EXISTS p_key_handover_logs_ops_all ON public.key_handover_logs;
CREATE POLICY p_key_handover_logs_ops_all ON public.key_handover_logs FOR ALL
  TO authenticated
  USING (COALESCE(auth.jwt() ->> 'role', '') IN ('superuser', 'super_admin', 'owner', 'admin', 'manager', 'fleet_manager', 'supervisor', 'dispatcher', 'ops'))
  WITH CHECK (COALESCE(auth.jwt() ->> 'role', '') IN ('superuser', 'super_admin', 'owner', 'admin', 'manager', 'fleet_manager', 'supervisor', 'dispatcher', 'ops'));
