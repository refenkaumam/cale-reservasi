/**
 * Adapter database Cale Cafe.
 *
 * Dua sumber data didukung, dipilih otomatis dari env:
 *   - Supabase  (VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY terisi)
 *   - Sheets    (VITE_SHEETS_URL terisi)
 *
 * Alasan adapter: App.jsx cukup memanggil satu antarmuka, jadi sumber data
 * bisa ditukar tanpa menyentuh komponen UI.
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const SHEETS_URL =
  import.meta.env.VITE_SHEETS_URL ||
  'https://[REMOVED_APPS_SCRIPT_DOMAIN]/macros/s/[REMOVED_APPS_SCRIPT_ID]/exec';

export const MODE = SUPABASE_URL && SUPABASE_KEY ? 'supabase' : 'sheets';

export const supabase =
  MODE === 'supabase' ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;

export const sumberLabel =
  MODE === 'supabase' ? 'Supabase' : 'Google Sheets';

/* ---------- Login ---------- */

// Supabase: session disimpan di localStorage oleh SDK.
// Sheets: token sederhana seperti implementasi sebelumnya.
export async function login(username, password) {
  if (MODE === 'supabase') {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: username,
      password,
    });
    if (error) throw new Error(error.message);
    return { username: data.user.email };
  }

  if (username === 'admin' && password === '[REMOVED_SHEETS_PASSWORD]') {
    return { username };
  }
  throw new Error('Username atau password salah');
}

export async function logout() {
  if (MODE === 'supabase') {
    await supabase.auth.signOut();
  }
}

export async function sesiAktif() {
  if (MODE === 'supabase') {
    const { data } = await supabase.auth.getSession();
    return data.session?.user?.email || null;
  }
  return localStorage.getItem('cale_auth') === '1' ? 'admin' : null;
}

/* ---------- Baca data ---------- */

export async function fetchData() {
  if (MODE === 'supabase') {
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

  const res = await fetch(SHEETS_URL, { method: 'GET', redirect: 'follow' });
  const data = JSON.parse(await res.text());
  return {
    reservations: Array.isArray(data.reservations) ? data.reservations : [],
    menus: Array.isArray(data.menus) ? data.menus : [],
  };
}

/* ---------- Tulis data ---------- */

export async function simpanReservasi(form) {
  if (MODE === 'supabase') {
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

  return postSheets({ action: 'saveReservation', data: form });
}

export async function ubahStatusBayar(id, payment_status) {
  if (MODE === 'supabase') {
    const { data, error } = await supabase
      .from('reservations')
      .update({ payment_status })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return normalisasiReservasi(data);
  }
  return postSheets({ action: 'updatePaymentStatus', id, payment_status });
}

export async function ubahStatusKunjungan(id, visit_status) {
  if (MODE === 'supabase') {
    const { data, error } = await supabase
      .from('reservations')
      .update({ visit_status })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return normalisasiReservasi(data);
  }
  return postSheets({ action: 'updateVisitStatus', id, visit_status });
}

export async function hapusReservasi(id) {
  if (MODE === 'supabase') {
    const { error } = await supabase.from('reservations').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { ok: true };
  }
  return postSheets({ action: 'deleteReservation', id });
}

export async function simpanMenu(form) {
  const payload = {
    n: form.n,
    p: Number(form.p) || 0,
    c: form.c,
    o: Array.isArray(form.o) ? form.o : [],
  };

  if (MODE === 'supabase') {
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

  // Mode Sheets memakai id di payload untuk membedakan tambah vs edit.
  return postSheets({
    action: 'saveMenu',
    data: { ...payload, id: form.id },
  });
}

export async function hapusMenu(id) {
  if (MODE === 'supabase') {
    const { error } = await supabase.from('menus').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { ok: true };
  }
  return postSheets({ action: 'deleteMenu', id });
}

/* ---------- Helper ---------- */

async function postSheets(payload) {
  const res = await fetch(SHEETS_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  const result = JSON.parse(await res.text());
  if (!result.ok) throw new Error(result.error || 'Gagal menyimpan');
  return result;
}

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
