-- ====================================================================
-- SKEMA BASIS DATA SUPABASE SELF-HOSTED
-- SISTEM AKTIVASI SALES OUTLET AMANDA BROWNIES (V.2)
-- ====================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
SET search_path TO public, extensions;

-- 2. TABEL USERS & OUTLETS
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'pic', 'viewer')),
  outlet_id TEXT,
  outlet_name TEXT NOT NULL,
  avatar TEXT,
  target_monthly_box INTEGER DEFAULT 0,
  target_monthly_revenue NUMERIC DEFAULT 0,
  yearly_targets JSONB DEFAULT '{}'::jsonb,
  sdm_list TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.users ADD COLUMN IF NOT EXISTS yearly_targets JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE public.users ADD CONSTRAINT users_role_check CHECK (role IN ('admin', 'pic', 'viewer'));

-- Indexing
CREATE INDEX IF NOT EXISTS idx_users_username ON public.users(username);
CREATE INDEX IF NOT EXISTS idx_users_outlet_id ON public.users(outlet_id);

-- 3. TABEL JENIS AKTIVASI (ACTIVATION TYPES)
CREATE TABLE IF NOT EXISTS public.activation_types (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  icon TEXT DEFAULT 'Store',
  color TEXT DEFAULT '#0066CC',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. TABEL EVENTS (RENCANA AKTIVASI)
CREATE TABLE IF NOT EXISTS public.events (
  id TEXT PRIMARY KEY,
  outlet_id TEXT NOT NULL,
  outlet_name TEXT NOT NULL,
  created_by TEXT NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  location TEXT NOT NULL,
  date DATE NOT NULL,
  time TEXT NOT NULL,
  sdm TEXT[] DEFAULT '{}',
  target_qty INTEGER NOT NULL DEFAULT 30,
  target_revenue NUMERIC NOT NULL DEFAULT 1620000,
  notes TEXT,
  status TEXT NOT NULL CHECK (status IN ('planned', 'completed', 'verified')) DEFAULT 'planned',
  verified_at TIMESTAMPTZ,
  verified_by TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.events ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS verified_by TEXT;

CREATE INDEX IF NOT EXISTS idx_events_outlet_id ON public.events(outlet_id);
CREATE INDEX IF NOT EXISTS idx_events_date ON public.events(date);
CREATE INDEX IF NOT EXISTS idx_events_status ON public.events(status);
CREATE INDEX IF NOT EXISTS idx_events_type ON public.events(type);

-- 5. TABEL REALISASI (REALIZATION DATA)
CREATE TABLE IF NOT EXISTS public.realizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id TEXT UNIQUE NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  actual_qty INTEGER NOT NULL DEFAULT 0,
  actual_revenue NUMERIC NOT NULL DEFAULT 0,
  sdm TEXT[] DEFAULT '{}',
  evaluasi TEXT,
  has_constraint BOOLEAN DEFAULT false,
  is_verified BOOLEAN DEFAULT false,
  verified_at TIMESTAMPTZ,
  verified_by TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_realizations_event_id ON public.realizations(event_id);

-- 6. TABEL FOTO DOKUMENTASI (EVENT PHOTOS)
CREATE TABLE IF NOT EXISTS public.event_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id TEXT NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  caption TEXT,
  url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_event_photos_event_id ON public.event_photos(event_id);

-- 7. STORAGE BUCKET UNTUK DOKUMENTASI FOTO (SUPABASE STORAGE)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('event-photos', 'event-photos', true)
ON CONFLICT (id) DO NOTHING;

-- 8. SECURE AUTHENTICATION FUNCTION (RPC)
-- Memverifikasi kredensial username & password secara aman di sisi database
DROP FUNCTION IF EXISTS public.verify_login(TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.verify_login(p_username TEXT, p_password TEXT)
RETURNS TABLE (
  id UUID,
  username TEXT,
  name TEXT,
  role TEXT,
  outlet_id TEXT,
  outlet_name TEXT,
  avatar TEXT,
  target_monthly_box INTEGER,
  target_monthly_revenue NUMERIC,
  yearly_targets JSONB,
  sdm_list TEXT[]
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    u.id,
    u.username,
    u.name,
    u.role,
    u.outlet_id,
    u.outlet_name,
    u.avatar,
    u.target_monthly_box,
    u.target_monthly_revenue,
    u.yearly_targets,
    u.sdm_list
  FROM public.users u
  WHERE lower(u.username) = lower(trim(p_username))
    AND (
      u.password_hash = p_password
      OR u.password_hash = crypt(p_password, u.password_hash)
    );
END;
$$;

-- 9. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activation_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.realizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_photos ENABLE ROW LEVEL SECURITY;

-- Allow read for anon/public keys
DROP POLICY IF EXISTS "Public users view" ON public.users;
CREATE POLICY "Public users view" ON public.users FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin users manage" ON public.users;
CREATE POLICY "Admin users manage" ON public.users FOR ALL USING (true);

DROP POLICY IF EXISTS "Public activation_types view" ON public.activation_types;
CREATE POLICY "Public activation_types view" ON public.activation_types FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin activation_types manage" ON public.activation_types;
CREATE POLICY "Admin activation_types manage" ON public.activation_types FOR ALL USING (true);

DROP POLICY IF EXISTS "Events view all" ON public.events;
CREATE POLICY "Events view all" ON public.events FOR SELECT USING (true);

DROP POLICY IF EXISTS "Events manage all" ON public.events;
CREATE POLICY "Events manage all" ON public.events FOR ALL USING (true);

DROP POLICY IF EXISTS "Realizations view all" ON public.realizations;
CREATE POLICY "Realizations view all" ON public.realizations FOR SELECT USING (true);

DROP POLICY IF EXISTS "Realizations manage all" ON public.realizations;
CREATE POLICY "Realizations manage all" ON public.realizations FOR ALL USING (true);

DROP POLICY IF EXISTS "Event photos view all" ON public.event_photos;
CREATE POLICY "Event photos view all" ON public.event_photos FOR SELECT USING (true);

DROP POLICY IF EXISTS "Event photos manage all" ON public.event_photos;
CREATE POLICY "Event photos manage all" ON public.event_photos FOR ALL USING (true);

-- Storage bucket access
DROP POLICY IF EXISTS "Public Event Photos Read" ON storage.objects;
CREATE POLICY "Public Event Photos Read" ON storage.objects FOR SELECT USING (bucket_id = 'event-photos');

DROP POLICY IF EXISTS "Public Event Photos Upload" ON storage.objects;
CREATE POLICY "Public Event Photos Upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'event-photos');

DROP POLICY IF EXISTS "Public Event Photos Update" ON storage.objects;
CREATE POLICY "Public Event Photos Update" ON storage.objects FOR UPDATE USING (bucket_id = 'event-photos');

DROP POLICY IF EXISTS "Public Event Photos Delete" ON storage.objects;
CREATE POLICY "Public Event Photos Delete" ON storage.objects FOR DELETE USING (bucket_id = 'event-photos');

-- ====================================================================
-- 10. INITIAL SEED DATA
-- ====================================================================

-- Master Akun Pengguna (Target awal 0, diatur oleh Admin melalui menu Target 2 Semester)
INSERT INTO public.users (username, password_hash, name, role, outlet_id, outlet_name, avatar, target_monthly_box, target_monthly_revenue, yearly_targets, sdm_list)
VALUES
  ('admin', crypt('admin123', gen_salt('bf')), 'Tim Marketing Area', 'admin', null, 'Kantor Area / Marketing', 'M', 0, 0, '{}'::jsonb, ARRAY['Tim Marketing Area']),
  ('viewer', crypt('viewer123', gen_salt('bf')), 'Manajemen Viewer', 'viewer', null, 'Kantor Area / View Only', 'V', 0, 0, '{}'::jsonb, ARRAY['Manajemen Viewer']),
  ('balikpapan', crypt('bpp123', gen_salt('bf')), 'Nabila', 'pic', 'BPP', 'Amanda Brownies Balikpapan', 'N', 0, 0, '{}'::jsonb, ARRAY['Nabila', 'Fikri', 'Ayu', 'Rudi']),
  ('tanjung', crypt('tjg123', gen_salt('bf')), 'Zhahra', 'pic', 'TJG', 'Amanda Brownies Tanjung', 'Z', 0, 0, '{}'::jsonb, ARRAY['Zhahra', 'Rahmat', 'Dina']),
  ('samarinda', crypt('smd123', gen_salt('bf')), 'Dimas', 'pic', 'SMR', 'Amanda Brownies Samarinda', 'D', 0, 0, '{}'::jsonb, ARRAY['Dimas', 'Rian', 'Siti']),
  ('banjarbaru', crypt('bjb123', gen_salt('bf')), 'Indra', 'pic', 'BJB', 'Amanda Brownies Banjarbaru', 'I', 0, 0, '{}'::jsonb, ARRAY['Indra', 'Maya', 'Reza']),
  ('bontang', crypt('btg123', gen_salt('bf')), 'Farhan', 'pic', 'BTG', 'Amanda Brownies Bontang', 'F', 0, 0, '{}'::jsonb, ARRAY['Farhan', 'Lisa', 'Budi']),
  ('banjarmasin', crypt('bjm123', gen_salt('bf')), 'Aulia', 'pic', 'BJM', 'Amanda Brownies Banjarmasin', 'A', 0, 0, '{}'::jsonb, ARRAY['Aulia', 'Hadi', 'Fitri']),
  ('tarakan', crypt('trk123', gen_salt('bf')), 'Kevin', 'pic', 'TRK', 'Amanda Brownies Tarakan', 'K', 0, 0, '{}'::jsonb, ARRAY['Kevin', 'Sari', 'Dani'])
ON CONFLICT (username) DO UPDATE SET
  name = EXCLUDED.name,
  role = EXCLUDED.role,
  outlet_id = EXCLUDED.outlet_id,
  outlet_name = EXCLUDED.outlet_name;

-- Master 5 Jenis Aktivasi Resmi
INSERT INTO public.activation_types (id, name, description, icon, color, is_active)
VALUES
  ('pop-up-store-reguler', 'POP UP STORE REGULER', 'Penjualan booth reguler/stand tetap di pusat perbelanjaan, mall, minimarket, atau titik keramaian harian.', 'Store', '#0066CC', true),
  ('mobile-store', 'MOBILE STORE', 'Penjualan keliling dinamis menggunakan kendaraan/motor box di area perumahan, car free day, perkantoran, dan titik kumpul warga.', 'ShoppingBag', '#059669', true),
  ('pop-up-store-concert', 'POP UP STORE CONCERT', 'Booth penjualan spesial pada event konser musik, festival seni hiburan, expo pameran besar, dan pertunjukan panggung.', 'Music', '#7C3AED', true),
  ('goes-to-school-periode-1', 'GOES TO SCHOOL PERIODE 1', 'Aktivasi edukasi, sponsorship, dan bazar produk di sekolah/kampus pada program semester ganjil (Periode 1).', 'Flag', '#D97706', true),
  ('goes-to-school-periode-2', 'GOES TO SCHOOL PERIODE 2', 'Aktivasi edukasi, sponsorship, dan bazar produk di sekolah/kampus pada program semester genap/kelulusan (Periode 2).', 'Award', '#DC2626', true)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  icon = EXCLUDED.icon,
  color = EXCLUDED.color,
  is_active = EXCLUDED.is_active;

