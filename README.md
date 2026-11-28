# Sistem Reservasi Cale Cafe

Aplikasi web operasional untuk mencatat reservasi, *pre-order* menu, perhitungan tagihan otomatis, dan rekap laporan Cale Cafe Malang yang terhubung secara *real-time* dengan **Google Sheets** sebagai database.

## Arsitektur & Teknologi

* **Frontend:** React, Vite, Tailwind CSS, Lucide Icons
* **Backend / API:** Google Apps Script (Web App)
* **Database:** Google Sheets (Tab `Reservations` dan `Menus`)

## Fitur Utama

* **Manajemen Reservasi:** Input dan edit data tamu (tanggal, jam, jumlah orang, area/spot, metode & status pembayaran).
* **Katalog Menu & Varian:** Pemilihan menu per kategori lengkap dengan pencarian dan pop-up pilihan varian (seperti tingkat kematangan telur atau jenis nasi) serta penyesuaian harga promo per item.
* **Kalkulasi Otomatis:** Menghitung subtotal, **PPN 10%**, total akhir, serta validasi **minimum order Rp50.000 per orang**.
* **Salin Rekap WhatsApp:** Membuat format pesan konfirmasi reservasi lengkap dengan rincian pesanan dan informasi rekening pembayaran untuk disalin ke WhatsApp.
* **Invoice & Laporan:** Cetak bukti reservasi (PDF) dan ekspor rekapitulasi data ke format Excel (CSV).
* **Kelola Menu:** Tambah, ubah harga/kategori, dan hapus daftar menu langsung dari dashboard yang tersinkronisasi ke Google Sheets.

## Struktur Proyek

* `frontend/` : Source code aplikasi web React + Vite
* `Buka-Reservasi-CaleCafe.bat` : Shortcut Windows untuk menjalankan server lokal dan membuka browser otomatis

## Cara Menjalankan Lokal

1. Pastikan **Node.js** sudah terinstal di komputer.
2. Masuk ke folder `frontend`:
   ```bash
   cd frontend