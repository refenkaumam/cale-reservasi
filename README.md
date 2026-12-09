# Sistem Reservasi Cale Cafe

Aplikasi web operasional untuk mencatat reservasi, *pre-order* menu, perhitungan tagihan otomatis, dan rekap laporan Cale Cafe Malang.

Aplikasi ini **serverless**: frontend React terhubung langsung ke database, tanpa server Express/Go di dalam repo.

## Arsitektur & Teknologi

* **Frontend:** React 18, Vite 5, Tailwind CSS 3, Lucide Icons
* **Database:** Supabase (PostgreSQL) + Supabase Auth, diakses lewat REST
* **Deploy:** GitHub Pages (CI/CD otomatis lewat GitHub Actions)

Semua akses database melewati satu adapter di `frontend/src/utils/db.js`. Komponen UI tidak pernah bicara langsung ke database.

## Fitur Utama

* **Manajemen Reservasi:** Input dan edit data tamu (tanggal, jam, jumlah orang, area/spot, metode & status pembayaran).
* **Katalog Menu & Varian:** Pemilihan menu per kategori lengkap dengan pencarian dan pop-up pilihan varian (seperti tingkat kematangan telur atau jenis nasi) serta penyesuaian harga promo per item.
* **Kalkulasi Otomatis:** Menghitung subtotal, **PPN 10%**, total akhir, serta validasi **minimum order Rp50.000 per orang**.
* **Salin Rekap WhatsApp:** Membuat format pesan konfirmasi reservasi lengkap dengan rincian pesanan dan informasi rekening pembayaran untuk disalin ke WhatsApp.
* **Invoice & Laporan:** Cetak bukti reservasi (PDF) dan ekspor rekapitulasi data ke format Excel (CSV).
* **Kelola Menu:** Tambah, ubah harga/kategori, dan hapus daftar menu langsung dari dashboard.
* **Aksesibilitas:** Fokus keyboard terlihat, modal dapat ditutup dengan Escape, kontras warna memenuhi WCAG AA.

## Struktur Proyek

```
frontend/          Source aplikasi React + Vite
  src/utils/db.js  Adapter database Supabase (login, baca, tulis)
database/          Skema SQL, seed menu, panduan setup, dan skrip verifikasi
.github/workflows/ CI/CD deploy ke GitHub Pages
DESIGN.md          Arah desain aplikasi (identitas, palet, tipografi, dial)
Buku Panduan Sistem Reservasi Cale Cafe.pdf  Panduan operasional untuk kasir
```

## Cara Menjalankan Lokal

1. Pastikan **Node.js** sudah terinstal.
2. Salin `frontend/.env.example` menjadi `frontend/.env`, lalu isi URL dan publishable key Supabase.
3. Masuk ke folder `frontend`:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
4. Buka `http://localhost:5173`

### Login

Login memakai **email** dan password yang terdaftar di Supabase Auth.

| Environment variable | Nilai | Sumber |
|----------------------|-------|--------|
| `VITE_SUPABASE_URL` | `https://xxxxx.supabase.co` | Supabase > Project Settings > API Keys > Project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...` | Supabase > Project Settings > API Keys > Publishable key |

Publishable key aman ditaruh di frontend karena akses data tetap dijaga **Row Level Security**. Secret key (`sb_secret_...`) hanya untuk server dan **tidak boleh** masuk frontend maupun repository secret.

## Setup Supabase

Baca **`database/SUPABASE-SETUP.md`** untuk panduan lengkap 6 langkah:
buat tabel, seed 93 menu, buat user admin, ambil API key, isi `.env`, deploy.

Untuk memastikan setup benar, jalankan skrip verifikasi:

```bash
node database/verify-supabase.js <SUPABASE_URL> <PUBLISHABLE_KEY> <email> <password>
```

## Deploy ke GitHub Pages

Sudah ada workflow di `.github/workflows/deploy-pages.yml`.

1. Tambahkan repository secret: `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY`
   (lihat `frontend/.env.github-pages.example`)
2. Push ke branch `main`
3. Aktifkan **Settings** > **Pages** > **Source** = **GitHub Actions**
4. Website: `https://refenkaumam.github.io/cale-reservasi/`

## Kontrak Data

Kolom tabel dipertahankan agar logika bisnis tidak berubah:

* `reservations`: `id`, `nama`, `tgl`, `jam`, `org`, `spot`, `hp`, `pay`, `payment_status`, `items`, plus `visit_status` dan `pembulatan`
* `menus`: `id`, `n`, `p`, `c`, `o`
