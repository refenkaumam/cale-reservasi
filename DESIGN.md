# DESIGN.md: Arah Desain Cale Cafe

Dokumen ini adalah sumber kebenaran arah visual aplikasi Sistem Reservasi Cale Cafe.
Setiap perubahan UI baru harus bisa dijelaskan memakai dokumen ini. Kalau sebuah
perubahan bertentangan dengan isi dokumen, dokumennya yang diperbarui, bukan diam-diam
melanggar.

---

## 1. Identitas

**Cale Cafe Malang** adalah kedai kopi dan restoran dengan menu khas seperti Cale
Signature, Cale Milk, Cale Refresher, dan Korean Chicken. Sistem reservasi ini adalah
alat kerja operasional harian untuk kasir, bukan situs pemasaran.

**Pengguna utama**: kasir yang mencatat reservasi, memilih menu pre-order, menghitung
tagihan, dan mengirim konfirmasi ke pelanggan, sambil tetap mencatat pesanan walk-in.

**Kondisi pemakaian nyata**:

| Kondisi | Konsekuensi desain |
|---|---|
| Dipakai berjam-jam | Kontras harus nyaman dibaca, bukan main-main. Tidak ada yang boleh menyulitkan. |
| Sering sambil berdiri | Target sentuh besar, target keyboard tetap mudah dijangkau. |
| Di bawah tekanan | Prioritas: data terbaca lebih dulu, hiasan belakangan. |
| Rutin | Pola harus cepat dipelajari sekali, tidak perlu diulang tiap hari. |

---

## 2. Kepribadian

**Casual Formal.** Sopan dan rapi seperti dokumen bisnis, tapi hangat seperti
ruang tamu kedai. Tidak kaku seperti aplikasi administrasi pemerintah, tidak norak
seperti template toko daring.

Trait yang harus terasa:

- **Hangat**: krem, ruang bernapas, sudut membulat
- **Rapi**: tipografi jelas, tabel rapi, hierarki tegas
- **Percaya diri**: identitas yang jelas, bukan malu-malu
- **Praktis**: tidak ada dekorasi tanpa fungsi

---

## 3. Palet Warna

Empat warna brand, masing-masing punya satu alasan penggunaan yang jelas.

| Token | Nilai | Peran | Alasan |
|---|---|---|---|
| Red 700 | `#b91c1c` | Aksen utama, aksi utama, fokus keyboard | Identitas kedai. Tombol "Reservasi Baru", "Simpan", dan cincin fokus memakai warna yang sama agar mata cepat menemukan letak aksi utama. |
| Amber 50 | `#fffbeb` | Latar panel dan keadaan khusus | Nuansa hangat seperti kayu dan kopi susu. Dipakai pada header panel, keadaan "Belum Bayar", dan minimum order. |
| Yellow 300 | `#facc15` | Aksen sekunder, penanda menonjol | Menarik perhatian tanpa kesan alarm. Dipakai pada tombol Invoice, penanda jumlah item, dan garis kiri judul seksi. |
| Emerald 600 | `#059669` | Status lunas dan WhatsApp | Warna "beres". Dipakai pada status Lunas, tombol Salin WA, dan "Tandai Selesai". |

Latar aplikasi `#fff8e6` (krem tua), teks utama `#2a2112` (cokelat gelap, bukan hitam
murni supaya terasa hangat dan tidak menyilaukan).

**Aturan warna**:

- Merah dipakai untuk **aksi**, bukan untuk dekorasi. Kalau sesuatu merah, itu bisa diklik.
- Hijau selalu berarti **sudah beres atau menuju pelanggan**. Tidak dipakai untuk navigasi.
- Kuning menandai **penting tapi belum final**, misalnya invoice dan jumlah item.
- Tidak ada warna baru di luar palet ini tanpa ditulis alasannya di sini.

---

## 4. Tipografi

**`system-ui`** dengan fallback `-apple-system, Segoe UI, Roboto, sans-serif`.

Alasan memilih font sistem:

