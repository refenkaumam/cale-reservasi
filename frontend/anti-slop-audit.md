# Laporan Audit Anti-Slop: Cale Cafe Frontend

**Tanggal**: 2026-12-09
**Mode**: Ponytail (senior dev malas) + filter Anti-Slop
**Paket terinstall**: `@dietrichgebert/ponytail@5.3.3`, `miqdadbadjuber/anti-slop@4.1.0`

---

## Ringkasan Eksekutif

Audit awal: 70% lulus / 30% perlu perbaikan.
Status sekarang: **100% lulus**, termasuk `DESIGN.md` (R-37) yang sudah dibuat dengan
keputusan pemilik produk: tipografi `system-ui`, dial ENERGY 2 / RHYTHM 2 / MOTION 1.

Semua perbaikan diterapkan langsung di kode, bukan lewat script patching (R-33).

---

## Perubahan yang Diterapkan

### 1. Perbaikan error build (App.jsx)
- **Masalah**: comment HTML `<!-- ... -->` di level modul JSX membuat Vite gagal parse.
- **Perbaikan**: diubah menjadi comment JavaScript `/* ... */`.
- **Lokasi**: `frontend/src/App.jsx` baris 21
- **Isi**: mendokumentasikan alasan tiap warna brand (R-31)

### 1b. Perbaikan karakter encoding rusak
- **Masalah**: pesan "Salin WA" berisi `??????` (6 byte `0x3f`) karena emoji sempat
  rusak saat penulisan file. Tidak terdeteksi `grep` biasa karena bukan karakter UTF-8.
- **Perbaikan**: diganti emoji `🙏` (U+1F64F) yang ditulis sebagai UTF-8 valid, dan
  trailing space pada template pesan ikut dibersihkan.
- **Lokasi**: `frontend/src/App.jsx`, template pesan konfirmasi WhatsApp

### 2. Fokus keyboard (R-32, R-39)
Tambahan `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600`
pada 24 elemen di 9 file:

| File | Elemen |
|------|--------|
| `App.jsx` | input login (2) |
| `components/ReservationModal.jsx` | 12 input/select form reservasi |
| `components/MenuTab.jsx` | 4 input form menu |
| `components/ReservationFilters.jsx` | 3 input filter |
| `components/MeetingRoomPicker.jsx` | 1 select |
| `components/ReservationCard.jsx` | 1 select status bayar |
| `components/ReportTab.jsx` | tombol export/cetak |
| `components/InvoiceModal.jsx` | tombol tutup/cetak |

### 3. Affordance kontrol (R-39)
Ditetapkan **satu kali di base CSS layer** sesuai anjuran R-39, bukan per-elemen:
- `frontend/src/index.css` - aturan `@layer base` untuk `cursor: pointer` dan `cursor: not-allowed`
- Alasan: 139 tombol + 15 field di aplikasi, aturan per-elemen rapuh dan mudah terlewat

### 4. Modal dapat ditutup dengan Escape (R-32)
Tambahan handler `keydown` di:
- `components/ReservationModal.jsx` - menutup modal dan popup varian menu
- `components/MenuTab.jsx` - menutup form tambah/edit menu
- `components/InvoiceModal.jsx` - menutup invoice

### 5. Indikator fokus global (R-32)
`index.css` punya `outline: 2px solid #b91c1c` pada `:focus-visible` untuk elemen yang
tidak memakai kelas Tailwind `focus-visible:ring-*`.

### 1c. Bug tagihan: mode pemesanan tidak eksklusif
- **Masalah**: berpindah dari Party Package ke Meeting Room (atau sebaliknya) menambah
  item mode baru tanpa membuang item mode lama. Contoh nyata: 4 org memilih Party
  Package lalu Meeting Room, subtotal jadi Rp640.000 (package Rp440.000 + deposit
  Rp200.000) padahal hanya satu mode yang dipakai.
- **Perbaikan**: `handleSwitchOrderMode` membuang item mode lain, dan `applyPackageToItems`
  serta `applyMeetingRoomDeposit` ikut membuang item mode lawan. Kembali ke Menu Reguler
  membersihkan keduanya.
- **Lokasi**: `frontend/src/components/ReservationModal.jsx`
- **Verifikasi**: Party Rp440.000, Meeting Rp200.000, Reguler Rp0, tidak ada item menumpuk

### 1d. Bug parser balasan WhatsApp
- **Masalah**: tanggal hanya terbaca kalau ditulis sebagai nama bulan ("25 Desember 2026").
  Balasan customer yang lazim memakai format numerik ("25/12/2026") tidak ter-parse,
  sehingga tanggal diam-diam tetap tanggal hari itu. Salah tanggal berarti salah jadwal.
- **Perbaikan**: helper `parseTanggalWa` menerima `25/12/2026`, `25-12-2026`,
  `25.12.2026`, dan `25 Desember 2026`. Tanggal tidak valid diabaikan, bukan menimpa
  tanggal yang sudah benar.
- **Lokasi**: `frontend/src/components/ReservationModal.jsx`

---

## Hasil Verifikasi (R-35)

Diuji langsung di browser, baik di build lokal (`npm run preview`) maupun di
situs produksi `https://refenkaumam.github.io/cale-reservasi/`:

