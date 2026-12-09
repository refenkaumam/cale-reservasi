# Project Rules: Sistem Reservasi Cale Cafe

## 1. Arsitektur Sistem (Wajib Dipertahankan)

- Aplikasi ini menggunakan arsitektur **Serverless**: Frontend (React + Vite + Tailwind CSS) terhubung langsung ke database tanpa server perantara di dalam repo.
- **Sumber data**: Supabase (PostgreSQL) + Supabase Auth. Tidak ada sumber data cadangan.
- Koneksi database dibuat di `frontend/src/utils/db.js` dari environment variable `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY`. **DILARANG** diakses database langsung dari komponen UI; selalu lewat adapter `utils/db.js`.
- **DILARANG** membuat folder `backend/`, server Express/Go, atau koneksi MySQL/XAMPP baru.

## 2. Kontrak Data (Jangan Diubah Sembarangan)

- Tabel `reservations` wajib mempertahankan key objek: `id`, `nama`, `tgl`, `jam`, `org`, `spot`, `hp`, `pay`, `payment_status`, `items`.
- Tabel `menus` wajib mempertahankan key objek: `id`, `n`, `p`, `c`, `o`.
- Kolom tambahan `visit_status` dan `pembulatan` pada `reservations` sudah dipakai frontend. Jangan dihapus tanpa menyinkronkan `frontend/src/utils/db.js` dan komponen terkait.
- Jika ada penambahan kolom baru yang harus tersimpan permanen:
  - Supabase: wajib menyertakan `ALTER TABLE` di `database/supabase-schema.sql` beserta instruksi deployment.

## 3. Kerapian Kode & UI

- Gunakan bahasa Indonesia yang natural dan konsisten pada seluruh tampilan antarmuka (UI), alert, dan format pesan WhatsApp.
- Pertahankan palet warna Cale Cafe (merah `red-700`, krem `amber-50`, aksen kuning `yellow-300`, dan hijau `emerald-600` untuk status lunas/WA).
- Alasan penggunaan setiap warna brand wajib tertulis (lihat komentar design direction di `frontend/src/App.jsx`).
- Jika ukuran `frontend/src/App.jsx` melebihi 600 baris saat menambah fitur baru, pecah komponen ke dalam folder `frontend/src/components/` dan fungsi pembantu ke dalam `frontend/src/utils/`.
- Pastikan tidak ada karakter encoding rusak di teks UI maupun kode; gunakan simbol standar UTF-8 atau ikon dari `lucide-react`.

## 4. Aturan Anti-Slop (dari paket `anti-slop`)

- Fokus keyboard wajib terlihat: pakai `focus-visible:ring-*` pada input/select/button.
- `cursor: pointer` dan `cursor: not-allowed` ditetapkan satu kali di base CSS layer (`frontend/src/index.css`), bukan per-elemen.
- Semua dialog dan modal wajib dapat ditutup dengan tombol Escape (R-32).
- Jangan pakai em dash di teks antarmuka. Pakai koma, titik, atau kurung.
- Jangan tampilkan angka atau statistik tanpa sumber data nyata.
- Laporan audit ada di `frontend/anti-slop-audit.md`.

## 5. Deploy

- Frontend dideploy ke GitHub Pages lewat `.github/workflows/deploy-pages.yml`.
- Environment variable production diambil dari GitHub Actions repository secrets (lihat `frontend/.env.github-pages.example`).
- `frontend/.env` tidak boleh masuk ke git (sudah ada di `.gitignore`).
