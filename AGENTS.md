\# Project Rules: Sistem Reservasi Cale Cafe



\## 1. Arsitektur Sistem (Wajib Dipertahankan)

\- Aplikasi ini menggunakan arsitektur \*\*Serverless\*\*: Frontend (React + Vite + Tailwind CSS) terhubung langsung ke Google Apps Script Web App (`SHEETS\_URL`) dengan Google Sheets sebagai database.

\- \*\*DILARANG\*\* membuat folder `backend/`, server Express/Go, atau koneksi MySQL/XAMPP baru.

\- \*\*DILARANG\*\* mengubah atau menghapus konstanta `SHEETS\_URL` di `frontend/src/App.jsx` kecuali diminta secara eksplisit.



\## 2. Kontrak Data Google Sheets (Jangan Diubah Sembarangan)

\- Tab `Reservations` wajib mempertahankan key objek: `id`, `nama`, `tgl`, `jam`, `org`, `spot`, `hp`, `pay`, `payment\_status`, `items`.

\- Tab `Menus` wajib mempertahankan key objek: `id`, `n`, `p`, `c`, `o`.

\- Jika ada penambahan kolom baru yang harus tersimpan permanen, wajib menyertakan kode pembaruan untuk `Kode.gs` (Google Apps Script) beserta instruksi deployment versi baru.



\## 3. Kerapian Kode \& UI

\- Gunakan bahasa Indonesia yang natural dan konsisten pada seluruh tampilan antarmuka (UI), alert, dan format pesan WhatsApp.

\- Pertahankan palet warna Cale Cafe (merah `red-700`, krem `amber-50`, aksen kuning `yellow-300`, dan hijau `emerald-600` untuk status lunas/WA).

\- Jika ukuran `frontend/src/App.jsx` melebihi 600 baris saat menambah fitur baru, pecah komponen ke dalam folder `frontend/src/components/` (misalnya `InvoiceModal.jsx`, `ReservationModal.jsx`, `MenuTab.jsx`) dan fungsi pembantu ke `frontend/src/utils/formatters.js`.

\- Pastikan tidak ada karakter encoding rusak (seperti `â€¢`); gunakan simbol standar UTF-8 atau ikon dari `lucide-react`.

