-- =============================================================================
-- User Profiles & Singleton Company Settings
-- Tables: public.user_profiles, public.company_settings
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.user_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_email TEXT UNIQUE NOT NULL,
  first_name TEXT DEFAULT '',
  last_name TEXT DEFAULT '',
  full_name TEXT NOT NULL DEFAULT '',
  designation TEXT DEFAULT '',
  department TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  address TEXT DEFAULT '',
  city TEXT DEFAULT '',
  state TEXT DEFAULT '',
  pincode TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  signature_url TEXT DEFAULT '',
  status TEXT DEFAULT 'active',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.company_settings (
  id TEXT PRIMARY KEY DEFAULT 'companysettings',
  company_name TEXT NOT NULL DEFAULT 'JAI BHAVANI CARGO',
  tagline TEXT DEFAULT 'Enterprise Fleet & Logistics',
  gstin TEXT DEFAULT '',
  pan TEXT DEFAULT '',
  udyam_number TEXT DEFAULT '',
  address TEXT DEFAULT '',
  city TEXT DEFAULT 'Hyderabad',
  state TEXT DEFAULT 'Telangana',
  pincode TEXT DEFAULT '500040',
  phone TEXT DEFAULT '+91 99086 52525',
  email TEXT DEFAULT 'operations@jaibhavanicargo.com',
  website TEXT DEFAULT 'https://www.jaibhavanicargo.com',
  logo_url TEXT DEFAULT '',
  company_stamp_url TEXT DEFAULT '',
  bank_name TEXT DEFAULT '',
  account_name TEXT DEFAULT '',
  account_number TEXT DEFAULT '',
  ifsc_code TEXT DEFAULT '',
  branch_name TEXT DEFAULT '',
  signatory_name TEXT DEFAULT '',
  signatory_title TEXT DEFAULT '',
  ops_defaults JSONB NOT NULL DEFAULT '{"lrPrefix":"JBC/26-27/","defaultFuelRate":92.5,"paymentTermsDays":30,"slaHours":4}'::jsonb,
  alert_prefs JSONB NOT NULL DEFAULT '{"emailAlerts":true,"whatsappAlerts":true,"ownerInboxEscalations":true,"docExpiryWarningDays":30}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.company_settings (id, company_name)
VALUES ('companysettings', 'JAI BHAVANI CARGO')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_settings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.user_profiles FROM anon;
REVOKE ALL ON public.company_settings FROM anon;

DROP POLICY IF EXISTS p_user_profiles_self_or_admin ON public.user_profiles;
CREATE POLICY p_user_profiles_self_or_admin ON public.user_profiles FOR ALL
  TO authenticated
  USING (
    LOWER(user_email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
    OR COALESCE(auth.jwt() ->> 'role', '') IN ('superuser', 'super_admin', 'owner', 'admin', 'manager')
  )
  WITH CHECK (
    LOWER(user_email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
    OR COALESCE(auth.jwt() ->> 'role', '') IN ('superuser', 'super_admin', 'owner', 'admin', 'manager')
  );

DROP POLICY IF EXISTS p_company_settings_read ON public.company_settings;
CREATE POLICY p_company_settings_read ON public.company_settings FOR SELECT
  TO authenticated USING (TRUE);

DROP POLICY IF EXISTS p_company_settings_admin_write ON public.company_settings;
CREATE POLICY p_company_settings_admin_write ON public.company_settings FOR ALL
  TO authenticated
  USING (COALESCE(auth.jwt() ->> 'role', '') IN ('superuser', 'super_admin', 'owner', 'admin'))
  WITH CHECK (COALESCE(auth.jwt() ->> 'role', '') IN ('superuser', 'super_admin', 'owner', 'admin'));
