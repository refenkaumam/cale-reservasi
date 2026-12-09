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

> Kontrak kolom sama dengan(tab Google Sheets), jadi frontend tidak perlu ubah logika bisnis.

---

## Langkah 2: Isi data menu

1. Di SQL Editor, klik **New query** lagi
2. Salin seluruh isi file `database/supabase-seed-menus.sql`
3. Klik **Run**

File ini melakukan `TRUNCATE` dulu, jadi aman diulang. Harus muncul tabel verifikasi 12 kategori, total 93 menu.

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

1. Klik **Project Settings** (ikon roda gigi) > **API Keys**
2. Salin:
   - **Project URL** - contoh `https://abcdefgh.supabase.co`
   - **Publishable key** - string berawalan `sb_publishable_`

Ada dua jenis key di halaman ini. Yang dipakai frontend hanya **Publishable key**.

---

## Langkah 5: Isi konfigurasi lokal

Buka file `frontend/.env`, ganti nilainya:

```
VITE_SUPABASE_URL=https://abcdefgh.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxx
```

Restart dev server (`npm run dev`) karena perubahan env perlu restart.

Saat login, field bernama **Email**. Pakai email yang dibuat di Langkah 3.

### Verifikasi cepat

Jalankan skrip untuk memastikan semua koneksi berjalan:

```bash
node database/verify-supabase.js https://abcdefgh.supabase.co sb_publishable_xxxxx admin@calecafe.com password123
```

Semua pengujian harus berstatus LULUS.

---

## Langkah 6: Deploy ke GitHub Pages

1. Buka repo GitHub kamu > **Settings** > **Secrets and variables** > **Actions**
2. Klik **New repository secret** untuk masing-masing:
   - `VITE_SUPABASE_URL` - Project URL
   - `VITE_SUPABASE_PUBLISHABLE_KEY` - Publishable key
3. Push perubahan ke branch `main`
4. Buka tab **Actions** di repo, workflow **Deploy Frontend ke GitHub Pages** berjalan otomatis
5. Aktifkan Pages: **Settings** > **Pages** > **Source** = **GitHub Actions**
6. Alamat website: `https://refenkaumam.github.io/cale-reservasi/`

---

## Catatan keamanan

- **Publishable key** (`sb_publishable_...`) aman ditaruh di frontend. Keamanan data dijaga oleh **Row Level Security** yang hanya mengizinkan user yang sudah login.
- **Secret key** (`sb_secret_...`) hanya untuk server. **Jangan pernah** menaruhnya di frontend, di `frontend/.env`, atau di repository secret GitHub Actions.
- Supabase otomatis mengaktifkan RLS, tapi policies di `supabase-schema.sql` tetap wajib dijalankan.
- Tidak ada lagi fallback Google Sheets. Bila Supabase tidak bisa dijangkau, aplikasi akan menampilkan pesan error, bukan diam-diam menulis ke sheet lama.

---

## Troubleshooting

| Gejala | Penyebab & Solusi |
|--------|-------------------|
| Login ditolak | Email admin belum dibuat, atau belum dicentang **Auto Confirm User**. Cek menu **Authentication > Users**. |
| Halaman kosong / error konfigurasi | `frontend/.env` belum diisi atau dev server belum di-restart. |
| Pesan "Gagal mengambil data dari Supabase" | Koneksi internet bermasalah, atau ekstensi pemblokir iklan memblokir domain `supabase.co`. |
| `permission denied for table ...` | Policy atau GRANT belum dijalankan. Jalankan ulang `database/supabase-schema.sql`. |
