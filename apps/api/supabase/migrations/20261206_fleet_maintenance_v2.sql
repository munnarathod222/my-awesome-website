-- Fleet Maintenance v2: BS-VI Preventive Maintenance, Inventory Stock Sync, Expense Idempotency & In-Workshop Lock

ALTER TABLE IF EXISTS public.trucks
  ADD COLUMN IF NOT EXISTS operational_status TEXT DEFAULT 'AVAILABLE' CHECK (operational_status IN ('AVAILABLE', 'IN_WORKSHOP'));

ALTER TABLE IF EXISTS public.workshop_job_cards
  ADD COLUMN IF NOT EXISTS pushed_to_expense BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS expense_id TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS inventory_parts_json JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS stock_deducted BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS pm_schedule_id TEXT DEFAULT '';

CREATE TABLE IF NOT EXISTS public.pm_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  truck_id TEXT NOT NULL,
  template_key TEXT NOT NULL,
  title TEXT NOT NULL,
  interval_km INTEGER NOT NULL,
  interval_days INTEGER NOT NULL,
  last_service_km INTEGER NOT NULL DEFAULT 0,
  last_service_date DATE NOT NULL DEFAULT CURRENT_DATE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (truck_id, template_key)
);

CREATE INDEX IF NOT EXISTS idx_pm_schedules_truck ON public.pm_schedules (truck_id, active);