1. **Nol permintaan jaringan.** Aplikasi dipakai di koneksi Wi-Fi kedai yang sering
   tidak stabil. Font sistem tidak pernah gagal dimuat.
2. **Nol unduhan font.** Tidak ada file `.woff2` di repo, bundle tetap ringan.
3. **Mengikuti perangkat.** Di Windows memakai Segoe UI, di Android Roboto, di iOS
   San Francisco. Huruf yang dipakai kasir di perangkatnya terbaca seperti huruf yang
   sudah dia kenal.
4. **Hierarki cukup dari ukuran dan bobot**, bukan dari typeface. Aplikasi ini butuh
   keterbacaan, bukan karakter.

Aturan tipografi:

- Label form dan header tabel: uppercase, `text-xs`, `font-semibold`, tracking longgar
- Judul seksi: `font-bold`, warna red-700, dengan baris kuning `yellow-300` di sisi kiri
- Angka uang: `font-semibold`, rata kanan pada tabel
- Body text: `text-sm` sampai `text-base`, warna `stone-600` sampai `stone-800`

---

## 5. Mood

**Hangat dan ramah.** Terasa seperti ruang kedai, bukan seperti panel administrasi.
Ini tercapai lewat kombinasi krem hangat, sudut membulat (`rounded-xl`, `rounded-lg`),
dan garis tipis berwarna amber, bukan lewat foto, ilustrasi, atau gradien.

Yang **tidak** dipakai: gradien, glassmorphism, neumorphism, bayangan besar, animasi
dekoratif, ilustrasi maskot, emoji sebagai ikon.

---

## 6. Dial

| Parameter | Nilai | Alasan |
|---|---|---|
| ENERGY | 2 | Ada warna brand yang jelas dan tombol aksi yang menonjol, tapi tidak ada sorotan dramatis. Layar tidak boleh menuntut perhatian, hanya memandu. |
| RHYTHM | 2 | Struktur halaman berulang dan dapat diprediksi: judul, bilah filter, kumpulan kartu, panel. Kasir tahu di mana letak setiap hal setelah pemakaian pertama. |
| MOTION | 1 | Animasi nyaris tidak ada. Hanya transisi kecil pada hover dan perubahan label tombol "Salin WA" menjadi "Tersalin!". Tidak ada yang bergerak saat memuat data. |

Total dial: **5/9** (rendah). Aplikasi ini adalah alat kerja, bukan produk yang perlu
dibuat mencolok.

---

## 7. Aturan Praktis

- **Fokus keyboard selalu terlihat.** Semua kontrol interaktif punya `focus-visible:ring-*`.
  Indikator global `outline: 2px solid #b91c1c` ada di `index.css` sebagai jaring pengaman.
- **Modal selalu bisa ditutup dengan Escape.** Tiga modal punya handler `keydown`.
- **Target sentuh minimal 36x36 px** di perangkat sentuh.
- **Tidak ada angka tanpa sumber nyata.** Statistik di tab Laporan dihitung dari data nyata
  di database, tidak pernah dummy atau hardcode.
- **Tanpa em dash.** Pakai koma, titik, atau kurung.
- **Tanpa karakter encoding rusak.** Semua teks UTF-8 valid, sudah diverifikasi.
- **Bahasa Indonesia natural** di seluruh UI, termasuk format pesan WhatsApp.

---

## 8. Kalimat Anti-Tujuan

Bagian ini ada supaya keputusan yang sudah dibatalkan tidak diam-diam muncul lagi.

- **Tidak ada** fallback Google Sheets. Sumber data tunggal adalah Supabase.
- **Tidak ada** server perantara di repo ini. Frontend bicara langsung ke Supabase lewat
  adapter `frontend/src/utils/db.js`.
- **Tidak ada** tombol yang hanya dekoratif. Setiap tombol melakukan sesuatu.
- **Tidak ada** pesan error lewat `window.alert` sebagai target utama. Boleh sebagai
  fallback, tapi preferensi berikutnya adalah banner merah di dalam form.
