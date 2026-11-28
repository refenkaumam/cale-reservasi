import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar, Users, MapPin, Phone, Plus, Trash2, Edit3,
  Printer, Copy, Check, Search, RefreshCw, LogOut, Utensils, FileText, X
} from 'lucide-react';

const SHEETS_URL =
  'https://[REMOVED_APPS_SCRIPT_DOMAIN]/macros/s/[REMOVED_APPS_SCRIPT_ID]/exec';

const MIN_PER_PAX = 50000;
const PPN_RATE = 0.10;
const PAY_METHODS = ['-', 'Cash', 'Transfer', 'QRIS'];
const STATUS_OPTIONS = ['Belum Bayar', 'DP', 'Lunas'];

const formatRp = (num) =>
  'Rp' + Math.round(Number(num) || 0).toLocaleString('id-ID');

const formatTanggal = (val) => {
  if (!val) return '-';
  const s = String(val);
  const d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(s + 'T00:00:00') : new Date(s);
  if (isNaN(d.getTime())) return s;
  return d.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const formatJam = (val) => {
  if (!val) return '-';
  const s = String(val).trim();
  if (/^\d{1,2}:\d{2}$/.test(s)) return s.padStart(5, '0');
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }
  return s;
};

const toInputDate = (val) => {
  if (!val) return '';
  const s = String(val);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = new Date(s);
  if (isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const hitungTotal = (items, org) => {
  const sub = (items || []).reduce((a, b) => a + (Number(b.p) || 0) * (Number(b.qty) || 1), 0);
  const min = MIN_PER_PAX * (Number(org) || 0);
  const ppn = sub * PPN_RATE;
  return { sub, min, ppn, total: sub + ppn, ok: sub >= min };
};

export default function App() {
  const [isAuth, setIsAuth] = useState(() => localStorage.getItem('cale_auth') === '1');
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [loginErr, setLoginErr] = useState('');

  const [tab, setTab] = useState('reservasi');
  const [reservations, setReservations] = useState([]);
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [filterDate, setFilterDate] = useState('');

  // Modal Form Reservasi
  const [showResModal, setShowResModal] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');
  const [menuCat, setMenuCat] = useState('Semua');
  const [optModalMenu, setOptModalMenu] = useState(null);
  const [resForm, setResForm] = useState({
    id: '', nama: '', tgl: '', jam: '19:00', org: 1, spot: '',
    hp: '', pay: '-', payment_status: 'Belum Bayar', items: []
  });

  // Modal Form Menu
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [menuForm, setMenuForm] = useState({ id: '', n: '', p: '', c: 'Makanan - Chicken', o: '' });

  // Modal Invoice Preview
  const [invoiceData, setInvoiceData] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch(SHEETS_URL, { method: 'GET', redirect: 'follow' });
      const text = await res.text();
      const data = JSON.parse(text);
      setReservations(Array.isArray(data.reservations) ? data.reservations : []);
      setMenus(Array.isArray(data.menus) ? data.menus : []);
    } catch (err) {
      alert('Gagal mengambil data dari Google Sheets: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuth) fetchData();
  }, [isAuth]);

  const postToSheets = async (payload) => {
    setSaving(true);
    try {
      const res = await fetch(SHEETS_URL, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      });
      const text = await res.text();
      const result = JSON.parse(text);
      if (!result.ok) throw new Error(result.error || 'Gagal menyimpan');
      await fetchData();
      return true;
    } catch (err) {
      alert('Terjadi kesalahan: ' + err.message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    if (loginForm.username === 'admin' && loginForm.password === '[REMOVED_SHEETS_PASSWORD]') {
      localStorage.setItem('cale_auth', '1');
      setIsAuth(true);
      setLoginErr('');
    } else {
      setLoginErr('Username atau password salah');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('cale_auth');
    setIsAuth(false);
  };

  // --- CRUD Reservasi ---
  const openNewRes = () => {
    const today = new Date().toISOString().split('T')[0];
    setMenuSearch('');
    setMenuCat('Semua');
    setResForm({
      id: '', nama: '', tgl: today, jam: '19:00', org: 1, spot: '',
      hp: '', pay: '-', payment_status: 'Belum Bayar', items: []
    });
    setShowResModal(true);
  };

  const openEditRes = (r) => {
    setMenuSearch('');
    setMenuCat('Semua');
    setResForm({
      ...r,
      tgl: toInputDate(r.tgl),
      jam: formatJam(r.jam) === '-' ? '19:00' : formatJam(r.jam),
      items: Array.isArray(r.items) ? r.items : [],
    });
    setShowResModal(true);
  };

  const handleClickMenuCard = (m) => {
    if (Array.isArray(m.o) && m.o.length > 0) {
      setOptModalMenu(m);
    } else {
      addOrderItem(m.n, m.p);
    }
  };

  const addOrderItem = (itemName, price) => {
    setResForm((prev) => {
      const exists = prev.items.find((i) => i.n === itemName);
      if (exists) {
        return {
          ...prev,
          items: prev.items.map((i) => (i.n === itemName ? { ...i, qty: Number(i.qty || 1) + 1 } : i)),
        };
      }
      return {
        ...prev,
        items: [...prev.items, { n: itemName, p: Number(price) || 0, qty: 1 }],
      };
    });
  };

  const updateItemQty = (idx, delta) => {
    setResForm((prev) => ({
      ...prev,
      items: prev.items
        .map((i, index) => (index === idx ? { ...i, qty: Number(i.qty || 1) + delta } : i))
        .filter((i) => i.qty > 0),
    }));
  };

  const updateItemPrice = (idx, newPrice) => {
    setResForm((prev) => ({
      ...prev,
      items: prev.items.map((i, index) => (index === idx ? { ...i, p: Number(newPrice) || 0 } : i)),
    }));
  };

  const handleSaveRes = async (e) => {
    e.preventDefault();
    const ok = await postToSheets({ action: 'saveReservation', data: resForm });
    if (ok) setShowResModal(false);
  };

  const handleQuickStatus = async (id, payment_status) => {
    await postToSheets({ action: 'updatePaymentStatus', id, payment_status });
  };

  const handleDeleteRes = async (id, nama) => {
    if (!window.confirm(`Hapus reservasi atas nama ${nama}?`)) return;
    await postToSheets({ action: 'deleteReservation', id });
  };

  // --- CRUD Menu ---
  const openNewMenu = () => {
    setMenuForm({ id: '', n: '', p: '', c: 'Makanan - Chicken', o: '' });
    setShowMenuModal(true);
  };

  const openEditMenu = (m) => {
    setMenuForm({
      id: m.id,
      n: m.n,
      p: m.p,
      c: m.c,
      o: Array.isArray(m.o) ? m.o.join(' / ') : '',
    });
    setShowMenuModal(true);
  };

  const handleSaveMenu = async (e) => {
    e.preventDefault();
    const opts = menuForm.o
      ? menuForm.o.split('/').map((s) => s.trim()).filter(Boolean)
      : [];
    const ok = await postToSheets({
      action: 'saveMenu',
      data: { id: menuForm.id, n: menuForm.n, p: Number(menuForm.p), c: menuForm.c, o: opts },
    });
    if (ok) setShowMenuModal(false);
  };

  const handleDeleteMenu = async (id, name) => {
    if (!window.confirm(`Hapus menu "${name}"?`)) return;
    await postToSheets({ action: 'deleteMenu', id });
  };

  // --- Salin Teks WhatsApp ke Clipboard ---
  const copyWhatsAppText = (r) => {
    const t = hitungTotal(r.items, r.org);
    const itemLines =
      r.items && r.items.length > 0
        ? r.items.map((i) => `- ${i.n} x${i.qty} = ${formatRp(i.p * i.qty)}`).join('\n')
        : '- Belum ada pesanan';

    const text = `RESERVASI CALE
Nama: ${r.nama}
Tanggal: ${formatTanggal(r.tgl)}
Waktu: ${formatJam(r.jam)} WIB
Jumlah: ${r.org} orang
Tempat: ${r.spot || '-'}
Payment: ${r.pay} (${r.payment_status})

Pesanan:
${itemLines}

Subtotal: ${formatRp(t.sub)}
PPN 10%: ${formatRp(t.ppn)}
Total: ${formatRp(t.total)}

Transfer bisa Ke rek BCA 
4390729176 (an tamara nadya wijaya)

Harap mengirim bukti transfer dengan menyebutkan nama rekening yang bersangkutan 
Terimakasih ☺️🙏🏻`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => {
          setCopiedId(r.id);
          setTimeout(() => setCopiedId(null), 2000);
        },
        () => window.prompt('Salin teks rekap berikut:', text)
      );
    } else {
      window.prompt('Salin teks rekap berikut:', text);
    }
  };

  // --- Export CSV ---
  const exportCSV = () => {
    const headers = ['ID', 'Nama', 'Tanggal', 'Jam', 'Tamu', 'Spot', 'No HP', 'Payment', 'Status', 'Subtotal', 'PPN 10%', 'Total'];
    const rows = filteredReservations.map((r) => {
      const t = hitungTotal(r.items, r.org);
      return [r.id, `"${r.nama}"`, toInputDate(r.tgl), formatJam(r.jam), r.org, `"${r.spot}"`, `"'${r.hp}"`, r.pay, r.payment_status, t.sub, t.ppn, t.total];
    });
    const csv = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan-Reservasi-CaleCafe-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  const categories = useMemo(() => {
    const list = ['Semua'];
    menus.forEach((m) => {
      if (m.c && !list.includes(m.c)) list.push(m.c);
    });
    return list;
  }, [menus]);

  const filteredModalMenus = useMemo(() => {
    return menus.filter((m) => {
      const matchCat = menuCat === 'Semua' || m.c === menuCat;
      const matchQ = !menuSearch || String(m.n || '').toLowerCase().includes(menuSearch.toLowerCase());
      return matchCat && matchQ;
    });
  }, [menus, menuCat, menuSearch]);

  const filteredReservations = useMemo(() => {
    const q = search.toLowerCase();
    return reservations.filter((r) => {
      const matchSearch =
        String(r.nama || '').toLowerCase().includes(q) ||
        String(r.hp || '').includes(search) ||
        String(r.spot || '').toLowerCase().includes(q);
      const matchStatus = filterStatus === 'Semua' || r.payment_status === filterStatus;
      const matchDate = !filterDate || toInputDate(r.tgl) === filterDate;
      return matchSearch && matchStatus && matchDate;
    });
  }, [reservations, search, filterStatus, filterDate]);

  const stats = useMemo(() => {
    const totalOmzet = filteredReservations.reduce((acc, r) => acc + hitungTotal(r.items, r.org).total, 0);
    const lunasCount = filteredReservations.filter((r) => r.payment_status === 'Lunas').length;
    const totalTamu = filteredReservations.reduce((acc, r) => acc + (Number(r.org) || 0), 0);
    return { totalOmzet, lunasCount, totalTamu };
  }, [filteredReservations]);

  if (!isAuth) {
    return (
      <div className="min-h-screen bg-amber-50/60 flex items-center justify-center p-4">
        <form onSubmit={handleLogin} className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-sm border border-amber-200">
          <h1 className="text-2xl font-bold text-red-700 text-center">RESERVASI CALE 2026</h1>
          <p className="text-sm text-stone-500 text-center mb-6">Cale Cafe Malang</p>
          {loginErr && <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4">{loginErr}</div>}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-600 uppercase mb-1">Username</label>
              <input
                type="text"
                required
                value={loginForm.username}
                onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-600 outline-none"
                placeholder="admin"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 uppercase mb-1">Password</label>
              <input
                type="password"
                required
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-600 outline-none"
                placeholder="••••••••"
              />
            </div>
            <button type="submit" className="w-full bg-red-700 hover:bg-red-800 text-white font-semibold py-2.5 rounded-lg transition">
              Masuk Dashboard
            </button>
          </div>
        </form>
      </div>
    );
  }

  const formSummary = hitungTotal(resForm.items, resForm.org);

  return (
    <div className="min-h-screen bg-amber-50/40 text-stone-800">
      <header className="bg-red-700 text-white sticky top-0 z-20 shadow print:hidden">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold tracking-wide">RESERVASI CALE 2026</h1>
            <p className="text-xs text-red-100">Terhubung ke Google Sheets ({menus.length} Menu)</p>
          </div>
          <nav className="flex items-center gap-2">
            <button
              onClick={() => setTab('reservasi')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 ${
                tab === 'reservasi' ? 'bg-yellow-300 text-stone-900 font-semibold' : 'text-white hover:bg-red-800'
              }`}
            >
              <Calendar className="w-4 h-4" /> Reservasi
            </button>
            <button
              onClick={() => setTab('menu')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 ${
                tab === 'menu' ? 'bg-yellow-300 text-stone-900 font-semibold' : 'text-white hover:bg-red-800'
              }`}
            >
              <Utensils className="w-4 h-4" /> Daftar Menu
            </button>
            <button
              onClick={() => setTab('laporan')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 ${
                tab === 'laporan' ? 'bg-yellow-300 text-stone-900 font-semibold' : 'text-white hover:bg-red-800'
              }`}
            >
              <FileText className="w-4 h-4" /> Laporan
            </button>
            <button
              onClick={fetchData}
              disabled={loading}
              title="Sinkronkan ulang dari Google Sheets"
              className="p-2 text-white hover:bg-red-800 rounded-lg"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button onClick={handleLogout} className="p-2 text-red-100 hover:bg-red-800 rounded-lg" title="Keluar">
              <LogOut className="w-4 h-4" />
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 space-y-6 print:hidden">
        {/* TAB RESERVASI */}
        {tab === 'reservasi' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <div className="relative min-w-[220px]">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-stone-400" />
                  <input
                    type="text"
                    placeholder="Cari nama, HP, spot..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 pr-3 py-2 bg-white border border-amber-200 rounded-lg text-sm w-full outline-none focus:border-red-600"
                  />
                </div>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-3 py-2 bg-white border border-amber-200 rounded-lg text-sm outline-none"
                >
                  <option value="Semua">Semua Status</option>
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <input
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="px-3 py-2 bg-white border border-amber-200 rounded-lg text-sm outline-none"
                />
                {filterDate && (
                  <button onClick={() => setFilterDate('')} className="text-xs text-red-700 underline">
                    Reset Tanggal
                  </button>
                )}
              </div>
              <button
                onClick={openNewRes}
                className="bg-red-700 hover:bg-red-800 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 shadow-sm"
              >
                <Plus className="w-4 h-4" /> Reservasi Baru
              </button>
            </div>

            {loading && reservations.length === 0 ? (
              <div className="text-center py-12 text-stone-500">Memuat data dari Google Sheets...</div>
            ) : filteredReservations.length === 0 ? (
              <div className="bg-white rounded-xl border border-amber-200 p-10 text-center text-stone-500">
                Belum ada reservasi yang sesuai.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredReservations.map((r) => {
                  const t = hitungTotal(r.items, r.org);
                  const isCopied = copiedId === r.id;
                  return (
                    <div key={r.id} className="bg-white rounded-xl border border-amber-200 p-4 shadow-sm flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start gap-2 mb-2">
                          <div>
                            <h3 className="font-bold text-stone-800 text-lg">{r.nama}</h3>
                            <p className="text-xs text-stone-500 flex items-center gap-1">
                              <Phone className="w-3 h-3" /> {r.hp || '-'}
                            </p>
                          </div>
                          <select
                            disabled={saving}
                            value={r.payment_status}
                            onChange={(e) => handleQuickStatus(r.id, e.target.value)}
                            className={`text-xs font-semibold px-2.5 py-1 rounded-full border cursor-pointer ${
                              r.payment_status === 'Lunas'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : r.payment_status === 'DP'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {STATUS_OPTIONS.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </div>

                        <div className="text-sm text-stone-600 space-y-1 my-3 bg-amber-50/70 p-3 rounded-lg">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-red-700 shrink-0" />
                            <span>{formatTanggal(r.tgl)} | <strong>{formatJam(r.jam)} WIB</strong></span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-red-700 shrink-0" />
                            <span>{r.org} Orang</span>
                            <MapPin className="w-4 h-4 text-red-700 ml-2 shrink-0" />
                            <span>{r.spot || '-'}</span>
                          </div>
                        </div>

                        {r.items && r.items.length > 0 && (
                          <div className="mb-3">
                            <p className="text-xs font-semibold text-stone-500 mb-1">Pesanan:</p>
                            <ul className="text-xs text-stone-700 space-y-0.5">
                              {r.items.map((it, idx) => (
                                <li key={idx} className="flex justify-between">
                                  <span>{it.n} x{it.qty}</span>
                                  <span>{formatRp(it.p * it.qty)}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-amber-100">
                        <div className="flex justify-between items-center text-xs text-stone-500 mb-1">
                          <span>Subtotal: {formatRp(t.sub)} | PPN 10%: {formatRp(t.ppn)}</span>
                        </div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs font-medium text-stone-600">Total ({r.pay})</span>
                          <span className="font-bold text-red-700">{formatRp(t.total)}</span>
                        </div>
                        <div className={`text-[11px] px-2 py-1 rounded mb-3 ${t.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                          Min. order {formatRp(t.min)}: {t.ok ? 'Terpenuhi' : `Kurang ${formatRp(t.min - t.sub)}`}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => copyWhatsAppText(r)}
                            className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1 transition ${
                              isCopied
                                ? 'bg-stone-800 text-white'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            }`}
                          >
                            {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                            {isCopied ? 'Tersalin!' : 'Salin WA'}
                          </button>
                          <button
                            onClick={() => setInvoiceData(r)}
                            className="flex-1 bg-yellow-300 hover:bg-yellow-400 text-stone-900 py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1"
                          >
                            <Printer className="w-3.5 h-3.5" /> Invoice
                          </button>
                          <button
                            onClick={() => openEditRes(r)}
                            className="p-1.5 border rounded-lg text-stone-600 hover:bg-stone-100"
                            title="Edit"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteRes(r.id, r.nama)}
                            className="p-1.5 border border-rose-200 rounded-lg text-rose-600 hover:bg-rose-50"
                            title="Hapus"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* TAB MENU */}
        {tab === 'menu' && (
          <div className="bg-white rounded-xl border border-amber-200 p-5">
            <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
              <div>
                <h2 className="text-lg font-bold">Daftar Menu Cale Cafe ({menus.length} item)</h2>
                <p className="text-xs text-stone-500">Perubahan langsung tersimpan ke tab Menus di Google Sheets</p>
              </div>
              <button
                onClick={openNewMenu}
                className="bg-red-700 hover:bg-red-800 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Tambah Menu Baru
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-amber-50 text-stone-600 uppercase text-xs">
                  <tr>
                    <th className="p-3">Nama Menu</th>
                    <th className="p-3">Kategori</th>
                    <th className="p-3">Harga</th>
                    <th className="p-3">Pilihan / Opsi</th>
                    <th className="p-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {menus.map((m) => (
                    <tr key={m.id} className="hover:bg-amber-50/40">
                      <td className="p-3 font-medium">{m.n}</td>
                      <td className="p-3 text-stone-600">{m.c}</td>
                      <td className="p-3 font-semibold text-red-700">{formatRp(m.p)}</td>
                      <td className="p-3 text-stone-500">{Array.isArray(m.o) && m.o.length ? m.o.join(' / ') : '-'}</td>
                      <td className="p-3 text-right space-x-2">
                        <button onClick={() => openEditMenu(m)} className="text-stone-600 hover:text-red-700">
                          <Edit3 className="w-4 h-4 inline" />
                        </button>
                        <button onClick={() => handleDeleteMenu(m.id, m.n)} className="text-rose-600 hover:text-rose-800">
                          <Trash2 className="w-4 h-4 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {menus.length === 0 && (
                    <tr>
                      <td colSpan="5" className="p-6 text-center text-stone-500">
                        Belum ada data menu. Klik <b>Tambah Menu Baru</b> untuk menambahkan.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB LAPORAN */}
        {tab === 'laporan' && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="bg-white p-4 rounded-xl border border-amber-200">
                <p className="text-xs text-stone-500">Total Reservasi</p>
                <p className="text-2xl font-bold">{filteredReservations.length} Booking ({stats.totalTamu} Tamu)</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-amber-200">
                <p className="text-xs text-stone-500">Reservasi Lunas</p>
                <p className="text-2xl font-bold text-emerald-700">{stats.lunasCount} Booking</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-amber-200">
                <p className="text-xs text-stone-500">Total Omzet (Termasuk PPN 10%)</p>
                <p className="text-2xl font-bold text-red-700">{formatRp(stats.totalOmzet)}</p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-amber-200 p-5">
              <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
                <h2 className="text-lg font-bold">Rekapitulasi Reservasi</h2>
                <div className="flex gap-2">
                  <button
                    onClick={exportCSV}
                    className="bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-2 rounded-lg text-sm font-medium"
                  >
                    Export Excel (CSV)
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="bg-stone-800 hover:bg-stone-900 text-white px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1"
                  >
                    <Printer className="w-4 h-4" /> Cetak PDF
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-amber-50 text-xs uppercase">
                    <tr>
                      <th className="p-3">Tanggal & Jam</th>
                      <th className="p-3">Nama Tamu</th>
                      <th className="p-3">Spot / Pax</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Total (+PPN)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {filteredReservations.map((r) => (
                      <tr key={r.id}>
                        <td className="p-3">{formatTanggal(r.tgl)} ({formatJam(r.jam)})</td>
                        <td className="p-3 font-medium">{r.nama}</td>
                        <td className="p-3">{r.spot} | {r.org} org</td>
                        <td className="p-3">{r.payment_status} ({r.pay})</td>
                        <td className="p-3 text-right font-semibold">{formatRp(hitungTotal(r.items, r.org).total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* MODAL FORM RESERVASI */}
      {showResModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 z-50 overflow-y-auto">
          <form onSubmit={handleSaveRes} className="bg-white rounded-2xl max-w-5xl w-full p-5 my-4 shadow-xl">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="font-bold text-lg text-red-700">{resForm.id ? 'Edit Reservasi' : 'Reservasi Baru'}</h3>
              <button type="button" onClick={() => setShowResModal(false)}><X className="w-5 h-5" /></button>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* Kiri: Data Customer & Ringkasan Pesanan */}
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-stone-600">Nama Customer *</label>
                  <input required value={resForm.nama} onChange={(e) => setResForm({ ...resForm, nama: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-xs font-semibold text-stone-600">Tanggal *</label>
                    <input type="date" required value={resForm.tgl} onChange={(e) => setResForm({ ...resForm, tgl: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600">Waktu</label>
                    <input type="time" value={resForm.jam} onChange={(e) => setResForm({ ...resForm, jam: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600">Jumlah Orang</label>
                    <input type="number" min="1" value={resForm.org} onChange={(e) => setResForm({ ...resForm, org: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600">Tempat Duduk</label>
                    <input placeholder="Indoor / Outdoor / Meeting Room" value={resForm.spot} onChange={(e) => setResForm({ ...resForm, spot: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600">No HP</label>
                    <input value={resForm.hp} onChange={(e) => setResForm({ ...resForm, hp: e.target.value })} placeholder="0812..." className="w-full border rounded-lg px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600">Payment & Status</label>
                    <div className="grid grid-cols-2 gap-1">
                      <select value={resForm.pay} onChange={(e) => setResForm({ ...resForm, pay: e.target.value })} className="border rounded-lg px-2 py-2 text-xs">
                        {PAY_METHODS.map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                      <select value={resForm.payment_status} onChange={(e) => setResForm({ ...resForm, payment_status: e.target.value })} className="border rounded-lg px-2 py-2 text-xs">
                        {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="border-t pt-3">
                  <p className="text-xs font-bold text-stone-700 mb-2">Pesanan (Harga item bisa diubah untuk promo)</p>
                  {resForm.items.length === 0 ? (
                    <p className="text-xs text-stone-400 italic py-2">Belum ada pesanan. Klik menu di sebelah kanan.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                      {resForm.items.map((it, idx) => (
                        <div key={idx} className="grid grid-cols-[1fr_85px_78px_24px] gap-1.5 items-center bg-amber-50/60 px-2 py-1.5 rounded text-xs">
                          <span className="font-medium truncate" title={it.n}>{it.n}</span>
                          <input
                            type="number"
                            value={it.p}
                            onChange={(e) => updateItemPrice(idx, e.target.value)}
                            className="border rounded px-1.5 py-1 text-right bg-white"
                          />
                          <div className="flex items-center justify-center gap-1">
                            <button type="button" onClick={() => updateItemQty(idx, -1)} className="px-2 py-0.5 bg-yellow-300 rounded font-bold">-</button>
                            <span className="w-4 text-center font-bold">{it.qty}</span>
                            <button type="button" onClick={() => updateItemQty(idx, 1)} className="px-2 py-0.5 bg-yellow-300 rounded font-bold">+</button>
                          </div>
                          <button type="button" onClick={() => updateItemQty(idx, -it.qty)} className="text-red-600 font-bold">X</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Subtotal, PPN 10%, Total & Min Order */}
                <div className="border-t border-dashed pt-2.5 text-sm space-y-1">
                  <div className="flex justify-between"><span>Subtotal</span><span>{formatRp(formSummary.sub)}</span></div>
                  <div className="flex justify-between"><span>PPN 10%</span><span>{formatRp(formSummary.ppn)}</span></div>
                  <div className="flex justify-between font-bold text-base text-red-700"><span>Total</span><span>{formatRp(formSummary.total)}</span></div>
                  <div className={`text-xs p-2 rounded-lg mt-1 ${formSummary.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                    Minimum order {formatRp(formSummary.min)} ({resForm.org || 0} orang x Rp50.000):{' '}
                    <strong>{formSummary.ok ? 'terpenuhi' : `kurang ${formatRp(formSummary.min - formSummary.sub)}`}</strong>
                  </div>
                </div>
              </div>

              {/* Kanan: Pilih Menu (Klik untuk menambah) */}
              <div className="border-t lg:border-t-0 lg:border-l lg:pl-5 pt-3 lg:pt-0 flex flex-col">
                <p className="text-xs font-bold text-stone-700 mb-2">Pilih Menu (klik untuk menambah)</p>
                <input
                  type="text"
                  placeholder="Cari menu..."
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  className="w-full border rounded-lg px-3 py-1.5 text-sm mb-2"
                />
                <div className="flex gap-1.5 flex-wrap mb-2.5 max-h-20 overflow-y-auto">
                  {categories.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setMenuCat(c)}
                      className={`px-2.5 py-1 rounded-md text-xs border ${
                        menuCat === c ? 'bg-red-700 text-white border-red-700' : 'bg-amber-50/70 text-stone-700 border-amber-200'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-72 overflow-y-auto pr-1">
                  {filteredModalMenus.map((m) => (
                    <button
                      type="button"
                      key={m.id}
                      onClick={() => handleClickMenuCard(m)}
                      className="text-left p-2 rounded-lg border border-amber-200 bg-amber-50/40 hover:bg-amber-100/70 transition"
                    >
                      <div className="text-xs font-medium text-stone-800 line-clamp-2">{m.n}</div>
                      <div className="text-xs font-bold text-red-700 mt-0.5">
                        {formatRp(m.p)}
                        {Array.isArray(m.o) && m.o.length > 0 && <span className="text-[10px] text-stone-500 font-normal"> | pilihan</span>}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 mt-4 border-t">
              <button type="button" onClick={() => setShowResModal(false)} className="px-4 py-2 border rounded-lg text-sm">Batal</button>
              <button type="submit" disabled={saving} className="px-5 py-2 bg-red-700 hover:bg-red-800 text-white rounded-lg text-sm font-semibold">
                {saving ? 'Menyimpan ke Sheets...' : 'Simpan Reservasi'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* POP-UP PILIHAN VARIAN MENU */}
      {optModalMenu && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-xl p-5 max-w-xs w-full space-y-2.5 shadow-xl">
            <h4 className="font-bold text-stone-800">Pilihan untuk {optModalMenu.n}</h4>
            {optModalMenu.o.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  addOrderItem(`${optModalMenu.n} (${opt})`, optModalMenu.p);
                  setOptModalMenu(null);
                }}
                className="w-full py-2 bg-red-700 hover:bg-red-800 text-white rounded-lg text-sm font-medium"
              >
                {opt}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setOptModalMenu(null)}
              className="w-full py-2 bg-yellow-300 text-stone-900 rounded-lg text-sm font-medium"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {/* MODAL FORM MENU */}
      {showMenuModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleSaveMenu} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-lg">{menuForm.id ? 'Edit Menu' : 'Tambah Menu Baru'}</h3>
              <button type="button" onClick={() => setShowMenuModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold">Nama Menu *</label>
                <input required value={menuForm.n} onChange={(e) => setMenuForm({ ...menuForm, n: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs font-semibold">Harga (Rp) *</label>
                <input type="number" required value={menuForm.p} onChange={(e) => setMenuForm({ ...menuForm, p: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs font-semibold">Kategori</label>
                <input list="cat-list" value={menuForm.c} onChange={(e) => setMenuForm({ ...menuForm, c: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-sm" />
                <datalist id="cat-list">
                  {categories.filter((c) => c !== 'Semua').map((c) => <option key={c} value={c} />)}
                </datalist>
              </div>
              <div>
                <label className="text-xs font-semibold">Pilihan / Opsi (pisahkan dengan /)</label>
                <input value={menuForm.o} onChange={(e) => setMenuForm({ ...menuForm, o: e.target.value })} placeholder="Nasi putih / Daun jeruk" className="w-full border rounded-lg px-3 py-2 text-sm" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t">
              <button type="button" onClick={() => setShowMenuModal(false)} className="px-4 py-2 border rounded-lg text-sm">Batal</button>
              <button type="submit" disabled={saving} className="px-4 py-2 bg-red-700 text-white rounded-lg text-sm font-semibold">
                {saving ? 'Menyimpan...' : 'Simpan Menu'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL INVOICE */}
      {invoiceData && (() => {
        const t = hitungTotal(invoiceData.items, invoiceData.org);
        return (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 print:static print:bg-white print:p-0">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl print:shadow-none print:max-w-full">
              <div className="text-center border-b pb-4 mb-4">
                <h2 className="text-xl font-bold text-red-700">CALE CAFE MALANG</h2>
                <p className="text-xs text-stone-500">Bukti Reservasi & Pre-Order</p>
              </div>
              <div className="text-sm space-y-1.5 mb-4">
                <div className="flex justify-between"><span className="text-stone-500">No. Booking:</span><span className="font-mono">#{invoiceData.id}</span></div>
                <div className="flex justify-between"><span className="text-stone-500">Nama Tamu:</span><span className="font-semibold">{invoiceData.nama}</span></div>
                <div className="flex justify-between"><span className="text-stone-500">Jadwal:</span><span>{formatTanggal(invoiceData.tgl)} | {formatJam(invoiceData.jam)} WIB</span></div>
                <div className="flex justify-between"><span className="text-stone-500">Area / Pax:</span><span>{invoiceData.spot || '-'} ({invoiceData.org} Org)</span></div>
                <div className="flex justify-between"><span className="text-stone-500">Status:</span><span className="font-bold">{invoiceData.payment_status} ({invoiceData.pay})</span></div>
              </div>
              <div className="border-t border-b py-3 my-3 space-y-1.5 text-sm">
                {(invoiceData.items || []).length === 0 ? (
                  <p className="text-stone-400 text-xs italic">Tidak ada pre-order menu</p>
                ) : (
                  invoiceData.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>{it.n} x{it.qty}</span>
                      <span>{formatRp(it.p * it.qty)}</span>
                    </div>
                  ))
                )}
              </div>
              <div className="space-y-1 text-sm mb-6">
                <div className="flex justify-between"><span>Subtotal</span><span>{formatRp(t.sub)}</span></div>
                <div className="flex justify-between"><span>PPN 10%</span><span>{formatRp(t.ppn)}</span></div>
                <div className="flex justify-between font-bold text-base text-red-700 pt-1 border-t">
                  <span>TOTAL</span>
                  <span>{formatRp(t.total)}</span>
                </div>
              </div>
              <div className="flex gap-2 print:hidden">
                <button onClick={() => setInvoiceData(null)} className="flex-1 py-2 border rounded-lg text-sm">Tutup</button>
                <button onClick={() => window.print()} className="flex-1 py-2 bg-red-700 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5">
                  <Printer className="w-4 h-4" /> Cetak / Simpan PDF
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}