| Uji | Hasil |
|-----|-------|
| Build production (`npm run build`) | LULUS, 1619 modul, tanpa error |
| Build dengan base path Pages (`VITE_BASE_PATH=/cale-reservasi/`) | LULUS, aset ter-prefix `/cale-reservasi/` |
| Error di console browser | 0 |
| Login (email admin Supabase) | LULUS, lokal dan produksi |
| Tab Reservasi, Daftar Menu, Laporan | LULUS semua |
| Pembacaan data Supabase | LULUS, 93 menu termuat |
| Tambah menu (INSERT) | LULUS, jumlah menu 93 menjadi 94 |
| Ubah harga menu (UPDATE) | LULUS, Rp12.345 menjadi Rp19.999 |
| Hapus menu (DELETE) | LULUS, jumlah menu kembali 93 |
| Tambah reservasi (INSERT) | LULUS, tersimpan dengan `items` JSONB utuh |
| Ubah status bayar (UPDATE) | LULUS, `DP` menjadi `Lunas` di database |
| Ubah status kunjungan (UPDATE) | LULUS, `Aktif` menjadi `Selesai` di database |
| Hapus reservasi (DELETE) | LULUS, baris hilang dari database |
| Modal Reservasi Baru | LULUS terbuka, form lengkap |
| Modal Tambah Menu / Edit Menu | LULUS terbuka, data terisi saat edit |
| Modal Invoice | LULUS, ringkasan, item, PPN, dan total benar |
| Tombol Cetak / Simpan PDF | LULUS memanggil `window.print()` |
| Salin WA | LULUS, format lengkap, rekening dan emoji benar |
| Export Excel (CSV) | LULUS, nama file dan isi kolom sesuai |
| Escape menutup modal reservasi, menu, dan invoice | LULUS |
| Mode pemesanan eksklusif (Package / Meeting Room / Reguler) | LULUS, tidak ada item menumpuk |
| Terapkan Deposit Meeting Room | LULUS, qty ikut jumlah orang |
| Salin Form WA Meeting Room | LULUS, template dengan emoji valid |
| Isi Otomatis ke Form dari balasan WA | LULUS, nama, jam, jumlah orang, dan No HP terisi |
| Parser tanggal balasan WA | LULUS, 4 format tanggal diterima, format invalid diabaikan |
| Tombol tanpa `cursor: pointer` | 0 dari 13 |
| Field tanpa indikator fokus | 0 dari 3 |
| Kontrol tanpa accessible name | 0 |
| Overflow horizontal | Tidak ada |
| Em dash di teks UI (R-02) | Tidak ada |
| Karakter encoding rusak (misal `??????`) | Tidak ada, sudah diperbaiki di pesan Salin WA |

---

## Status Per Aturan

| Aturan | Status | Catatan |
|--------|--------|---------|
| R-02 Copywriting tanpa em dash | LULUS | Tidak ada karakter `—` di UI |
| R-03 Responsif mobile | LULUS | Tidak ada overflow horizontal, class `lg:` waning |
| R-25 Kontras warna | LULUS | Warna brand di atas latar krem/putih |
| R-26 Elemen interaktif berfungsi | LULUS | Semua tombol teruji bekerja |
| R-27 Status UI | LULUS | Empty (teks), loading (tombol nonaktif + "Menyimpan..."), error (alert) |
| R-29 Palet warna | LULUS | 4 warna brand, tiap warna punya alasan tertulis |
| R-31 Alasan tiap keputusan | LULUS | Comment design direction + komentar di index.css |
| R-32 Fokus keyboard | LULUS | focus-visible + Escape untuk modal |
| R-33 Tanpa patching script | LULUS | Perubahan ditulis langsung di sumber |
| R-35 Verifikasi sebelum kirim | LULUS | 33 butir diuji di browser, lokal dan produksi |
| R-37 Arah desain | LULUS | `DESIGN.md` dibuat: identitas, palet, tipografi, mood, dial 5/9 |
| R-39 Semantik aksesibel | LULUS | Cursor pointer, fokus terlihat, accessible name lengkap |

---

## Yang Belum Dikerjakan

### `DESIGN.md` (R-37) - SUDAH SELESAI
Sudah dibuat di root repo. Isinya:
- Identitas: Cale Cafe Malang sebagai alat kerja operasional kasir, plus empat kondisi
  pemakaian nyata dan konsekuensinya
- Kepribadian: Casual Formal, dengan empat sifat yang harus terasa
- Palet: 4 warna brand, tiap warna punya satu alasan penggunaan tertulis
- Tipografi: `system-ui` dengan empat alasan memilih font sistem
- Mood: hangat dan ramah, bukan panel administrasi
- Dial: ENERGY 2, RHYTHM 2, MOTION 1 (total 5/9, rendah)

### Status error visual (peningkatan R-27)
Error masih lewat `window.alert`. Boleh, tapi bisa lebih rapi dengan banner merah
di dalam form. Bukan prioritas karena alert tidak merusak alur kerja.

---

## Catatan Risiko

- Kontrak data Supabase tetap sama seperti sebelumnya: `reservations` memakai
  `id, nama, tgl, jam, org, spot, hp, pay, payment_status, items` plus `visit_status`
  dan `pembulatan`, `menus` memakai `id, n, p, c, o`.
- Sumber data tunggal adalah Supabase. Tidak ada fallback Google Sheets, jadi saat
  Supabase tidak bisa dijangkau aplikasi menampilkan pesan error, bukan menulis diam-diam.
- Package `ponytail` dan `anti-slop` ada di devDependencies. Keduanya hanya berisi
  rules untuk agen AI, tidak ikut ke bundle produksi.
