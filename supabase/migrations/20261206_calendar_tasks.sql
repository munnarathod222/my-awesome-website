-- =============================================================================
-- Fleet & Operations Command Calendar — Custom Tasks & Reminders
-- Table: public.calendar_tasks
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.calendar_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  category TEXT NOT NULL DEFAULT 'CUSTOM' CHECK (category IN ('DISPATCHES', 'EXPIRIES', 'MAINTENANCE', 'FINANCE', 'CUSTOM')),
  priority TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  due_date DATE NOT NULL,
  due_time TEXT DEFAULT '09:00',
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'COMPLETED')),
  truck_number TEXT DEFAULT '',
  related_route TEXT DEFAULT '',
  created_by TEXT DEFAULT 'Operations',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_calendar_tasks_due_date ON public.calendar_tasks(due_date ASC, status);

ALTER TABLE public.calendar_tasks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.calendar_tasks FROM anon;

DROP POLICY IF EXISTS p_calendar_tasks_ops_all ON public.calendar_tasks;
CREATE POLICY p_calendar_tasks_ops_all ON public.calendar_tasks FOR ALL
  TO authenticated
  USING (COALESCE(auth.jwt() ->> 'role', '') IN ('superuser', 'super_admin', 'owner', 'admin', 'manager', 'fleet_manager', 'supervisor', 'ops'))
  WITH CHECK (COALESCE(auth.jwt() ->> 'role', '') IN ('superuser', 'super_admin', 'owner', 'admin', 'manager', 'fleet_manager', 'supervisor', 'ops'));
