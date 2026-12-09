import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar, RefreshCw, LogOut, Utensils, FileText
} from 'lucide-react';
import {
  formatRp,
  formatTanggal,
  formatJam,
  toInputDate,
  getTodayDateStr,
  hitungTotal,
  getVisitStatus,
} from './utils/formatters';
import ReservationFilters from './components/ReservationFilters';
import ReservationCard from './components/ReservationCard';
import ReservationModal from './components/ReservationModal';
import MenuTab from './components/MenuTab';
import ReportTab from './components/ReportTab';
import InvoiceModal from './components/InvoiceModal';
import {
  MODE,
  sumberLabel,
  login,
  logout,
  sesiAktif,
  fetchData as ambilData,
  simpanReservasi,
  ubahStatusBayar,
  ubahStatusKunjungan,
  hapusReservasi,
  simpanMenu,
  hapusMenu,
} from './utils/db';

/* Design direction: Cale Cafe brand identity - merah red-700 (alert/required), krem amber-50 (surface), kuning yellow-300 (accent/highlight), hijau emerald-600 (status lunas/WA). All colors have defined purpose per brand guidelines. */
/* Sumber data dipilih dari env: Supabase bila VITE_SUPABASE_URL dan
   VITE_SUPABASE_ANON_KEY terisi, selain itu Google Sheets.
   URL Sheets dipindah ke utils/db.js agar App.jsx tidak perlu diubah lagi. */

