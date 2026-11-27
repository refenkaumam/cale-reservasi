import React, { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
const MIN_ORDER_PER_PAX = 50000;
const PPN_RATE = 0.10;

const rp = (n) => 'Rp' + Math.round(n || 0).toLocaleString('id-ID');

const formatHari = (d) => {
  if (!d) return '-';
  return new Date(d + 'T00:00:00').toLocaleDateString('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatInvoiceNo = (r) => {
  const cleanDate = (r.tgl || '20260101').replace(/-/g, '');
  const padId = String(r.id || 1).padStart(3, '0');
  return `INV/CALE/${cleanDate}/${padId}`;
};

const calcTotal = (items, org) => {
  const sub = items.reduce((a, b) => a + (Number(b.p) || 0) * (Number(b.q) || 0), 0);
  const min = MIN_ORDER_PER_PAX * (Number(org) || 0);
  const pp = sub * PPN_RATE;
  return { sub, min, pp, total: sub + pp, ok: sub >= min };
};

const getPaymentBadgeStyle = (status) => {
  if (status === 'Lunas') {
    return 'bg-[#2e7d32]/15 text-[#2e7d32] border-[#2e7d32]/30';
  }
  if (status === 'DP') {
    return 'bg-amber-500/20 text-amber-800 border-amber-500/40';
  }
  return 'bg-[#c62828]/15 text-[#c62828] border-[#c62828]/30';
};

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('cale_token') || '');
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');

  const [menus, setMenus] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(false);

  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({
    nama: '',
    tgl: '',
    jam: '',
    org: 1,
    spot: '',
    hp: '',
    pay: '-',
    payment_status: 'Belum Bayar',
  });
  const [items, setItems] = useState([]);
  const [formError, setFormError] = useState('');

  const [searchMenu, setSearchMenu] = useState('');
  const [activeCat, setActiveCat] = useState('Semua');
  const [optionModalMenu, setOptionModalMenu] = useState(null);
  const [showMenuMgr, setShowMenuMgr] = useState(false);
  const [newMenu, setNewMenu] = useState({ n: '', p: '', c: '', o: '' });

  // Filters & Modals
  const [filterDate, setFilterDate] = useState('');
  const [filterPayStatus, setFilterPayStatus] = useState('Semua');
  const [copiedId, setCopiedId] = useState(null);
  const [showExportPreview, setShowExportPreview] = useState(false);
  const [invoiceReservation, setInvoiceReservation] = useState(null);

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  });

  const handleLogout = () => {
    localStorage.removeItem('cale_token');
    setToken('');
  };

  const fetchAllData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [resMenu, resList] = await Promise.all([
        fetch(`${API_URL}/menus`, { headers: authHeaders() }),
        fetch(`${API_URL}/reservations`, { headers: authHeaders() }),
      ]);
      if (resMenu.status === 401 || resList.status === 401) {
        handleLogout();
        return;
      }
      const mData = await resMenu.json();
      const rData = await resList.json();
      setMenus(Array.isArray(mData) ? mData : []);
      setReservations(Array.isArray(rData) ? rData : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchAllData();
  }, [token]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'Login gagal');
        return;
      }
      localStorage.setItem('cale_token', data.token);
      setToken(data.token);
    } catch {
      setLoginError('Gagal terhubung ke server');
    }
  };

  const categories = useMemo(() => {
    const cats = [];
    menus.forEach((m) => {
      if (!cats.includes(m.c)) cats.push(m.c);
    });
    return cats;
  }, [menus]);

  const filteredMenus = useMemo(() => {
    const q = searchMenu.toLowerCase();
    return menus.filter(
      (m) => (activeCat === 'Semua' || m.c === activeCat) && (!q || m.n.toLowerCase().includes(q))
    );
  }, [menus, activeCat, searchMenu]);

  const addItem = (name, price) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.n === name);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], q: copy[idx].q + 1 };
        return copy;
      }
      return [...prev, { n: name, p: price, q: 1 }];
    });
  };

  const handleMenuClick = (m) => {
    const opts = Array.isArray(m.o) ? m.o : [];
    if (opts.length > 0) {
      setOptionModalMenu(m);
    } else {
      addItem(m.n, m.p);
    }
  };

  const updateItemPrice = (idx, val) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, p: Number(val) || 0 } : it)));
  };

  const updateItemQty = (idx, delta) => {
    setItems((prev) =>
      prev
        .map((it, i) => (i === idx ? { ...it, q: it.q + delta } : it))
        .filter((it) => it.q > 0)
    );
  };

  const removeItem = (idx) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const resetForm = () => {
    setEditId(null);
    setFormError('');
    setForm({
      nama: '',
      tgl: '',
      jam: '',
      org: 1,
      spot: '',
      hp: '',
      pay: '-',
      payment_status: 'Belum Bayar',
    });
    setItems([]);
  };

  const saveReservation = async () => {
    setFormError('');
    if (!form.nama.trim() || !form.tgl) {
      setFormError('Nama customer dan tanggal wajib diisi.');
      return;
    }
    const payload = {
      ...form,
      nama: form.nama.trim(),
      org: Number(form.org) || 1,
      payment_status: form.payment_status || 'Belum Bayar',
      items: items.map((i) => ({ n: i.n, p: Number(i.p) || 0, q: Number(i.q) || 1 })),
    };

    const url = editId ? `${API_URL}/reservations/${editId}` : `${API_URL}/reservations`;
    const method = editId ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Gagal menyimpan reservasi');
        return;
      }
      resetForm();
      fetchAllData();
    } catch {
      setFormError('Terjadi kesalahan jaringan');
    }
  };

  const quickUpdatePaymentStatus = async (r, nextStatus) => {
    setReservations((prev) =>
      prev.map((item) => (item.id === r.id ? { ...item, payment_status: nextStatus } : item))
    );
    if (invoiceReservation && invoiceReservation.id === r.id) {
      setInvoiceReservation((prev) => ({ ...prev, payment_status: nextStatus }));
    }
    await fetch(`${API_URL}/reservations/${r.id}/payment-status`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ payment_status: nextStatus }),
    });
  };

  const deleteReservation = async (r) => {
    if (!window.confirm(`Hapus reservasi ${r.nama}?`)) return;
    await fetch(`${API_URL}/reservations/${r.id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    fetchAllData();
  };

  const updateMenuField = async (menuObj, field, value) => {
    const updated = { ...menuObj, [field]: value };
    setMenus((prev) => prev.map((m) => (m.id === menuObj.id ? updated : m)));
    await fetch(`${API_URL}/menus/${menuObj.id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(updated),
    });
  };

  const addNewMenu = async () => {
    if (!newMenu.n.trim()) return;
    const payload = {
      n: newMenu.n.trim(),
      p: Number(newMenu.p) || 0,
      c: newMenu.c.trim() || 'Lainnya',
      o: newMenu.o
        .split('/')
        .map((s) => s.trim())
        .filter(Boolean),
    };
    const res = await fetch(`${API_URL}/menus`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setNewMenu({ n: '', p: '', c: '', o: '' });
      fetchAllData();
    }
  };

  const deleteMenu = async (m) => {
    if (!window.confirm(`Hapus ${m.n} dari menu?`)) return;
    await fetch(`${API_URL}/menus/${m.id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    fetchAllData();
  };

  const resetMenusToSeed = async () => {
    if (!window.confirm('Semua perubahan menu dan harga akan dikembalikan ke daftar awal. Lanjut?')) return;
    await fetch(`${API_URL}/menus/reset`, {
      method: 'POST',
      headers: authHeaders(),
    });
    fetchAllData();
  };

  const buildWhatsAppText = (r) => {
    const rItems = r.items || [];
    const t = calcTotal(rItems, r.org);
    const pStatus = r.payment_status || 'Belum Bayar';
    return (
      `*INVOICE RESERVASI CALE CAFE*\n` +
      `No: ${formatInvoiceNo(r)}\n` +
      `Nama: ${r.nama}\n` +
      `Tanggal: ${formatHari(r.tgl)}\n` +
      `Waktu: ${r.jam || '-'} WIB\n` +
      `Jumlah: ${r.org} orang\n` +
      `Tempat: ${r.spot || '-'}\n` +
      `Status Pembayaran: *${pStatus}*${r.pay && r.pay !== '-' ? ` (${r.pay})` : ''}\n\n` +
      `*Rincian Pesanan:*\n` +
      rItems.map((i) => `- ${i.n} x${i.q} = ${rp(i.p * i.q)}`).join('\n') +
      `\n\nSubtotal: ${rp(t.sub)}\nPPN 10%: ${rp(t.pp)}\n*Total Tagihan: ${rp(t.total)}*`
    );
  };

  const copyWA = (r) => {
    const text = buildWhatsAppText(r);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        setCopiedId(r.id);
        setTimeout(() => setCopiedId(null), 2000);
      });
    } else {
      window.prompt('Salin teks:', text);
    }
  };

  const visibleReservations = useMemo(() => {
    return reservations.filter((r) => {
      const matchDate = !filterDate || r.tgl === filterDate;
      const status = r.payment_status || 'Belum Bayar';
      const matchPay = filterPayStatus === 'Semua' || status === filterPayStatus;
      return matchDate && matchPay;
    });
  }, [reservations, filterDate, filterPayStatus]);

  const exportTotals = useMemo(() => {
    return visibleReservations.reduce(
      (acc, r) => {
        const t = calcTotal(r.items || [], r.org);
        const st = r.payment_status || 'Belum Bayar';
        acc.pax += Number(r.org) || 0;
        acc.sub += t.sub;
        acc.pp += t.pp;
        acc.total += t.total;
        if (st === 'Lunas') acc.lunasCount += 1;
        else if (st === 'DP') acc.dpCount += 1;
        else acc.belumCount += 1;
        return acc;
      },
      { pax: 0, sub: 0, pp: 0, total: 0, lunasCount: 0, dpCount: 0, belumCount: 0 }
    );
  }, [visibleReservations]);

  // ==========================================
  // 1. EKSPOR EXCEL MULTI-SHEET & TERFORMAT RAPI
  // ==========================================
  const exportExcel = () => {
    const wb = XLSX.utils.book_new();

    // Sheet 1: Rekap Reservasi
    const summaryRows = [
      ['LAPORAN REKAP RESERVASI CALE CAFE'],
      [`Periode: ${filterDate ? formatHari(filterDate) : 'Semua Tanggal'} | Filter Pembayaran: ${filterPayStatus}`],
      [`Dicetak pada: ${new Date().toLocaleString('id-ID')}`],
      [],
      ['RINGKASAN EKSEKUTIF'],
      ['Total Reservasi', visibleReservations.length, 'Total Tamu (Pax)', exportTotals.pax],
      ['Status Lunas', exportTotals.lunasCount, 'Status DP', exportTotals.dpCount],
      ['Belum Bayar', exportTotals.belumCount, 'Grand Total Omzet', exportTotals.total],
      [],
      [
        'No',
        'No Invoice',
        'Tanggal',
        'Jam',
        'Nama Customer',
        'No HP',
        'Pax',
        'Area / Spot',
        'Metode Bayar',
        'Status Bayar',
        'Rincian Pesanan',
        'Subtotal (Rp)',
        'PPN 10% (Rp)',
        'Total Tagihan (Rp)',
        'Status Min. Order',
      ],
    ];

    visibleReservations.forEach((r, index) => {
      const t = calcTotal(r.items || [], r.org);
      summaryRows.push([
        index + 1,
        formatInvoiceNo(r),
        r.tgl,
        r.jam || '-',
        r.nama,
        r.hp || '-',
        Number(r.org) || 0,
        r.spot || '-',
        r.pay || '-',
        r.payment_status || 'Belum Bayar',
        (r.items || []).map((i) => `${i.n} (x${i.q})`).join(', ') || '-',
        Math.round(t.sub),
        Math.round(t.pp),
        Math.round(t.total),
        t.ok ? 'Terpenuhi' : `Kurang Rp${Math.round(t.min - t.sub).toLocaleString('id-ID')}`,
      ]);
    });

    // Baris Grand Total
    summaryRows.push([
      '',
      '',
      '',
      '',
      'GRAND TOTAL',
      '',
      exportTotals.pax,
      '',
      '',
      '',
      `${visibleReservations.length} Transaksi`,
      Math.round(exportTotals.sub),
      Math.round(exportTotals.pp),
      Math.round(exportTotals.total),
      '',
    ]);

    const ws1 = XLSX.utils.aoa_to_sheet(summaryRows);
    ws1['!cols'] = [
      { wch: 5 },  // No
      { wch: 22 }, // No Invoice
      { wch: 13 }, // Tanggal
      { wch: 8 },  // Jam
      { wch: 22 }, // Nama
      { wch: 15 }, // No HP
      { wch: 6 },  // Pax
      { wch: 18 }, // Area
      { wch: 13 }, // Metode
      { wch: 14 }, // Status Bayar
      { wch: 42 }, // Rincian Pesanan
      { wch: 16 }, // Subtotal
      { wch: 14 }, // PPN
      { wch: 18 }, // Total
      { wch: 20 }, // Min Order
    ];
    ws1['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 14 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 14 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: 14 } },
    ];
    XLSX.utils.book_append_sheet(wb, ws1, 'Rekap Reservasi');

    // Sheet 2: Rincian Menu Dipesan (Untuk Kitchen / Bar)
    const itemRows = [
      ['RINCIAN ITEM PESANAN RESERVASI CALE CAFE'],
      [`Periode: ${filterDate ? formatHari(filterDate) : 'Semua Tanggal'}`],
      [],
      ['Tanggal', 'Jam', 'Customer', 'Spot', 'Nama Menu', 'Qty', 'Harga Satuan (Rp)', 'Total Item (Rp)'],
    ];

    visibleReservations.forEach((r) => {
      (r.items || []).forEach((it) => {
        itemRows.push([
          r.tgl,
          r.jam || '-',
          r.nama,
          r.spot || '-',
          it.n,
          Number(it.q) || 0,
          Number(it.p) || 0,
          (Number(it.p) || 0) * (Number(it.q) || 0),
        ]);
      });
    });

    const ws2 = XLSX.utils.aoa_to_sheet(itemRows);
    ws2['!cols'] = [
      { wch: 13 },
      { wch: 8 },
      { wch: 22 },
      { wch: 18 },
      { wch: 30 },
      { wch: 7 },
      { wch: 18 },
      { wch: 18 },
    ];
    ws2['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } },
    ];
    XLSX.utils.book_append_sheet(wb, ws2, 'Rincian Menu Dipesan');

    XLSX.writeFile(wb, `Laporan_Reservasi_Cale_${filterDate || 'Semua'}.xlsx`);
  };

  // ==========================================
  // 2. EKSPOR PDF REKAP LAPORAN ESTETIK
  // ==========================================
  const exportPDF = () => {
    const doc = new jsPDF('landscape', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header Banner
    doc.setFillColor(198, 40, 40); // Crimson Cale
    doc.rect(0, 0, pageWidth, 26, 'F');

    doc.setFillColor(255, 235, 59); // Yellow Accent Bar
    doc.rect(0, 26, pageWidth, 2, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('CALE CAFE MALANG', 14, 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('Laporan Rekapitulasi Reservasi & Pre-Order', 14, 18);

    doc.setFontSize(9);
    doc.text(
      `Periode: ${filterDate ? formatHari(filterDate) : 'Semua Tanggal'}  |  Status: ${filterPayStatus}`,
      pageWidth - 14,
      11,
      { align: 'right' }
    );
    doc.text(`Dicetak: ${new Date().toLocaleString('id-ID')}`, pageWidth - 14, 18, {
      align: 'right',
    });

    // 4 Kartu Ringkasan KPI
    const cardY = 33;
    const cardH = 16;
    const gap = 4;
    const cardW = (pageWidth - 28 - gap * 3) / 4;

    const kpis = [
      {
        label: 'TOTAL RESERVASI & TAMU',
        val: `${visibleReservations.length} Reservasi (${exportTotals.pax} Pax)`,
        accent: [42, 33, 18],
      },
      {
        label: 'STATUS PEMBAYARAN',
        val: `${exportTotals.lunasCount} Lunas • ${exportTotals.dpCount} DP • ${exportTotals.belumCount} Belum`,
        accent: [46, 125, 50],
      },
      {
        label: 'SUBTOTAL + PPN 10%',
        val: `${rp(exportTotals.sub)} + ${rp(exportTotals.pp)}`,
        accent: [122, 106, 74],
      },
      {
        label: 'GRAND TOTAL OMZET',
        val: rp(exportTotals.total),
        accent: [198, 40, 40],
      },
    ];

    kpis.forEach((k, idx) => {
      const x = 14 + idx * (cardW + gap);
      doc.setFillColor(255, 248, 230);
      doc.setDrawColor(229, 214, 168);
      doc.roundedRect(x, cardY, cardW, cardH, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(122, 106, 74);
      doc.text(k.label, x + 3, cardY + 5.5);

      doc.setFontSize(9.5);
      doc.setTextColor(...k.accent);
      doc.text(k.val, x + 3, cardY + 12.5);
    });

    // Tabel Utama
    const body = visibleReservations.map((r, idx) => {
      const t = calcTotal(r.items || [], r.org);
      return [
        idx + 1,
        `${r.tgl}\n${r.jam || '-'} WIB`,
        `${r.nama}\n${r.hp || '-'}`,
        `${r.org} org`,
        r.spot || '-',
        `${r.payment_status || 'Belum Bayar'}\n(${r.pay || '-'})`,
        (r.items || []).map((i) => `• ${i.n} (x${i.q})`).join('\n') || '-',
        rp(t.sub),
        rp(t.pp),
        rp(t.total),
      ];
    });

    doc.autoTable({
      startY: 54,
      head: [
        [
          'No',
          'Jadwal',
          'Customer',
          'Pax',
          'Spot',
          'Pembayaran',
          'Rincian Pesanan',
          'Subtotal',
          'PPN 10%',
          'Total',
        ],
      ],
      body,
      foot: [
        [
          '',
          'TOTAL',
          `${visibleReservations.length} Reservasi`,
          `${exportTotals.pax} org`,
          '',
          '',
          '',
          rp(exportTotals.sub),
          rp(exportTotals.pp),
          rp(exportTotals.total),
        ],
      ],
      theme: 'grid',
      styles: {
        fontSize: 8,
        cellPadding: 2.5,
        textColor: [42, 33, 18],
        lineColor: [229, 214, 168],
        lineWidth: 0.2,
        valign: 'middle',
      },
      headStyles: {
        fillColor: [42, 33, 18],
        textColor: [255, 248, 230],
        fontStyle: 'bold',
        halign: 'center',
      },
      alternateRowStyles: {
        fillColor: [255, 252, 242],
      },
      footStyles: {
        fillColor: [255, 235, 59],
        textColor: [34, 34, 34],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 9 },
        1: { cellWidth: 24 },
        2: { cellWidth: 32 },
        3: { halign: 'center', cellWidth: 14 },
        4: { cellWidth: 24 },
        5: { halign: 'center', cellWidth: 25 },
        6: { cellWidth: 'auto' },
        7: { halign: 'right', cellWidth: 24 },
        8: { halign: 'right', cellWidth: 21 },
        9: { halign: 'right', cellWidth: 26, fontStyle: 'bold' },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 5) {
          const val = String(data.cell.raw || '');
          if (val.startsWith('Lunas')) data.cell.styles.textColor = [46, 125, 50];
          else if (val.startsWith('DP')) data.cell.styles.textColor = [180, 100, 0];
          else data.cell.styles.textColor = [198, 40, 40];
          data.cell.styles.fontStyle = 'bold';
        }
      },
    });

    // Footer Nomor Halaman
    const totalPages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(122, 106, 74);
      doc.text(
        `Cale Cafe Malang • Dokumen Rekap Internal • Halaman ${i} dari ${totalPages}`,
        pageWidth / 2,
        doc.internal.pageSize.getHeight() - 7,
        { align: 'center' }
      );
    }

    doc.save(`Laporan_Reservasi_Cale_${filterDate || 'Semua'}.pdf`);
  };

  // ==========================================
  // 3. EKSPOR PDF INVOICE INDIVIDUAL CUSTOMER
  // ==========================================
  const exportSingleInvoicePDF = (r) => {
    const doc = new jsPDF('portrait', 'mm', 'a5');
    const pageWidth = doc.internal.pageSize.getWidth();
    const t = calcTotal(r.items || [], r.org);
    const pStatus = r.payment_status || 'Belum Bayar';

    // Top Header
    doc.setFillColor(198, 40, 40);
    doc.rect(0, 0, pageWidth, 28, 'F');
    doc.setFillColor(255, 235, 59);
    doc.rect(0, 28, pageWidth, 2, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text('CALE CAFE', 12, 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text('Malang, Jawa Timur • Reservasi & Pre-Order', 12, 18);
    doc.text(formatInvoiceNo(r), 12, 23.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('INVOICE', pageWidth - 12, 13, { align: 'right' });

    // Badge Status Pembayaran di Header Kanan
    if (pStatus === 'Lunas') doc.setFillColor(46, 125, 50);
    else if (pStatus === 'DP') doc.setFillColor(245, 158, 11);
    else doc.setFillColor(42, 33, 18);

    doc.roundedRect(pageWidth - 40, 16.5, 28, 7, 1.5, 1.5, 'F');
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text(pStatus.toUpperCase(), pageWidth - 26, 21.2, { align: 'center' });

    // Box Info Customer & Acara
    doc.setFillColor(255, 248, 230);
    doc.setDrawColor(229, 214, 168);
    doc.roundedRect(12, 35, pageWidth - 24, 28, 2, 2, 'FD');

    doc.setFontSize(8);
    doc.setTextColor(122, 106, 74);
    doc.text('DITUJUKAN KEPADA:', 16, 41);
    doc.text('DETAIL RESERVASI:', pageWidth / 2 + 2, 41);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(42, 33, 18);
    doc.text(r.nama, 16, 46.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`No. HP: ${r.hp || '-'}`, 16, 51.5);
    doc.text(`Metode: ${r.pay || '-'}`, 16, 56.5);

    doc.text(`Tanggal: ${formatHari(r.tgl)}`, pageWidth / 2 + 2, 46.5);
    doc.text(`Waktu: ${r.jam || '-'} WIB (${r.org} Orang)`, pageWidth / 2 + 2, 51.5);
    doc.text(`Tempat: ${r.spot || '-'}`, pageWidth / 2 + 2, 56.5);

    // Tabel Menu
    const itemRows = (r.items || []).map((it, i) => [
      i + 1,
      it.n,
      it.q,
      rp(it.p),
      rp((Number(it.p) || 0) * (Number(it.q) || 0)),
    ]);

    doc.autoTable({
      startY: 68,
      margin: { left: 12, right: 12 },
      head: [['No', 'Menu Pesanan', 'Qty', 'Harga', 'Jumlah']],
      body: itemRows.length ? itemRows : [['-', 'Belum ada item pesanan', '-', '-', '-']],
      theme: 'grid',
      styles: {
        fontSize: 8,
        cellPadding: 2.2,
        textColor: [42, 33, 18],
        lineColor: [229, 214, 168],
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: [42, 33, 18],
        textColor: [255, 248, 230],
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: [255, 252, 242],
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 9 },
        1: { cellWidth: 'auto' },
        2: { halign: 'center', cellWidth: 11 },
        3: { halign: 'right', cellWidth: 22 },
        4: { halign: 'right', cellWidth: 25, fontStyle: 'bold' },
      },
    });

    // Ringkasan Total di Kanan Bawah
    const finalY = doc.lastAutoTable.finalY + 5;
    const boxX = pageWidth - 74;

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(122, 106, 74);
    doc.text('Subtotal', boxX, finalY + 4);
    doc.setTextColor(42, 33, 18);
    doc.text(rp(t.sub), pageWidth - 12, finalY + 4, { align: 'right' });

    doc.setTextColor(122, 106, 74);
    doc.text('PPN (10%)', boxX, finalY + 9.5);
    doc.setTextColor(42, 33, 18);
    doc.text(rp(t.pp), pageWidth - 12, finalY + 9.5, { align: 'right' });

    doc.setFillColor(198, 40, 40);
    doc.roundedRect(boxX - 2, finalY + 12.5, 64, 9, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(255, 255, 255);
    doc.text('TOTAL', boxX + 1, finalY + 18.2);
    doc.text(rp(t.total), pageWidth - 14, finalY + 18.2, { align: 'right' });

    // Catatan Minimum Order di Kiri Bawah
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(122, 106, 74);
    doc.text(`Minimum Order (${r.org} pax x Rp50.000):`, 12, finalY + 4);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(t.ok ? 46 : 198, t.ok ? 125 : 40, t.ok ? 50 : 40);
    doc.text(t.ok ? 'Terpenuhi' : `Kurang ${rp(t.min - t.sub)}`, 12, finalY + 8.5);

    // Footer Terima Kasih
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setDrawColor(229, 214, 168);
    doc.line(12, pageHeight - 16, pageWidth - 12, pageHeight - 16);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(122, 106, 74);
    doc.text(
      'Terima kasih telah melakukan reservasi di Cale Cafe. Sampai jumpa!',
      pageWidth / 2,
      pageHeight - 10,
      { align: 'center' }
    );

    doc.save(`Invoice_${r.nama.replace(/\s+/g, '_')}_${r.tgl}.pdf`);
  };

  // RENDER LOGIN SCREEN
  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#fff8e6]">
        <form
          onSubmit={handleLogin}
          className="bg-white border border-[#e5d6a8] rounded-xl p-6 w-full max-w-sm shadow-sm space-y-4"
        >
          <div className="bg-[#c62828] text-white text-center py-3 rounded-lg font-semibold tracking-wider">
            RESERVASI CALE 2026
          </div>
          <h2 className="text-base font-bold text-center">Login Admin</h2>
          {loginError && (
            <div className="p-2.5 rounded-md bg-red-100 text-[#c62828] text-xs">{loginError}</div>
          )}
          <div>
            <label className="block text-xs text-[#7a6a4a] mb-1">Username</label>
            <input
              type="text"
              required
              value={loginForm.username}
              onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
              className="w-full p-2 border border-[#e5d6a8] rounded-md bg-[#fff8e6] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#7a6a4a] mb-1">Password</label>
            <input
              type="password"
              required
              value={loginForm.password}
              onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              className="w-full p-2 border border-[#e5d6a8] rounded-md bg-[#fff8e6] text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-md bg-[#c62828] text-white font-medium text-sm hover:opacity-95"
          >
            Masuk
          </button>
        </form>
      </div>
    );
  }

  const summary = calcTotal(items, form.org);

  return (
    <div className="min-h-screen bg-[#fff8e6] text-[#2a2112] text-sm pb-10">
      <header className="bg-[#c62828] text-white px-4 py-3.5 flex items-center justify-between max-w-6xl mx-auto md:rounded-b-xl shadow-sm">
        <span className="font-semibold text-base tracking-wider">RESERVASI CALE 2026</span>
        <button
          onClick={handleLogout}
          className="bg-[#ffeb3b] text-[#222] text-xs font-medium px-3 py-1.5 rounded-md"
        >
          Keluar
        </button>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 p-3.5 max-w-6xl mx-auto">
        {/* KOLOM KIRI: FORM RESERVASI */}
        <section className="bg-white border border-[#e5d6a8] rounded-xl p-3.5">
          <h2 className="font-bold text-[15px] mb-2.5">
            {editId ? 'Edit Reservasi' : 'Reservasi Baru'}
          </h2>

          {formError && (
            <div className="mb-3 p-2.5 rounded-md bg-[#c62828]/15 text-[#c62828] text-xs font-medium">
              {formError}
            </div>
          )}

          <label className="block text-xs text-[#7a6a4a] mb-1">Nama customer</label>
          <input
            value={form.nama}
            onChange={(e) => setForm({ ...form, nama: e.target.value })}
            className="w-full p-2 border border-[#e5d6a8] rounded-md bg-[#fff8e6]"
          />

          <div className="grid grid-cols-2 gap-2 mt-2">
            <div>
              <label className="block text-xs text-[#7a6a4a] mb-1">Tanggal</label>
              <input
                type="date"
                value={form.tgl}
                onChange={(e) => setForm({ ...form, tgl: e.target.value })}
                className="w-full p-2 border border-[#e5d6a8] rounded-md bg-[#fff8e6]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#7a6a4a] mb-1">Waktu</label>
              <input
                type="time"
                value={form.jam}
                onChange={(e) => setForm({ ...form, jam: e.target.value })}
                className="w-full p-2 border border-[#e5d6a8] rounded-md bg-[#fff8e6]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#7a6a4a] mb-1">Jumlah orang</label>
              <input
                type="number"
                min="1"
                value={form.org}
                onChange={(e) => setForm({ ...form, org: e.target.value })}
                className="w-full p-2 border border-[#e5d6a8] rounded-md bg-[#fff8e6]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#7a6a4a] mb-1">Tempat duduk</label>
              <input
                placeholder="Indoor / Outdoor / Meeting Room"
                value={form.spot}
                onChange={(e) => setForm({ ...form, spot: e.target.value })}
                className="w-full p-2 border border-[#e5d6a8] rounded-md bg-[#fff8e6]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#7a6a4a] mb-1">No HP</label>
              <input
                inputMode="tel"
                value={form.hp}
                onChange={(e) => setForm({ ...form, hp: e.target.value })}
                className="w-full p-2 border border-[#e5d6a8] rounded-md bg-[#fff8e6]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#7a6a4a] mb-1">Metode Payment</label>
              <select
                value={form.pay}
                onChange={(e) => setForm({ ...form, pay: e.target.value })}
                className="w-full p-2 border border-[#e5d6a8] rounded-md bg-[#fff8e6]"
              >
                <option value="-">-</option>
                <option value="Cash">Cash</option>
                <option value="Transfer">Transfer</option>
                <option value="QRIS">QRIS</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-[#7a6a4a] mb-1">Status Pembayaran</label>
              <div className="grid grid-cols-3 gap-1.5">
                {['Belum Bayar', 'DP', 'Lunas'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setForm({ ...form, payment_status: st })}
                    className={`py-2 px-2.5 rounded-md text-xs font-medium border transition ${
                      form.payment_status === st
                        ? st === 'Lunas'
                          ? 'bg-[#2e7d32] text-white border-[#2e7d32]'
                          : st === 'DP'
                          ? 'bg-amber-500 text-white border-amber-500'
                          : 'bg-[#c62828] text-white border-[#c62828]'
                        : 'bg-[#fff8e6] text-[#2a2112] border-[#e5d6a8]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <h2 className="font-bold text-[15px] mt-4 mb-2">Pesanan</h2>
          <div className="space-y-1.5">
            {items.length === 0 ? (
              <div className="text-xs text-[#7a6a4a]">Belum ada pesanan. Klik menu di sebelah.</div>
            ) : (
              items.map((it, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-[1fr_84px_92px_26px] gap-1.5 items-center"
                >
                  <span className="truncate">{it.n}</span>
                  <input
                    type="number"
                    min="0"
                    value={it.p}
                    onChange={(e) => updateItemPrice(idx, e.target.value)}
                    className="w-full p-1.5 border border-[#e5d6a8] rounded-md bg-[#fff8e6] text-xs"
                  />
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateItemQty(idx, -1)}
                      className="px-2 py-0.5 rounded bg-[#ffeb3b] text-[#222] font-bold"
                    >
                      -
                    </button>
                    <b className="min-w-[18px] text-center">{it.q}</b>
                    <button
                      type="button"
                      onClick={() => updateItemQty(idx, 1)}
                      className="px-2 py-0.5 rounded bg-[#ffeb3b] text-[#222] font-bold"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    className="text-[#c62828] font-bold px-1"
                  >
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="mt-3 pt-2 border-t border-dashed border-[#e5d6a8] space-y-1">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{rp(summary.sub)}</span>
            </div>
            <div className="flex justify-between">
              <span>PPN 10%</span>
              <span>{rp(summary.pp)}</span>
            </div>
            <div className="flex justify-between font-bold text-base">
              <span>Total</span>
              <span>{rp(summary.total)}</span>
            </div>
            <div
              className={`p-2 rounded-md text-[13px] mt-1.5 ${
                summary.ok
                  ? 'bg-[#2e7d32]/15 text-[#2e7d32]'
                  : 'bg-[#c62828]/15 text-[#c62828]'
              }`}
            >
              Minimum order {rp(summary.min)} ({Number(form.org) || 0} orang x Rp50.000):{' '}
              {summary.ok ? 'terpenuhi' : `kurang ${rp(summary.min - summary.sub)}`}
            </div>
          </div>

          <div className="flex gap-2 mt-3">
            <button
              type="button"
              onClick={saveReservation}
              className="px-3 py-2 rounded-md bg-[#c62828] text-white font-medium"
            >
              Simpan reservasi
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-2 rounded-md bg-[#ffeb3b] text-[#222]"
            >
              Kosongkan form
            </button>
          </div>
        </section>

        {/* KOLOM KANAN: PILIH & KELOLA MENU */}
        <section className="bg-white border border-[#e5d6a8] rounded-xl p-3.5">
          <h2 className="font-bold text-[15px] mb-2">Pilih Menu (klik untuk menambah)</h2>
          <input
            placeholder="Cari menu..."
            value={searchMenu}
            onChange={(e) => setSearchMenu(e.target.value)}
            className="w-full p-2 border border-[#e5d6a8] rounded-md bg-[#fff8e6]"
          />

          <div className="flex gap-1.5 flex-wrap my-2">
            {['Semua', ...categories].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setActiveCat(c)}
                className={`px-2.5 py-1 rounded-md text-xs border ${
                  activeCat === c
                    ? 'bg-[#c62828] text-white border-[#c62828]'
                    : 'bg-[#fff8e6] text-[#2a2112] border-[#e5d6a8]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[420px] overflow-y-auto pr-1">
            {filteredMenus.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleMenuClick(m)}
                className="bg-[#fff8e6] text-[#2a2112] border border-[#e5d6a8] rounded-md p-2 text-left hover:border-[#c62828]"
              >
                <span className="block leading-snug">{m.n}</span>
                <small className="block text-[#c62828] font-semibold mt-0.5">
                  {rp(m.p)}
                  {Array.isArray(m.o) && m.o.length > 0 ? ' • ada pilihan' : ''}
                </small>
              </button>
            ))}
          </div>

          <div className="mt-3">
            <button
              type="button"
              onClick={() => setShowMenuMgr(!showMenuMgr)}
              className="px-3 py-1.5 rounded-md bg-[#ffeb3b] text-[#222] text-xs font-medium"
            >
              {showMenuMgr ? 'Tutup kelola menu' : 'Kelola menu dan harga'}
            </button>
          </div>

          {showMenuMgr && (
            <div className="mt-3 pt-3 border-t border-[#e5d6a8]">
              <div className="text-xs text-[#7a6a4a] mb-2">
                Ubah nama, harga (Rp), kategori, atau pilihan langsung di kolom. Otomatis tersimpan ke database.
              </div>
              <div className="max-h-[340px] overflow-y-auto space-y-1.5 pr-1">
                {menus.map((m) => (
                  <div
                    key={m.id}
                    className="grid grid-cols-[2fr_80px_1.2fr_1.4fr_24px] gap-1.5 items-center"
                  >
                    <input
                      defaultValue={m.n}
                      onBlur={(e) => e.target.value !== m.n && updateMenuField(m, 'n', e.target.value)}
                      className="p-1.5 border border-[#e5d6a8] rounded bg-[#fff8e6] text-xs"
                    />
                    <input
                      type="number"
                      defaultValue={m.p}
                      onBlur={(e) =>
                        Number(e.target.value) !== m.p &&
                        updateMenuField(m, 'p', Number(e.target.value) || 0)
                      }
                      className="p-1.5 border border-[#e5d6a8] rounded bg-[#fff8e6] text-xs"
                    />
                    <input
                      defaultValue={m.c}
                      onBlur={(e) => e.target.value !== m.c && updateMenuField(m, 'c', e.target.value)}
                      className="p-1.5 border border-[#e5d6a8] rounded bg-[#fff8e6] text-xs"
                    />
                    <input
                      defaultValue={(m.o || []).join(' / ')}
                      placeholder="Pilihan, pisah /"
                      onBlur={(e) => {
                        const arr = e.target.value
                          .split('/')
                          .map((s) => s.trim())
                          .filter(Boolean);
                        updateMenuField(m, 'o', arr);
                      }}
                      className="p-1.5 border border-[#e5d6a8] rounded bg-[#fff8e6] text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => deleteMenu(m)}
                      className="text-[#c62828] font-bold text-xs"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-[2fr_80px_1.2fr_1.4fr_24px] gap-1.5 mt-2.5">
                <input
                  placeholder="Menu baru"
                  value={newMenu.n}
                  onChange={(e) => setNewMenu({ ...newMenu, n: e.target.value })}
                  className="p-1.5 border border-[#e5d6a8] rounded bg-[#fff8e6] text-xs"
                />
                <input
                  type="number"
                  placeholder="Harga"
                  value={newMenu.p}
                  onChange={(e) => setNewMenu({ ...newMenu, p: e.target.value })}
                  className="p-1.5 border border-[#e5d6a8] rounded bg-[#fff8e6] text-xs"
                />
                <input
                  placeholder="Kategori"
                  value={newMenu.c}
                  onChange={(e) => setNewMenu({ ...newMenu, c: e.target.value })}
                  className="p-1.5 border border-[#e5d6a8] rounded bg-[#fff8e6] text-xs"
                />
                <input
                  placeholder="Pilihan, pisah /"
                  value={newMenu.o}
                  onChange={(e) => setNewMenu({ ...newMenu, o: e.target.value })}
                  className="p-1.5 border border-[#e5d6a8] rounded bg-[#fff8e6] text-xs"
                />
                <span></span>
              </div>

              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  onClick={addNewMenu}
                  className="px-3 py-1.5 rounded-md bg-[#c62828] text-white text-xs"
                >
                  + Tambah menu
                </button>
                <button
                  type="button"
                  onClick={resetMenusToSeed}
                  className="px-3 py-1.5 rounded-md bg-[#ffeb3b] text-[#222] text-xs"
                >
                  Kembalikan menu awal
                </button>
              </div>
            </div>
          )}
        </section>

        {/* DAFTAR RESERVASI */}
        <section className="lg:col-span-2 bg-white border border-[#e5d6a8] rounded-xl p-3.5">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
            <div className="flex flex-wrap gap-4 items-end">
              <div>
                <h2 className="font-bold text-[15px] mb-1">Daftar Reservasi</h2>
                <label className="block text-xs text-[#7a6a4a] mb-1">Filter tanggal</label>
                <div className="flex gap-2 items-center">
                  <input
                    type="date"
                    value={filterDate}
                    onChange={(e) => setFilterDate(e.target.value)}
                    className="p-1.5 border border-[#e5d6a8] rounded-md bg-[#fff8e6] max-w-[180px]"
                  />
                  {filterDate && (
                    <button
                      type="button"
                      onClick={() => setFilterDate('')}
                      className="text-xs text-[#c62828] underline"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#7a6a4a] mb-1">Status pembayaran</label>
                <div className="flex gap-1 flex-wrap">
                  {['Semua', 'Belum Bayar', 'DP', 'Lunas'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setFilterPayStatus(st)}
                      className={`px-2.5 py-1.5 rounded-md text-xs border ${
                        filterPayStatus === st
                          ? 'bg-[#c62828] text-white border-[#c62828]'
                          : 'bg-[#fff8e6] text-[#2a2112] border-[#e5d6a8]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowExportPreview(true)}
                className="px-3.5 py-2 rounded-md bg-[#c62828] text-white text-xs font-medium shadow-sm hover:opacity-95"
              >
                Preview & Ekspor Laporan ({visibleReservations.length})
              </button>
            </div>
          </div>

          {loading ? (
            <div className="text-xs text-[#7a6a4a]">Memuat data...</div>
          ) : visibleReservations.length === 0 ? (
            <div className="text-xs text-[#7a6a4a]">Belum ada reservasi yang sesuai filter.</div>
          ) : (
            <div className="space-y-2">
              {visibleReservations.map((r) => {
                const t = calcTotal(r.items || [], r.org);
                const pStatus = r.payment_status || 'Belum Bayar';
                return (
                  <div key={r.id} className="border border-[#e5d6a8] rounded-lg p-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <b>
                        {r.nama} - {r.org} orang
                      </b>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${getPaymentBadgeStyle(
                            pStatus
                          )}`}
                        >
                          {pStatus}
                        </span>
                        <select
                          aria-label="Ubah status pembayaran"
                          value={pStatus}
                          onChange={(e) => quickUpdatePaymentStatus(r, e.target.value)}
                          className="text-xs p-1 border border-[#e5d6a8] rounded bg-[#fff8e6]"
                        >
                          <option value="Belum Bayar">Belum Bayar</option>
                          <option value="DP">DP</option>
                          <option value="Lunas">Lunas</option>
                        </select>
                      </div>
                    </div>

                    <div className="text-xs text-[#7a6a4a] mt-1">
                      {formatHari(r.tgl)} | {r.jam || '-'} WIB | {r.spot || '-'} | {r.hp || '-'} |{' '}
                      Metode: {r.pay || '-'}
                    </div>
                    <div className="mt-1">
                      Total {rp(t.total)}
                      {!t.ok && (
                        <span className="text-[#c62828] text-xs ml-1">
                          (minimum order belum terpenuhi)
                        </span>
                      )}
                    </div>
                    <div className="flex gap-1.5 mt-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setInvoiceReservation(r)}
                        className="px-2.5 py-1 rounded bg-[#2a2112] text-[#fff8e6] text-xs font-medium"
                      >
                        Invoice
                      </button>
                      <button
                        type="button"
                        onClick={() => copyWA(r)}
                        className="px-2.5 py-1 rounded bg-[#ffeb3b] text-[#222] text-xs"
                      >
                        {copiedId === r.id ? 'Tersalin' : 'Salin WA'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditId(r.id);
                          setFormError('');
                          setForm({
                            nama: r.nama,
                            tgl: r.tgl,
                            jam: r.jam || '',
                            org: r.org,
                            spot: r.spot || '',
                            hp: r.hp || '',
                            pay: r.pay || '-',
                            payment_status: r.payment_status || 'Belum Bayar',
                          });
                          setItems(JSON.parse(JSON.stringify(r.items || [])));
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="px-2.5 py-1 rounded bg-[#ffeb3b] text-[#222] text-xs"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteReservation(r)}
                        className="px-2.5 py-1 rounded bg-[#ffeb3b] text-[#222] text-xs"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* MODAL PILIHAN MENU */}
      {optionModalMenu && (
        <div
          onClick={() => setOptionModalMenu(null)}
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl p-4 flex flex-col gap-2 min-w-[260px] max-w-full"
          >
            <b className="mb-1">Pilihan untuk {optionModalMenu.n}</b>
            {optionModalMenu.o.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  addItem(`${optionModalMenu.n} (${opt})`, optionModalMenu.p);
                  setOptionModalMenu(null);
                }}
                className="px-3 py-2 rounded-md bg-[#c62828] text-white text-sm"
              >
                {opt}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setOptionModalMenu(null)}
              className="px-3 py-2 rounded-md bg-[#ffeb3b] text-[#222] text-sm mt-1"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {/* MODAL INVOICE ONLINE ESTETIK (PER CUSTOMER) */}
      {invoiceReservation && (() => {
        const inv = invoiceReservation;
        const t = calcTotal(inv.items || [], inv.org);
        const pStatus = inv.payment_status || 'Belum Bayar';
        return (
          <div
            onClick={() => setInvoiceReservation(null)}
            className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-3 sm:p-5 overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white border border-[#e5d6a8] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden my-auto"
            >
              {/* Header Invoice */}
              <div className="bg-[#c62828] text-white px-5 py-4 border-b-4 border-[#ffeb3b] flex items-start justify-between">
                <div>
                  <div className="text-[11px] uppercase tracking-widest opacity-80">
                    Official Reservation Invoice
                  </div>
                  <h3 className="text-lg font-extrabold tracking-wide mt-0.5">CALE CAFE MALANG</h3>
                  <p className="text-xs opacity-90 mt-0.5">{formatInvoiceNo(inv)}</p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase shadow-sm ${
                      pStatus === 'Lunas'
                        ? 'bg-[#2e7d32] text-white'
                        : pStatus === 'DP'
                        ? 'bg-[#ffeb3b] text-[#2a2112]'
                        : 'bg-[#2a2112] text-white'
                    }`}
                  >
                    {pStatus}
                  </span>
                  <div className="mt-2">
                    <select
                      value={pStatus}
                      onChange={(e) => quickUpdatePaymentStatus(inv, e.target.value)}
                      className="text-[11px] bg-white/15 text-white border border-white/30 rounded px-2 py-0.5 outline-none"
                    >
                      <option value="Belum Bayar" className="text-black">Belum Bayar</option>
                      <option value="DP" className="text-black">DP</option>
                      <option value="Lunas" className="text-black">Lunas</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Detail Customer & Acara */}
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-3 bg-[#fff8e6] border border-[#e5d6a8] rounded-xl p-3.5 text-xs">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#7a6a4a] block">
                      Ditujukan Kepada
                    </span>
                    <b className="text-sm text-[#2a2112] block mt-0.5">{inv.nama}</b>
                    <span className="text-[#7a6a4a] block mt-0.5">HP: {inv.hp || '-'}</span>
                    <span className="text-[#7a6a4a] block">Metode: {inv.pay || '-'}</span>
                  </div>
                  <div className="border-l border-[#e5d6a8] pl-3">
                    <span className="text-[10px] uppercase tracking-wider text-[#7a6a4a] block">
                      Detail Reservasi
                    </span>
                    <b className="text-[#2a2112] block mt-0.5">{formatHari(inv.tgl)}</b>
                    <span className="text-[#7a6a4a] block mt-0.5">
                      Jam: {inv.jam || '-'} WIB ({inv.org} Orang)
                    </span>
                    <span className="text-[#7a6a4a] block">Spot: {inv.spot || '-'}</span>
                  </div>
                </div>

                {/* Tabel Item Pesanan */}
                <div className="border border-[#e5d6a8] rounded-xl overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-[#2a2112] text-[#fff8e6]">
                        <th className="py-2 px-3 text-left">Menu</th>
                        <th className="py-2 px-2 text-center">Qty</th>
                        <th className="py-2 px-2 text-right">Harga</th>
                        <th className="py-2 px-3 text-right">Jumlah</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5d6a8]">
                      {(inv.items || []).length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-4 text-center text-[#7a6a4a]">
                            Belum ada item pesanan.
                          </td>
                        </tr>
                      ) : (
                        (inv.items || []).map((it, idx) => (
                          <tr key={idx} className={idx % 2 === 1 ? 'bg-[#fff8e6]/50' : 'bg-white'}>
                            <td className="py-2 px-3 font-medium">{it.n}</td>
                            <td className="py-2 px-2 text-center">{it.q}</td>
                            <td className="py-2 px-2 text-right text-[#7a6a4a]">{rp(it.p)}</td>
                            <td className="py-2 px-3 text-right font-semibold">
                              {rp((Number(it.p) || 0) * (Number(it.q) || 0))}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Kalkulasi Total */}
                <div className="flex flex-col sm:flex-row justify-between gap-3 pt-1">
                  <div className="text-xs">
                    <span className="text-[#7a6a4a] block">Status Minimum Order:</span>
                    <span
                      className={`inline-block mt-1 px-2.5 py-0.5 rounded font-semibold ${
                        t.ok
                          ? 'bg-[#2e7d32]/15 text-[#2e7d32]'
                          : 'bg-[#c62828]/15 text-[#c62828]'
                      }`}
                    >
                      {t.ok
                        ? `Terpenuhi (${rp(t.min)})`
                        : `Kurang ${rp(t.min - t.sub)} dari ${rp(t.min)}`}
                    </span>
                  </div>

                  <div className="w-full sm:w-56 space-y-1 text-xs">
                    <div className="flex justify-between text-[#7a6a4a]">
                      <span>Subtotal</span>
                      <span className="text-[#2a2112] font-medium">{rp(t.sub)}</span>
                    </div>
                    <div className="flex justify-between text-[#7a6a4a]">
                      <span>PPN (10%)</span>
                      <span className="text-[#2a2112] font-medium">{rp(t.pp)}</span>
                    </div>
                    <div className="flex justify-between items-center bg-[#c62828] text-white px-3 py-2 rounded-lg font-bold text-sm mt-1.5">
                      <span>TOTAL</span>
                      <span>{rp(t.total)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="px-5 py-3 bg-[#fff8e6] border-t border-[#e5d6a8] flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setInvoiceReservation(null)}
                  className="px-3 py-1.5 rounded-md bg-white border border-[#e5d6a8] text-xs font-medium"
                >
                  Tutup
                </button>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => copyWA(inv)}
                    className="px-3 py-1.5 rounded-md bg-[#ffeb3b] text-[#222] text-xs font-medium"
                  >
                    {copiedId === inv.id ? 'Tersalin!' : 'Salin Teks WA'}
                  </button>
                  <button
                    type="button"
                    onClick={() => exportSingleInvoicePDF(inv)}
                    className="px-3.5 py-1.5 rounded-md bg-[#c62828] text-white text-xs font-medium shadow-sm"
                  >
                    Download Invoice PDF
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL PREVIEW & EKSPOR REKAP LAPORAN */}
      {showExportPreview && (
        <div
          onClick={() => setShowExportPreview(false)}
          className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#e5d6a8] rounded-xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-xl overflow-hidden"
          >
            <div className="bg-[#c62828] text-white px-4 py-3 border-b-4 border-[#ffeb3b] flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm sm:text-base">
                  Preview Laporan Rekapitulasi Cale Cafe
                </h3>
                <p className="text-xs opacity-90">
                  Periode: {filterDate ? formatHari(filterDate) : 'Semua Tanggal'} • Status Bayar:{' '}
                  {filterPayStatus}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowExportPreview(false)}
                className="text-white font-bold text-lg px-2"
              >
                ✕
              </button>
            </div>

            {/* RINGKASAN ANGKA */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-[#fff8e6] border-b border-[#e5d6a8] text-xs">
              <div className="bg-white p-2.5 rounded-lg border border-[#e5d6a8]">
                <span className="text-[#7a6a4a] block text-[11px]">Total Reservasi / Pax</span>
                <b className="text-sm">
                  {visibleReservations.length} Res ({exportTotals.pax} org)
                </b>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-[#e5d6a8]">
                <span className="text-[#7a6a4a] block text-[11px]">Status Pembayaran</span>
                <b className="text-xs">
                  <span className="text-[#2e7d32]">{exportTotals.lunasCount} Lunas</span> •{' '}
                  <span className="text-amber-700">{exportTotals.dpCount} DP</span> •{' '}
                  <span className="text-[#c62828]">{exportTotals.belumCount} Belum</span>
                </b>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-[#e5d6a8]">
                <span className="text-[#7a6a4a] block text-[11px]">Subtotal + PPN 10%</span>
                <b className="text-sm">
                  {rp(exportTotals.sub)} + {rp(exportTotals.pp)}
                </b>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-[#e5d6a8]">
                <span className="text-[#7a6a4a] block text-[11px]">Grand Total Omzet</span>
                <b className="text-sm text-[#c62828]">{rp(exportTotals.total)}</b>
              </div>
            </div>

            {/* TABEL PREVIEW */}
            <div className="overflow-auto flex-1 p-3">
              {visibleReservations.length === 0 ? (
                <div className="text-center py-8 text-[#7a6a4a] text-xs">
                  Tidak ada data reservasi untuk ditampilkan.
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#2a2112] text-[#fff8e6]">
                      <th className="p-2 border border-[#e5d6a8]">No Invoice</th>
                      <th className="p-2 border border-[#e5d6a8]">Jadwal</th>
                      <th className="p-2 border border-[#e5d6a8]">Customer</th>
                      <th className="p-2 border border-[#e5d6a8] text-center">Pax</th>
                      <th className="p-2 border border-[#e5d6a8]">Spot</th>
                      <th className="p-2 border border-[#e5d6a8]">Pembayaran</th>
                      <th className="p-2 border border-[#e5d6a8]">Pesanan</th>
                      <th className="p-2 border border-[#e5d6a8] text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleReservations.map((r, i) => {
                      const t = calcTotal(r.items || [], r.org);
                      const pStatus = r.payment_status || 'Belum Bayar';
                      return (
                        <tr key={r.id} className={i % 2 === 1 ? 'bg-[#fff8e6]/60' : 'bg-white'}>
                          <td className="p-2 border border-[#e5d6a8] whitespace-nowrap font-mono text-[11px]">
                            {formatInvoiceNo(r)}
                          </td>
                          <td className="p-2 border border-[#e5d6a8] whitespace-nowrap">
                            {r.tgl} ({r.jam || '-'})
                          </td>
                          <td className="p-2 border border-[#e5d6a8] font-medium">{r.nama}</td>
                          <td className="p-2 border border-[#e5d6a8] text-center">{r.org}</td>
                          <td className="p-2 border border-[#e5d6a8]">{r.spot || '-'}</td>
                          <td className="p-2 border border-[#e5d6a8] whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getPaymentBadgeStyle(
                                pStatus
                              )}`}
                            >
                              {pStatus}
                            </span>
                            <span className="text-[11px] text-[#7a6a4a] ml-1">({r.pay || '-'})</span>
                          </td>
                          <td className="p-2 border border-[#e5d6a8]">
                            {(r.items || []).map((it) => `${it.n} x${it.q}`).join(', ') || '-'}
                          </td>
                          <td className="p-2 border border-[#e5d6a8] text-right font-semibold whitespace-nowrap">
                            {rp(t.total)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#ffeb3b] text-[#222] font-bold">
                      <td colSpan={3} className="p-2 border border-[#e5d6a8]">
                        GRAND TOTAL ({visibleReservations.length} Reservasi)
                      </td>
                      <td className="p-2 border border-[#e5d6a8] text-center">{exportTotals.pax}</td>
                      <td colSpan={3} className="p-2 border border-[#e5d6a8]"></td>
                      <td className="p-2 border border-[#e5d6a8] text-right whitespace-nowrap">
                        {rp(exportTotals.total)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              )}
            </div>

            {/* TOMBOL AKSI DOWNLOAD */}
            <div className="p-3 bg-[#fff8e6] border-t border-[#e5d6a8] flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowExportPreview(false)}
                className="px-3.5 py-2 rounded-md bg-white border border-[#e5d6a8] text-[#2a2112] text-xs font-medium"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={exportExcel}
                disabled={visibleReservations.length === 0}
                className="px-3.5 py-2 rounded-md bg-[#2e7d32] text-white text-xs font-medium disabled:opacity-50"
              >
                Download Excel (.xlsx)
              </button>
              <button
                type="button"
                onClick={exportPDF}
                disabled={visibleReservations.length === 0}
                className="px-3.5 py-2 rounded-md bg-[#c62828] text-white text-xs font-medium disabled:opacity-50"
              >
                Download Rekap PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}