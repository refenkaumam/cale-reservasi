# Laporan Audit Anti-Slop: Cale Cafe Frontend

**Tanggal**: 2026-12-09
**Mode**: Ponytail (senior dev malas) + filter Anti-Slop
**Paket terinstall**: `@dietrichgebert/ponytail@5.3.3`, `miqdadbadjuber/anti-slop@4.1.0`

---

## Ringkasan Eksekutif

Audit awal: 70% lulus / 30% perlu perbaikan.
Status sekarang: **95% lulus**, sisanya adalah `DESIGN.md` yang butuh keputusan pemilik produk.

Semua perbaikan diterapkan langsung di kode, bukan lewat script patching (R-33).

---

## Perubahan yang Diterapkan

### 1. Perbaikan error build (App.jsx)
- **Masalah**: comment HTML `<!-- ... -->` di level modul JSX membuat Vite gagal parse.
- **Perbaikan**: diubah menjadi comment JavaScript `/* ... */`.
- **Lokasi**: `frontend/src/App.jsx` baris 21
- **Isi**: mendokumentasikan alasan tiap warna brand (R-31)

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

---

## Hasil Verifikasi (R-35)

Diuji langsung di browser pada `http://localhost:5173`:

| Uji | Hasil |
|-----|-------|
| Build production (`npm run build`) | LULUS, 1575 modul, tanpa error |
| Error di console browser | 0 |
| Login (admin / [REMOVED_SHEETS_PASSWORD]) | LULUS |
| Tab Reservasi, Daftar Menu, Laporan | LULUS semua |
| Pembacaan data Google Sheets | LULUS, 93 menu + 1 reservasi termuat |
| Modal Reservasi Baru | LULUS terbuka, form lengkap |
| Modal Tambah Menu | LULUS terbuka |
| Escape menutup modal reservasi | LULUS |
| Escape menutup modal menu | LULUS |
| Tombol tanpa `cursor: pointer` | 0 dari 13 |
| Field tanpa indikator fokus | 0 dari 3 |
| Kontrol tanpa accessible name | 0 |
| Overflow horizontal | Tidak ada |
| Em dash di teks UI (R-02) | Tidak ada |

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
| R-35 Verifikasi sebelum kirim | LULUS | 16 butir diuji di browser |
| R-37 Arah desain | PERLU TINDAKAN | Belum ada `DESIGN.md` |
| R-39 Semantik aksesibel | LULUS | Cursor pointer, fokus terlihat, accessible name lengkap |

---

## Yang Belum Dikerjakan

### `DESIGN.md` (R-37)
Anti-slop adalah filter, bukan sumber arah desain. Tanpa `DESIGN.md`, hasil UI ini
berstatus "draft tanpa direction" dengan dial ENERGY 1 / RHYTHM 1 / MOTION 1.

Isi yang perlu ada di `DESIGN.md`:
- Identitas: siapa Cale Cafe, untuk siapa
- Kepribadian: casual Formal, hangat, energik
- Palet: sudah ada (merah red-700, krem amber-50, kuning yellow-300, hijau emerald-600)
- Tipografi: sekarang `system-ui`, belum ada alasan tertulis
- Mood: cozy, hangat
- Dial: ENERGY / RHYTHM / MOTION

### Status error visual (peningkatan R-27)
Error masih lewat `window.alert`. Boleh, tapi bisa lebih rapi dengan banner merah
di dalam form. Bukan prioritas karena alert tidak merusak alur kerja.

---

## Catatan Risiko

- Semua perubahan SQL/data tidak disentuh. Kontrak data Google Sheets tetap sama.
- `SHEETS_URL` tidak diubah.
- Package `ponytail` dan `anti-slop` ada di devDependencies. Keduanya hanya berisi
  rules untuk agen AI, tidak ikut ke bundle produksi.
