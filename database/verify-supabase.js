/**
 * Verifikasi setup Supabase Cale Cafe.
 *
 * Pakai:
 *   node database/verify-supabase.js <SUPABASE_URL> <PUBLISHABLE_KEY> [email] [password]
 *
 * Contoh:
 *   node database/verify-supabase.js https://abc.supabase.co sb_publishable_xxx admin@calecafe.com password123
 *
 * Skrip ini hanya membaca dan menghapus data uji miliknya sendiri.
 */

const [, , URL_ARG, KEY_ARG, EMAIL_ARG, PASS_ARG] = process.argv;

if (!URL_ARG || !KEY_ARG) {
  console.error(
    'Usage: node verify-supabase.js <SUPABASE_URL> <PUBLISHABLE_KEY> [email] [password]'
  );
  process.exit(1);
}

const BASE = URL_ARG.replace(/\/$/, '');
const KEY = KEY_ARG;
const EMAIL = EMAIL_ARG || '';
const PASS = PASS_ARG || '';

let TOKEN = null;
const laporan = [];

function catat(nama, lulus, info) {
  laporan.push({ nama, lulus, info: info || '' });
  console.log((lulus ? 'LULUS   ' : 'GAGAL   ') + nama + (info ? '  ->  ' + info : ''));
}