export default function App() {
  const [isAuth, setIsAuth] = useState(false);
  const [user, setUser] = useState(null);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [loginErr, setLoginErr] = useState('');

  const [tab, setTab] = useState('reservasi');
  const [reservations, setReservations] = useState([]);
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  // Filter & Search
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [filterVisitStatus, setFilterVisitStatus] = useState('Semua');
  const [filterDate, setFilterDate] = useState('');

  // Modal Form Reservasi
  const [showResModal, setShowResModal] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');
  const [menuCat, setMenuCat] = useState('Semua');
  const [optModalMenu, setOptModalMenu] = useState(null);
  const [resForm, setResForm] = useState({
    id: '', nama: '', tgl: '', jam: '19:00', org: 1, spot: '',
    hp: '', pay: '-', payment_status: 'Belum Bayar', visit_status: 'Aktif', pembulatan: 0, items: []
  });

  // Modal Form Menu
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [menuForm, setMenuForm] = useState({ id: '', n: '', p: '', c: 'Makanan - Chicken', o: '' });

  // Modal Invoice Preview
  const [invoiceData, setInvoiceData] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await ambilData();
      setReservations(data.reservations);
      setMenus(data.menus);
    } catch (err) {
      alert('Gagal mengambil data dari ' + sumberLabel + ': ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Cek sesi login saat aplikasi dibuka (Supabase menyimpan session di storage).
  useEffect(() => {
    (async () => {
      const s = await sesiAktif();
      if (s) {
        setUser(s);
        setIsAuth(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (isAuth) fetchData();
  }, [isAuth]);

  // Bungkus satu operasi tulis: manages status saving, muat ulang data, tampilkan error.
  const jalankan = async (aksi) => {
    setSaving(true);
    try {
      await aksi();
      await fetchData();
      return true;
    } catch (err) {
      alert('Terjadi kesalahan: ' + err.message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const user = await login(loginForm.username, loginForm.password);
      if (MODE === 'sheets') localStorage.setItem('cale_auth', '1');
      setIsAuth(true);
      setLoginErr('');
      setUser(user.username);
    } catch (err) {
      setLoginErr(err.message || 'Username atau password salah');
    }
  };

  const handleLogout = async () => {
    await logout();
    localStorage.removeItem('cale_auth');
    setIsAuth(false);
    setUser(null);
  };

  // --- CRUD Reservasi ---
  const openNewRes = () => {
    const today = getTodayDateStr();
    setMenuSearch('');
    setMenuCat('Semua');
    setResForm({
      id: '', nama: '', tgl: today, jam: '19:00', org: 1, spot: '',
      hp: '', pay: '-', payment_status: 'Belum Bayar', visit_status: 'Aktif', pembulatan: 0, items: []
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
      visit_status: getVisitStatus(r),
      pembulatan: Number(r.pembulatan) || 0,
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
    const ok = await jalankan(() => simpanReservasi(resForm));
    if (ok) setShowResModal(false);
  };

  const handleQuickStatus = async (id, payment_status) => {
    await jalankan(() => ubahStatusBayar(id, payment_status));
  };

  const handleQuickVisitStatus = async (id, visit_status) => {
    await jalankan(() => ubahStatusKunjungan(id, visit_status));
  };

  const handleDeleteRes = async (id, nama) => {
    if (!window.confirm(`Hapus reservasi atas nama ${nama}?`)) return;
    await jalankan(() => hapusReservasi(id));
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
    const ok = await jalankan(() =>
      simpanMenu({
        id: menuForm.id,
        n: menuForm.n,
        p: Number(menuForm.p),
        c: menuForm.c,
        o: opts,
      })
    );
    if (ok) setShowMenuModal(false);
  };

  const handleDeleteMenu = async (id, name) => {
    if (!window.confirm(`Hapus menu "${name}"?`)) return;
    await jalankan(() => hapusMenu(id));
  };

  // --- Salin Teks WhatsApp ke Clipboard ---
  const copyWhatsAppText = (r) => {
    const t = hitungTotal(r.items, r.org, r.pembulatan);
    const itemLines =
      r.items && r.items.length > 0
        ? r.items.map((i) => `- ${i.n} x${i.qty} = ${formatRp(i.p * i.qty)}`).join('\n')
        : '- Belum ada pesanan';
    const roundingLine = t.rounding !== 0 ? `\nPembulatan: ${t.rounding > 0 ? '+' : ''}${formatRp(t.rounding)}` : '';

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
PPN 10%: ${formatRp(t.ppn)}${roundingLine}
Total: ${formatRp(t.total)}

Transfer bisa Ke rek BCA 
4390729176 (an tamara nadya wijaya)

Harap mengirim bukti transfer dengan menyebutkan nama rekening yang bersangkutan 
Terimakasih ??????`;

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
    const headers = [
      'ID', 'Nama', 'Tanggal', 'Jam', 'Tamu', 'Spot', 'No HP',
      'Payment', 'Status Bayar', 'Status Kunjungan', 'Subtotal', 'PPN 10%', 'Pembulatan', 'Total'
    ];
    const rows = filteredReservations.map((r) => {
      const t = hitungTotal(r.items, r.org, r.pembulatan);
      return [
        r.id, `"${r.nama}"`, toInputDate(r.tgl), formatJam(r.jam), r.org,
        `"${r.spot}"`, `"'${r.hp}"`, r.pay, r.payment_status, getVisitStatus(r),
        t.sub, t.ppn, t.rounding, t.total
      ];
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

  const visitCounts = useMemo(() => {
    const counts = { Semua: reservations.length, Aktif: 0, Selesai: 0, Batal: 0 };
    reservations.forEach((r) => {
      const vs = getVisitStatus(r);
      counts[vs] = (counts[vs] || 0) + 1;
    });
    return counts;
  }, [reservations]);

  const filteredReservations = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = search.replace(/\D/g, '').replace(/^62/, '0');
    return reservations.filter((r) => {
      const hpRaw = String(r.hp || '').toLowerCase();
      const hpDigits = String(r.hp || '').replace(/\D/g, '').replace(/^62/, '0');
      const hpNormalized = hpDigits.startsWith('8') ? '0' + hpDigits : hpDigits;
      const matchSearch =
        !q ||
        String(r.nama || '').toLowerCase().includes(q) ||
        hpRaw.includes(q) ||
        (qDigits.length > 0 && hpNormalized.includes(qDigits)) ||
        String(r.spot || '').toLowerCase().includes(q);
      const matchStatus = filterStatus === 'Semua' || r.payment_status === filterStatus;
      const matchVisit = filterVisitStatus === 'Semua' || getVisitStatus(r) === filterVisitStatus;
      const matchDate = !filterDate || toInputDate(r.tgl) === filterDate;
      return matchSearch && matchStatus && matchVisit && matchDate;
    });
  }, [reservations, search, filterStatus, filterVisitStatus, filterDate]);

  const stats = useMemo(() => {
    const totalOmzet = filteredReservations.reduce((acc, r) => acc + hitungTotal(r.items, r.org, r.pembulatan).total, 0);
    const lunasCount = filteredReservations.filter((r) => r.payment_status === 'Lunas').length;
    const selesaiCount = filteredReservations.filter((r) => getVisitStatus(r) === 'Selesai').length;
    const totalTamu = filteredReservations.reduce((acc, r) => acc + (Number(r.org) || 0), 0);
    return { totalOmzet, lunasCount, selesaiCount, totalTamu };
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
              <label className="block text-xs font-semibold text-stone-600 uppercase mb-1">
                {MODE === 'supabase' ? 'Email' : 'Username'}
              </label>
              <input
                type={MODE === 'supabase' ? 'email' : 'text'}
                required
                autoComplete={MODE === 'supabase' ? 'email' : 'username'}
                value={loginForm.username}
                onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-600 outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                placeholder={MODE === 'supabase' ? 'admin@calecafe.com' : 'admin'}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 uppercase mb-1">Password</label>
              <input
                type="password"
                required
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-600 outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                placeholder="••••••••"
              />
            </div>
            <button type="submit" className="w-full bg-red-700 hover:bg-red-800 text-white font-semibold py-2.5 rounded-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600">
              Masuk Dashboard
            </button>
          </div>
        </form>
      </div>
    );
  }

  const formSummary = hitungTotal(resForm.items, resForm.org, resForm.pembulatan);

  return (
    <div className="min-h-screen bg-amber-50/40 text-stone-800">
      <header className="bg-red-700 text-white sticky top-0 z-20 shadow print:hidden">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold tracking-wide">RESERVASI CALE 2026</h1>
            <p className="text-xs text-red-100">Terhubung ke {sumberLabel} ({menus.length} Menu){user ? " - " + user : ""}</p>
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
              title={`Sinkronkan ulang dari ${sumberLabel}`}
              className="p-2 text-white hover:bg-red-800 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button onClick={handleLogout} className="p-2 text-red-100 hover:bg-red-800 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600" title="Keluar">
              <LogOut className="w-4 h-4" />
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 space-y-5 print:hidden">
        {tab === 'reservasi' && (
          <>
            <ReservationFilters
              search={search}
              setSearch={setSearch}
              filterStatus={filterStatus}
              setFilterStatus={setFilterStatus}
              filterDate={filterDate}
              setFilterDate={setFilterDate}
              filterVisitStatus={filterVisitStatus}
              setFilterVisitStatus={setFilterVisitStatus}
              visitCounts={visitCounts}
              onOpenNewRes={openNewRes}
            />

            {loading && reservations.length === 0 ? (
              <div className="text-center py-12 text-stone-500">
                Memuat data dari {sumberLabel}...
              </div>
            ) : filteredReservations.length === 0 ? (
              <div className="bg-white rounded-xl border border-amber-200 p-10 text-center text-stone-500">
                Belum ada reservasi yang sesuai.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredReservations.map((r) => (
                  <ReservationCard
                    key={r.id}
                    r={r}
                    saving={saving}
                    isCopied={copiedId === r.id}
                    onQuickPaymentStatus={handleQuickStatus}
                    onQuickVisitStatus={handleQuickVisitStatus}
                    onCopyWA={copyWhatsAppText}
                    onOpenInvoice={setInvoiceData}
                    onEdit={openEditRes}
                    onDelete={handleDeleteRes}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'menu' && (
          <MenuTab
            menus={menus}
            categories={categories}
            showMenuModal={showMenuModal}
            setShowMenuModal={setShowMenuModal}
            menuForm={menuForm}
            setMenuForm={setMenuForm}
            saving={saving}
            openNewMenu={openNewMenu}
            openEditMenu={openEditMenu}
            handleSaveMenu={handleSaveMenu}
            handleDeleteMenu={handleDeleteMenu}
          />
        )}

        {tab === 'laporan' && (
          <ReportTab
            filteredReservations={filteredReservations}
            stats={stats}
            onExportCSV={exportCSV}
          />
        )}
      </main>

      <ReservationModal
        show={showResModal}
        onClose={() => setShowResModal(false)}
        resForm={resForm}
        setResForm={setResForm}
        formSummary={formSummary}
        saving={saving}
        onSave={handleSaveRes}
        menuSearch={menuSearch}
        setMenuSearch={setMenuSearch}
        menuCat={menuCat}
        setMenuCat={setMenuCat}
        categories={categories}
        filteredModalMenus={filteredModalMenus}
        onClickMenuCard={handleClickMenuCard}
        updateItemQty={updateItemQty}
        updateItemPrice={updateItemPrice}
        optModalMenu={optModalMenu}
        setOptModalMenu={setOptModalMenu}
        addOrderItem={addOrderItem}
      />

      <InvoiceModal invoiceData={invoiceData} onClose={() => setInvoiceData(null)} />
    </div>
  );
}
