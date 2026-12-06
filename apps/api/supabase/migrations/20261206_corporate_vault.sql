-- Corporate Vault & Tax Compliance Center Schema
-- Supports private file storage, structured GST/ITR tax metadata, trackable share tokens, and audit logs.

CREATE TABLE IF NOT EXISTS public.vault_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('KYC', 'BANKING', 'FLEET_RC', 'DIRECTOR_KYC', 'ITR', 'GST_RETURN', 'AGREEMENT')),
  sub_category TEXT DEFAULT 'General',
  storage_path TEXT DEFAULT '',
  back_storage_path TEXT DEFAULT '',
  legacy_file_url TEXT DEFAULT '',
  file_name TEXT DEFAULT '',
  mime_type TEXT DEFAULT 'application/pdf',
  file_size TEXT DEFAULT 'N/A',
  financial_year TEXT DEFAULT 'N/A',
  period_type TEXT DEFAULT 'ANNUAL' CHECK (period_type IN ('MONTHLY', 'QUARTERLY', 'ANNUAL', 'NONE')),
  tax_month INTEGER CHECK (tax_month IS NULL OR (tax_month >= 1 AND tax_month <= 12)),
  tax_quarter TEXT CHECK (tax_quarter IS NULL OR tax_quarter IN ('Q1', 'Q2', 'Q3', 'Q4')),
  return_type TEXT DEFAULT '',
  arn_or_ack_no TEXT DEFAULT '',
  filing_date DATE,
  filing_status TEXT DEFAULT 'FILED' CHECK (filing_status IN ('FILED', 'PENDING', 'OVERDUE', 'N/A')),
  expiry_date DATE,
  notes TEXT DEFAULT '',
  metadata JSONB DEFAULT '{}'::jsonb,
  uploaded_by TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vault_docs_cat_fy ON public.vault_documents (category, financial_year);
CREATE INDEX IF NOT EXISTS idx_vault_docs_tax_slot ON public.vault_documents (financial_year, return_type, period_type, tax_month, tax_quarter);

CREATE TABLE IF NOT EXISTS public.vault_share_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL DEFAULT 'Corporate Vault Dossier',
  financial_year TEXT DEFAULT '',
  document_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  include_company_profile BOOLEAN NOT NULL DEFAULT TRUE,
  created_by TEXT DEFAULT '',
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  view_count INTEGER NOT NULL DEFAULT 0,
  last_viewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vault_shares_token ON public.vault_share_links (token);

CREATE TABLE IF NOT EXISTS public.vault_access_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  document_id TEXT DEFAULT '',
  share_token TEXT DEFAULT '',
  actor_id TEXT DEFAULT '',
  actor_name TEXT DEFAULT '',
  ip_address TEXT DEFAULT '',
  user_agent TEXT DEFAULT '',
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vault_logs_created ON public.vault_access_logs (created_at DESC);
