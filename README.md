# Sistem Reservasi Cale Cafe

Aplikasi web operasional untuk mencatat reservasi, *pre-order* menu, perhitungan tagihan otomatis, dan rekap laporan Cale Cafe Malang.

Aplikasi ini **serverless**: frontend React connects langsung ke database, tanpa server Express/Go di dalam repo.

## Arsitektur & Teknologi

* **Frontend:** React 18, Vite 5, Tailwind CSS 3, Lucide Icons
* **Database:** dua sumber, dipilih otomatis dari env
  * **Supabase** (PostgreSQL) - pilihan utama
  * **Google Sheets** via Google Apps Script Web App - cadangan
* **Deploy:** GitHub Pages (CI/CD otomatis lewat GitHub Actions)

Pemilihan sumber data ada di `frontend/src/utils/db.js`. App ini tidak perlu diubah kode saat pindah sumber.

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
  src/utils/db.js  Adapter database (pilih Supabase / Sheets otomatis)
database/          Skema SQL dan panduan setup Supabase
.github/workflows/ CI/CD deploy ke GitHub Pages
Buka-Reservasi-CaleCafe.bat  Shortcut Windows untuk jalankan lokal
```

## Cara Menjalankan Lokal

1. Pastikan **Node.js** sudah terinstal.
2. Masuk ke folder `frontend`:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. Buka `http://localhost:5173`

### Login

| Sumber database | Username | Password |
|-----------------|----------|----------|
| Google Sheets | `admin` | `[REMOVED_SHEETS_PASSWORD]` |
| Supabase | email yang dibuat di Supabase Auth | password yang kamu tentukan |

Konfigurasi ada di `frontend/.env`. Salin `frontend/.env.example` sebagai acuan.

## Setup Supabase

Baca **`database/SUPABASE-SETUP.md`** untuk panduan lengkap 6 langkah:
buat tabel, seed 93 menu, buat user admin, ambil API key, isi `.env`, deploy.

## Deploy ke GitHub Pages

Sudah ada workflow di `.github/workflows/deploy-pages.yml`.

1. Tambahkan repository secret: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SHEETS_URL`
   (lihat `frontend/.env.github-pages.example`)
2. Push ke branch `main`
3. Aktifkan **Settings** > **Pages** > **Source** = **GitHub Actions**
4. Website: `https://refenkaumam.github.io/cale-reservasi/`

## Kontrak Data

Kolom tabel dipertahankan agar logika bisnis tidak berubah:

* `reservations`: `id`, `nama`, `tgl`, `jam`, `org`, `spot`, `hp`, `pay`, `payment_status`, `items`
* `menus`: `id`, `n`, `p`, `c`, `o`
