-- 20261229_dock_closures_calendar.sql
-- Client Holiday & Dock-Closure Calendar (National, KA/MH/TN/TS State, Client & Warehouse)

CREATE TABLE IF NOT EXISTS public.dock_closures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  scope text NOT NULL CHECK (scope IN ('NATIONAL', 'STATE', 'CLIENT', 'LOCATION')),
  state_code text NULL CHECK (state_code IS NULL OR state_code IN ('KA', 'MH', 'TN', 'TS')),
  client_id text NULL,
  location_id text NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  closure_type text NOT NULL DEFAULT 'FULL_CLOSED' CHECK (
    closure_type IN ('FULL_CLOSED', 'HALF_DAY', 'NO_RECEIVING', 'DISPATCH_ONLY', 'RESTRICTED_HOURS')
  ),
  open_time text NULL,
  close_time text NULL,
  is_recurring_annual boolean NOT NULL DEFAULT false,
  notes text NOT NULL DEFAULT '',
  source text NOT NULL DEFAULT 'MANUAL' CHECK (source IN ('SEED', 'MANUAL', 'CSV_IMPORT', 'CLIENT_NOTICE')),
  created_by text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_dock_closures_dates ON public.dock_closures(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_dock_closures_scope ON public.dock_closures(scope, state_code);
CREATE INDEX IF NOT EXISTS idx_dock_closures_client ON public.dock_closures(client_id) WHERE client_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_dock_closures_location ON public.dock_closures(location_id) WHERE location_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.dock_closure_overrides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id text NOT NULL,
  closure_id uuid NULL REFERENCES public.dock_closures(id) ON DELETE SET NULL,
  location_id text NULL,
  role text NOT NULL DEFAULT 'unloading' CHECK (role IN ('loading', 'unloading')),
  override_reason text NOT NULL DEFAULT '',
  confirmed_with_contact text NOT NULL DEFAULT '',
  overridden_by text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_dock_overrides_trip ON public.dock_closure_overrides(trip_id);

-- Grant API roles access (fixes 'permission denied for table dock_closures')
GRANT ALL ON TABLE public.dock_closures TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.dock_closure_overrides TO anon, authenticated, service_role;
