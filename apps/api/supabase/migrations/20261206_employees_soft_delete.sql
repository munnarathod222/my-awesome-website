-- Safe Soft-Delete / Archive for Employees
ALTER TABLE IF EXISTS public.employees
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_employees_deleted_at ON public.employees (deleted_at) WHERE deleted_at IS NULL;

-- Archive duplicate Vinod Kumar Rathod (E001) entry if present
UPDATE public.employees
SET deleted_at = NOW(), active_status = 'archived'
WHERE (UPPER(COALESCE(employee_code, '')) = 'E001' OR LOWER(TRIM(COALESCE(name, ''))) = 'vinod kumar rathod')
  AND deleted_at IS NULL;