async function rest(path, options = {}) {
  const headers = {
    apikey: KEY,
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  // Publishable key hanya dikirim lewat header apikey.
  // Header Authorization diisi session token bila sudah login, tidak pernah dengan publishable key.
  if (TOKEN) headers.Authorization = 'Bearer ' + TOKEN;
  const res = await fetch(BASE + '/rest/v1/' + path, { ...options, headers });
  const text = await res.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { status: res.status, body };
}

(async () => {
  console.log('Verifikasi Supabase Cale Cafe');
  console.log('URL: ' + BASE);
  console.log('---');

  // 1. Tabel menus ada
  const mTanpaAuth = await rest('menus?select=id&limit=1');
  const tableAda = mTanpaAuth.status === 200;
  catat(
    'Tabel menus & reservations ada',
    tableAda,
    tableAda ? 'HTTP 200' : 'HTTP ' + mTanpaAuth.status
  );

  // 2. RLS memblokir akses tanpa login
  const blokir = Array.isArray(mTanpaAuth.body) && mTanpaAuth.body.length === 0;
  catat(
    'RLS memblokir akses anonim',
    blokir,
    blokir
      ? '0 baris terbaca tanpa login (benar)'
      : 'Jumlah baris tanpa login: ' +
        (Array.isArray(mTanpaAuth.body) ? mTanpaAuth.body.length : 'bukan array')
  );

  if (!EMAIL || !PASS) {
    console.log('---');
    console.log('Email dan password tidak diberikan, uji login dilewati.');
    await ringkasan();
    return;
  }

  // 3. Login
  const auth = await fetch(BASE + '/auth/v1/token?grant_type=password', {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASS }),
  });
  const authData = await auth.json().catch(() => null);
  const loginOk = auth.status === 200 && !!authData?.access_token;
  TOKEN = authData?.access_token || null;
  catat(
    'Login user admin',
    loginOk,
    loginOk
      ? 'token diterima'
      : 'HTTP ' +
          auth.status +
          ' - ' +
          (authData?.msg ||
            authData?.error_description ||
            authData?.error ||
            'tidak diketahui')
  );

  if (!loginOk) {
    console.log('---');
    console.log('Hint: pastikan user dibuat dengan centang Auto Confirm User.');
    await ringkasan();
    return;
  }

  // 4. Baca menu setelah login
  const mAuth = await rest('menus?select=id,n,p,c,o');
  const jumlahMenu = Array.isArray(mAuth.body) ? mAuth.body.length : -1;
  catat('Menu terbaca setelah login', jumlahMenu === 93, jumlahMenu + ' menu (harapan 93)');

  // 5. Cek isi menu benar
  const contoh = Array.isArray(mAuth.body) ? mAuth.body[0] : null;
  const kolomLengkap =
    contoh && 'id' in contoh && 'n' in contoh && 'p' in contoh && 'c' in contoh && 'o' in contoh;
  catat(
    'Kontrak kolom menu (id, n, p, c, o)',
    kolomLengkap,
    kolomLengkap ? JSON.stringify(contoh).slice(0, 90) : 'kolom tidak lengkap'
  );

  // 6. Cek kategori lengkap
  const kat = await rest('menus?select=c');
  const kategori = [...new Set((kat.body || []).map((m) => m.c))].sort();
  catat(
    'Kategori menu lengkap (12 kategori)',
    kategori.length === 12,
    kategori.length + ' kategori: ' + kategori.join(', ')
  );

  // 7. Baca reservasi
  const rAuth = await rest(
    'reservations?select=id,nama,tgl,jam,org,spot,hp,pay,payment_status,items'
  );
  const rOk = rAuth.status === 200;
  catat(
    'Tabel reservations terbaca',
    rOk,
    rOk
      ? (Array.isArray(rAuth.body) ? rAuth.body.length + ' baris' : 'format tak terduga')
      : 'HTTP ' + rAuth.status
  );

  // 8. Uji CRUD reservasi (buat, baca, hapus)
  // id tabel memakai GENERATED ALWAYS AS IDENTITY, jadi id baris uji diambil
  // dari response INSERT, bukan ditebak.
  const payload = {
    nama: 'Uji Verifikasi Otomatis',
    tgl: '2026-01-01',
    jam: '19:00',
    org: 2,
    spot: 'Indoor Lt 1 Bar',
    hp: '081234567890',
    pay: 'Transfer',
    payment_status: 'Belum Bayar',
    visit_status: 'Aktif',
    pembulatan: 0,
    items: [{ n: 'Espresso (Panas)', p: 18000, qty: 1 }],
  };

  const buat = await rest('reservations', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(payload),
  });
  const buatOk = buat.status === 201 && Array.isArray(buat.body) && buat.body.length === 1;
  const ujiId = buatOk ? buat.body[0].id : null;
  catat(
    'Tambah reservasi (INSERT)',
    buatOk,
    buatOk
      ? 'berhasil, id=' + ujiId
      : 'HTTP ' + buat.status + ' - ' + JSON.stringify(buat.body).slice(0, 120)
  );

  if (ujiId == null) {
    console.log('---');
    console.log('INSERT gagal, uji baca dan hapus dilewati.');
    await ringkasan();
    return;
  }

  const baca = await rest('reservations?id=eq.' + ujiId + '&select=id,nama,items');
  const bacaOk = Array.isArray(baca.body) && baca.body.length === 1;
  catat(
    'Baca reservasi (SELECT)',
    bacaOk,
    bacaOk ? JSON.stringify(baca.body[0]).slice(0, 110) : 'tidak ditemukan'
  );

  const patch = await rest('reservations?id=eq.' + ujiId, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ payment_status: 'Lunas', visit_status: 'Selesai', pembulatan: 1500 }),
  });
  const patchOk = patch.status === 200 && Array.isArray(patch.body) && patch.body.length === 1;
  catat(
    'Ubah status reservasi (UPDATE)',
    patchOk,
    patchOk ? 'payment_status, visit_status, pembulatan tersimpan' : 'HTTP ' + patch.status
  );

  const hapus = await rest('reservations?id=eq.' + ujiId, { method: 'DELETE' });
  const hapusOk = hapus.status === 200 || hapus.status === 204;
  catat('Hapus reservasi (DELETE)', hapusOk, hapusOk ? 'data uji dibersihkan' : 'HTTP ' + hapus.status);

  // 9. Pastikan data uji benar-benar hilang
  const sisa = await rest('reservations?id=eq.' + ujiId + '&select=id');
  const bersih = Array.isArray(sisa.body) && sisa.body.length === 0;
  catat(
    'Data uji terhapus bersih',
    bersih,
    bersih ? '0 sisa' : 'masih ada ' + (sisa.body || []).length + ' baris'
  );

  await ringkasan();
})();

async function ringkasan() {
  console.log('---');
  const lulus = laporan.filter((r) => r.lulus).length;
  const total = laporan.length;
  console.log('HASIL: ' + lulus + '/' + total + ' pengujian lulus');
  if (lulus === total) {
    console.log('Setup Supabase siap dipakai. Lanjut isi .env dan GitHub Actions secrets.');
  } else {
    console.log('Ada yang perlu diperbaiki. Cek detail di atas.');
  }
  process.exit(lulus === total ? 0 : 1);
}
