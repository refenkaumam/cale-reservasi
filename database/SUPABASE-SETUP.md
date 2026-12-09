# Panduan Setup Supabase - Cale Cafe

Ikuti langkah berurutan. Total sekitar 10 menit.

---

## Langkah 1: Buat tabel

1. Buka project Supabase kamu
2. Klik menu **SQL Editor** di sidebar kiri
3. Klik **New query**
4. Salin seluruh isi file `database/supabase-schema.sql`
5. Klik **Run**

Harus muncul hasil:
```
CREATE TABLE
CREATE TABLE
CREATE TABLE
...
```

Tabel yang dibuat:
- `public.menus` - kolom `id, n, p, c, o`
- `public.reservations` - kolom `id, nama, tgl, jam, org, spot, hp, pay, payment_status, visit_status, pembulatan, items`

> Kontrak kolom sama dengan tab Google Sheets, jadi frontend tidak perlu ubah logika bisnis.

---

## Langkah 2: Isi data menu

1. Di SQL Editor, klik **New query** lagi
2. Salin seluruh isi file `database/supabase-seed-menus.sql`
3. Klik **Run**

Harus muncul tabel verifikasi 12 kategori, total 93 menu.

---

## Langkah 3: Buat user admin

1. Klik menu **Authentication** > **Users**
2. Klik tombol **Add user** > **Create a new user**
3. Isi:
   - **Email**: pakai email admin kamu, contoh `admin@calecafe.com`
   - **Password**: minimal 6 karakter
   - Centang **Auto Confirm User** (supaya tidak perlu verifikasi email)
4. Klik **Create user**

---

## Langkah 4: Ambil API key

1. Klik **Project Settings** (ikon roda gigi) > **API**
2. Salin:
   - **Project URL** - contoh `https://abcdefgh.supabase.co`
   - **anon public** key - string panjang diawali `eyJ`

---

## Langkah 5: Isi konfigurasi lokal

Buka file `frontend/.env`, ganti nilainya:

```
VITE_SUPABASE_URL=https://abcdefgh.supabase.co
VITE_SUPABASE_ANON_KEY=[REMOVED_LEGACY_ANON_KEY]...
VITE_SHEETS_URL=
```

Restart dev server (`npm run dev`) karena perubahan env perlu restart.

Saat login, field berubah dari "Username" menjadi "Email". Pakai email yang dibuat di Langkah 3.

---

## Langkah 6: Deploy ke GitHub Pages

1. Buka repo GitHub kamu > **Settings** > **Secrets and variables** > **Actions**
2. Klik **New repository secret** untuk masing-masing:
   - `VITE_SUPABASE_URL` - Project URL
   - `VITE_SUPABASE_ANON_KEY` - anon key
   - `VITE_SHEETS_URL` - biarkan kosong (tidak dipakai)
3. Push perubahan ke branch `main`
4. Buka tab **Actions** di repo, workflow **Deploy Frontend ke GitHub Pages** berjalan otomatis
5. Aktifkan Pages: **Settings** > **Pages** > **Source** = **GitHub Actions**
6. Alamat website: `https://refenkaumam.github.io/cale-reservasi/`

---

## Catatan keamanan

- `anon public` key aman ditaruh di frontend. Keamanan data dijaga oleh **Row Level Security** yang hanya mengizinkan user yang sudah login.
- Jangan pernah memakai `service_role` key di frontend. Key itu untuk backend saja.
- Supabase otomatis mengaktifkan RLS, tapi policies di `supabase-schema.sql` tetap wajib dijalankan.

---

## Kembali ke Google Sheets

Kalau mau pakai Google Sheets lagi, kosongkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`
lalu isi `VITE_SHEETS_URL`. Aplikasi otomatis deteksi sumber data dari env, tidak perlu ubah kode.
