CREATE TABLE IF NOT EXISTS custom_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  google_place_id TEXT,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('WAREHOUSE', 'HUB', 'FUEL_PUMP', 'SERVICE_CENTER', 'CLIENT_SITE')),
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  address TEXT DEFAULT '',
  city TEXT DEFAULT '',
  state TEXT DEFAULT '',
  pincode TEXT DEFAULT '',
  contact_name TEXT DEFAULT '',
  contact_phone TEXT DEFAULT '',
  operating_hours JSONB DEFAULT '{"mon":{"open":"09:00","close":"19:00","closed":false},"tue":{"open":"09:00","close":"19:00","closed":false},"wed":{"open":"09:00","close":"19:00","closed":false},"thu":{"open":"09:00","close":"19:00","closed":false},"fri":{"open":"09:00","close":"19:00","closed":false},"sat":{"open":"09:00","close":"17:00","closed":false},"sun":{"open":"09:00","close":"17:00","closed":true}}'::jsonb,
  avg_halting_mins INTEGER DEFAULT 60,
  internal_rating NUMERIC(3,1) DEFAULT 4.5 CHECK (internal_rating >= 1.0 AND internal_rating <= 5.0),
  gate_notes TEXT DEFAULT '',
  linked_client_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_custom_locations_category ON custom_locations (category);
CREATE INDEX IF NOT EXISTS idx_custom_locations_city ON custom_locations (city);
CREATE INDEX IF NOT EXISTS idx_custom_locations_place_id ON custom_locations (google_place_id);
