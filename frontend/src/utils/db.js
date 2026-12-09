/**
 * Adapter database Cale Cafe.
 *
 * Sumber data tunggal: Supabase (PostgreSQL).
 * Konfigurasi diambil dari environment variable:
 *   - VITE_SUPABASE_URL             URL project, contoh https://abc.supabase.co
 *   - VITE_SUPABASE_PUBLISHABLE_KEY Publishable key (sb_publishable_...), aman di frontend
 *
 * Alasan adapter: App.jsx cukup memanggil satu antarmuka, jadi detail
 * Supabase (REST, Auth, Row Level Security) tidak bocor ke komponen UI.
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';

/** True bila kedua env var terisi, sehingga aplikasi bisatalke dengan Supabase. */
export const konfigurasiValid = Boolean(SUPABASE_URL && SUPABASE_KEY);

export const supabase = konfigurasiValid
  ? createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;

export const sumberLabel = 'Supabase';

/* ---------- Login ---------- */

// Supabase menyimpan session di localStorage oleh SDK.
export async function login(email, password) {
  if (!supabase) {
    throw new Error(
      'Konfigurasi Supabase belum lengkap. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY di frontend/.env'
    );
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw new Error(error.message);
  return { username: data.user.email };
}

export async function logout() {
  if (supabase) await supabase.auth.signOut();
}

export async function sesiAktif() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.email || null;
}

/* ---------- Baca data ---------- */

export async function fetchData() {
  if (!supabase) throw new Error('Konfigurasi Supabase belum lengkap');

  const [{ data: reservations, error: e1 }, { data: menus, error: e2 }] =
    await Promise.all([
      supabase
        .from('reservations')
        .select('*')
        .order('tgl', { ascending: true })
        .order('jam', { ascending: true }),
      supabase.from('menus').select('*').order('id', { ascending: true }),
    ]);

  if (e1) throw new Error(e1.message);
  if (e2) throw new Error(e2.message);

  return {
    reservations: (reservations || []).map(normalisasiReservasi),
    menus: (menus || []).map(normalisasiMenu),
  };
}

/* ---------- Tulis data ---------- */

export async function simpanReservasi(form) {
  if (!supabase) throw new Error('Konfigurasi Supabase belum lengkap');

  const payload = {
    nama: form.nama,
    tgl: form.tgl,
    jam: form.jam,
    org: Number(form.org) || 1,
    spot: form.spot || '',
    hp: form.hp || '',
    pay: form.pay || '-',
    payment_status: form.payment_status || 'Belum Bayar',
    visit_status: form.visit_status || 'Aktif',
    pembulatan: Number(form.pembulatan) || 0,
    items: Array.isArray(form.items) ? form.items : [],
  };

  if (form.id) {
    const { data, error } = await supabase
      .from('reservations')
      .update(payload)
      .eq('id', form.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return normalisasiReservasi(data);
  }

  const { data, error } = await supabase
    .from('reservations')
    .insert(payload)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return normalisasiReservasi(data);
}

export async function ubahStatusBayar(id, payment_status) {
  if (!supabase) throw new Error('Konfigurasi Supabase belum lengkap');
  const { data, error } = await supabase
    .from('reservations')
    .update({ payment_status })
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return normalisasiReservasi(data);
}

export async function ubahStatusKunjungan(id, visit_status) {
  if (!supabase) throw new Error('Konfigurasi Supabase belum lengkap');
  const { data, error } = await supabase
    .from('reservations')
    .update({ visit_status })
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return normalisasiReservasi(data);
}

export async function hapusReservasi(id) {
  if (!supabase) throw new Error('Konfigurasi Supabase belum lengkap');
  const { error } = await supabase.from('reservations').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function simpanMenu(form) {
  if (!supabase) throw new Error('Konfigurasi Supabase belum lengkap');

  const payload = {
    n: form.n,
    p: Number(form.p) || 0,
    c: form.c,
    o: Array.isArray(form.o) ? form.o : [],
  };

  if (form.id) {
    const { data, error } = await supabase
      .from('menus')
      .update(payload)
      .eq('id', form.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return normalisasiMenu(data);
  }

  const { data, error } = await supabase
    .from('menus')
    .insert(payload)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return normalisasiMenu(data);
}

export async function hapusMenu(id) {
  if (!supabase) throw new Error('Konfigurasi Supabase belum lengkap');
  const { error } = await supabase.from('menus').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return { ok: true };
}

/* ---------- Helper ---------- */

// id dari Postgres adalah number, dari Sheets adalah string.
// Diseragamkan ke string agar perbandingan di UI konsisten.
function normalisasiReservasi(r) {
  return {
    ...r,
    id: String(r.id),
    items: Array.isArray(r.items) ? r.items : [],
    org: Number(r.org) || 1,
    pembulatan: Number(r.pembulatan) || 0,
  };
}

function normalisasiMenu(m) {
  return {
    ...m,
    id: String(m.id),
    p: Number(m.p) || 0,
    o: Array.isArray(m.o) ? m.o : [],
  };
}
