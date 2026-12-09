-- ============================================================
-- Cale Cafe - Skema Database Supabase (PostgreSQL)
-- Jalankan file ini di Supabase SQL Editor
-- Kontrak data dipertahankan sama dengan tab Google Sheets:
--   reservations: id, nama, tgl, jam, org, spot, hp, pay, payment_status, items
--   menus:        id, n, p, c, o
-- ============================================================

-- ---------- TABEL MENU ----------
CREATE TABLE IF NOT EXISTS public.menus (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  n          TEXT NOT NULL,                    -- nama menu
  p          INTEGER NOT NULL DEFAULT 0,      -- harga
  c          TEXT NOT NULL DEFAULT '',        -- kategori
  o          JSONB NOT NULL DEFAULT '[]'::jsonb, -- pilihan/opsi
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.menus IS 'Daftar menu Cale Cafe (kontrak: id, n, p, c, o)';

-- ---------- TABEL RESERVASI ----------
CREATE TABLE IF NOT EXISTS public.reservations (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nama            TEXT NOT NULL,              -- nama customer
  tgl             DATE NOT NULL,              -- tanggal reservasi
  jam             TEXT NOT NULL DEFAULT '19:00', -- waktu (HH:MM)
  org             INTEGER NOT NULL DEFAULT 1, -- jumlah orang
  spot            TEXT NOT NULL DEFAULT '',   -- tempat duduk
  hp              TEXT NOT NULL DEFAULT '',   -- nomor HP
  pay             TEXT NOT NULL DEFAULT '-',  -- metode pembayaran
  payment_status  TEXT NOT NULL DEFAULT 'Belum Bayar',
  visit_status    TEXT NOT NULL DEFAULT 'Aktif', -- Aktif / Selesai / Batal
  pembulatan      INTEGER NOT NULL DEFAULT 0, -- pembulatan POS
  items           JSONB NOT NULL DEFAULT '[]'::jsonb, -- [{n, p, qty}]
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.reservations IS 'Data reservasi Cale Cafe (kontrak: id, nama, tgl, jam, org, spot, hp, pay, payment_status, items)';

-- ---------- INDEX ----------
CREATE INDEX IF NOT EXISTS idx_reservations_tgl ON public.reservations (tgl);
CREATE INDEX IF NOT EXISTS idx_reservations_tgl_jam ON public.reservations (tgl, jam);
CREATE INDEX IF NOT EXISTS idx_menus_c ON public.menus (c);

-- ---------- UPDATE TRIGGER updated_at ----------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_menus_updated_at ON public.menus;
CREATE TRIGGER trg_menus_updated_at
  BEFORE UPDATE ON public.menus
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_reservations_updated_at ON public.reservations;
CREATE TRIGGER trg_reservations_updated_at
  BEFORE UPDATE ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------- ROW LEVEL SECURITY ----------
-- Frontend memakai publishable key + login admin. Akses dibatasi lewat policies di bawah.
ALTER TABLE public.menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;

-- Hapus policy lama bila ada (idempotent)
DROP POLICY IF EXISTS "menus_read_authenticated" ON public.menus;
DROP POLICY IF EXISTS "menus_write_authenticated" ON public.menus;
DROP POLICY IF EXISTS "reservations_read_authenticated" ON public.reservations;
DROP POLICY IF EXISTS "reservations_write_authenticated" ON public.reservations;

-- Hanya user yang sudah login (Supabase Auth) boleh akses
CREATE POLICY "menus_read_authenticated"
  ON public.menus FOR SELECT TO authenticated USING (true);

CREATE POLICY "menus_write_authenticated"
  ON public.menus FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "reservations_read_authenticated"
  ON public.reservations FOR SELECT TO authenticated USING (true);

CREATE POLICY "reservations_write_authenticated"
  ON public.reservations FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ---------- HAK AKSIP TABEL ----------
-- Ditetapkan eksplisit supaya tidak bergantung pada default privilege platform.
-- Role anon (belum login) hanya boleh membaca, dan RLS tetap menutup seluruh barisnya.
-- Peran write untuk anon sengaja dicabut: data hanya boleh diubah user yang sudah login.
REVOKE INSERT, UPDATE, DELETE ON public.menus, public.reservations FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.menus, public.reservations TO authenticated;
