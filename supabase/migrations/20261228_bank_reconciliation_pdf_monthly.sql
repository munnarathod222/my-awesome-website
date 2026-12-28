-- 20261228_bank_reconciliation_pdf_monthly.sql
-- Adds PDF statement support & monthly reconciliation tally/confirmation tracking.

ALTER TABLE public.bank_statement_imports
  DROP CONSTRAINT IF EXISTS bank_statement_imports_file_type_check;

ALTER TABLE public.bank_statement_imports
  ADD CONSTRAINT bank_statement_imports_file_type_check
  CHECK (file_type IN ('csv', 'xls', 'xlsx', 'pdf'));

ALTER TABLE public.bank_statement_imports
  ADD COLUMN IF NOT EXISTS statement_summary jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS public.bank_reconciliation_months (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bank_account_id uuid NOT NULL REFERENCES public.bank_accounts(id) ON DELETE CASCADE,
  month_key text NOT NULL, -- YYYY-MM
  opening_balance numeric(14,2) NOT NULL DEFAULT 0,
  closing_balance numeric(14,2) NOT NULL DEFAULT 0,
  total_credits numeric(14,2) NOT NULL DEFAULT 0,
  total_debits numeric(14,2) NOT NULL DEFAULT 0,
  ledger_credits numeric(14,2) NOT NULL DEFAULT 0,
  ledger_debits numeric(14,2) NOT NULL DEFAULT 0,
  matched_count integer NOT NULL DEFAULT 0,
  exception_count integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'confirmed')),
  notes text NOT NULL DEFAULT '',
  confirmed_by text NOT NULL DEFAULT '',
  confirmed_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (bank_account_id, month_key)
);

CREATE INDEX IF NOT EXISTS idx_bank_recon_months_key
  ON public.bank_reconciliation_months(month_key DESC, bank_account_id);
