CREATE TABLE IF NOT EXISTS cashbook_accounts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  account_type TEXT NOT NULL CHECK (account_type IN ('PETTY_CASH', 'VAULT', 'BANK', 'IMPREST')),
  opening_balance_paise BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO cashbook_accounts (id, name, account_type, opening_balance_paise)
VALUES
  ('office_petty_cash', 'Office Petty Cash', 'PETTY_CASH', 0),
  ('company_vault', 'Company Vault', 'VAULT', 0),
  ('bank_account', 'Bank Account', 'BANK', 0),
  ('driver_imprest', 'Driver Imprest', 'IMPREST', 0)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS cashbook_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  voucher_no TEXT UNIQUE NOT NULL,
  account_id TEXT NOT NULL REFERENCES cashbook_accounts(id),
  txn_date DATE NOT NULL,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('CREDIT', 'DEBIT')),
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  category TEXT NOT NULL DEFAULT 'Manual',
  description TEXT NOT NULL DEFAULT '',
  notes TEXT DEFAULT '',
  reference_type TEXT NOT NULL DEFAULT 'MANUAL',
  reference_id TEXT DEFAULT '',
  contra_group_id UUID,
  status TEXT NOT NULL DEFAULT 'POSTED' CHECK (status IN ('POSTED', 'VOIDED')),
  voided_by TEXT,
  void_reason TEXT,
  voided_at TIMESTAMPTZ,
  created_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cashbook_entries_acct_date
  ON cashbook_entries (account_id, txn_date, created_at, id)
  WHERE status = 'POSTED';

CREATE UNIQUE INDEX IF NOT EXISTS idx_cashbook_ref_unique
  ON cashbook_entries (reference_type, reference_id, entry_type)
  WHERE status = 'POSTED' AND reference_id IS NOT NULL AND reference_id <> '';

CREATE TABLE IF NOT EXISTS cashbook_reconciliations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id TEXT NOT NULL REFERENCES cashbook_accounts(id),
  reconcile_date DATE NOT NULL,
  expected_balance_paise BIGINT NOT NULL,
  physical_cash_paise BIGINT NOT NULL,
  variance_paise BIGINT NOT NULL,
  denominations_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  closed_by TEXT,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION get_cashbook_ledger_with_balance(p_account_id TEXT DEFAULT NULL)
RETURNS TABLE (
  id UUID,
  voucher_no TEXT,
  account_id TEXT,
  txn_date DATE,
  entry_type TEXT,
  amount_paise BIGINT,
  category TEXT,
  description TEXT,
  notes TEXT,
  reference_type TEXT,
  reference_id TEXT,
  contra_group_id UUID,
  status TEXT,
  voided_by TEXT,
  void_reason TEXT,
  voided_at TIMESTAMPTZ,
  created_by TEXT,
  created_at TIMESTAMPTZ,
  running_balance_paise BIGINT
)
LANGUAGE sql STABLE AS $$
  SELECT
    e.id, e.voucher_no, e.account_id, e.txn_date, e.entry_type, e.amount_paise,
    e.category, e.description, e.notes, e.reference_type, e.reference_id,
    e.contra_group_id, e.status, e.voided_by, e.void_reason, e.voided_at,
    e.created_by, e.created_at,
    (
      a.opening_balance_paise +
      SUM(CASE WHEN e.status = 'POSTED' THEN (CASE WHEN e.entry_type = 'CREDIT' THEN e.amount_paise ELSE -e.amount_paise END) ELSE 0 END)
        OVER (PARTITION BY e.account_id ORDER BY e.txn_date ASC, e.created_at ASC, e.id ASC)
    )::BIGINT AS running_balance_paise
  FROM cashbook_entries e
  JOIN cashbook_accounts a ON a.id = e.account_id
  WHERE (p_account_id IS NULL OR p_account_id = 'all' OR e.account_id = p_account_id)
  ORDER BY e.txn_date DESC, e.created_at DESC, e.id DESC;
$$;
