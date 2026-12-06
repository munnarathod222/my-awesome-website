-- Persistent Employee Bank Details Table
CREATE TABLE IF NOT EXISTS public.employee_bank_details (
  employee_id TEXT PRIMARY KEY,
  employee_name TEXT DEFAULT '',
  account_holder_name TEXT NOT NULL DEFAULT '',
  bank_name TEXT NOT NULL DEFAULT '',
  account_number TEXT NOT NULL DEFAULT '',
  ifsc_code TEXT NOT NULL DEFAULT '',
  branch_name TEXT DEFAULT '',
  account_type TEXT DEFAULT 'Savings',
  upi_id TEXT DEFAULT '',
  passbook_doc_url TEXT DEFAULT '',
  verification_status TEXT DEFAULT 'Verified',
  notes TEXT DEFAULT '',
  updated_by TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_emp_bank_updated ON public.employee_bank_details (updated_at DESC);
