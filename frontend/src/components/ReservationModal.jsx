import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import {
  PAY_METHODS,
  STATUS_OPTIONS,
  VISIT_STATUS_OPTIONS,
  SPOT_OPTIONS,
  formatRp,
  calcRoundingTo,
} from '../utils/formatters';
import {
  getRecommendedPackage,
  isPackageItemName,
} from '../utils/partyPackages';
import PartyPackagePicker from './PartyPackagePicker';
import MeetingRoomPicker, {
  MEETING_ROOM_ITEM_NAME,
  MEETING_ROOM_PRICE,
  MEETING_ROOM_MIN_PAX,
} from './MeetingRoomPicker';

const BULAN_WA = {
  januari: '01', februari: '02', maret: '03', april: '04', mei: '05', juni: '06',
  juli: '07', agustus: '08', september: '09', oktober: '10', november: '11', desember: '12',
};

/**
 * Parse tanggal dari balasan WhatsApp customer ke format input date (YYYY-MM-DD).
 * Menerima "25/12/2026", "25-12-2026", "25.12.2026", dan "25 Desember 2026".
 * Mengembalikan null kalau tidak dikenali, supaya pemanggil tidak menimpa tanggal lama.
 */
const parseTanggalWa = (val) => {
  const v = String(val || '').trim().toLowerCase();

  // Format numerik, contoh 25/12/2026
  const angka = v.match(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{4})/);
  if (angka) {
    const hari = Number(angka[1]);
    const bulan = Number(angka[2]);
    if (hari < 1 || hari > 31 || bulan < 1 || bulan > 12) return null;
    return `${angka[3]}-${String(bulan).padStart(2, '0')}-${String(hari).padStart(2, '0')}`;
  }

  // Format nama bulan, contoh 25 Desember 2026
  const bernama = v.match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
  if (bernama && BULAN_WA[bernama[2]]) {
    return `${bernama[3]}-${BULAN_WA[bernama[2]]}-${bernama[1].padStart(2, '0')}`;
  }

  return null;
};

export default function ReservationModal({
  show,
  onClose,
  resForm,
  setResForm,
  formSummary,
  saving,
  onSave,
  menuSearch,
  setMenuSearch,
  menuCat,
  setMenuCat,
  categories,
  filteredModalMenus,
  onClickMenuCard,
  updateItemQty,
  updateItemPrice,
  optModalMenu,
  setOptModalMenu,
  addOrderItem,
}) {
  const [orderMode, setOrderMode] = useState('reguler');

  // R-32: tutup modal dengan tombol Escape
  useEffect(() => {
    if (!show) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (optModalMenu) setOptModalMenu(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [show, optModalMenu, onClose]);

  useEffect(() => {
    if (show) {
      const hasPkg = (resForm.items || []).some((it) => isPackageItemName(it.n));
      const hasMeeting = (resForm.items || []).some((it) => it.n === MEETING_ROOM_ITEM_NAME);
      setOrderMode(hasPkg ? 'party' : hasMeeting ? 'meeting' : 'reguler');
    }
  }, [show]);

  if (!show) return null;

  const applyPackageToItems = (pkg, pax) => {
    const qty = Math.max(1, Number(pax) || 1);
    setResForm((prev) => {
      // Item meeting room dibuang karena mode package dan meeting room eksklusif.
      const nonPkgItems = (prev.items || []).filter(
        (it) => !isPackageItemName(it.n) && it.n !== MEETING_ROOM_ITEM_NAME
      );
      return {
        ...prev,
        items: [{ n: `${pkg.name} (per pax)`, p: pkg.pricePerPax, qty }, ...nonPkgItems],
      };
    });
  };

  const handleOrgChange = (newOrg) => {
    const hasPkg = (resForm.items || []).some((it) => isPackageItemName(it.n));
    const hasMeeting = (resForm.items || []).some((it) => it.n === MEETING_ROOM_ITEM_NAME);
    if (orderMode === 'party' && hasPkg) {
      const pkg = getRecommendedPackage(newOrg);
      const qty = Math.max(1, Number(newOrg) || 1);
      setResForm((prev) => ({
        ...prev,
        org: newOrg,
        items: (prev.items || []).map((it) =>
          isPackageItemName(it.n) ? { n: `${pkg.name} (per pax)`, p: pkg.pricePerPax, qty } : it
        ),
      }));
    } else if (orderMode === 'meeting' && hasMeeting) {
      const qty = Math.max(MEETING_ROOM_MIN_PAX, Number(newOrg) || MEETING_ROOM_MIN_PAX);
      setResForm((prev) => ({
        ...prev,
        org: newOrg,
        items: (prev.items || []).map((it) =>
          it.n === MEETING_ROOM_ITEM_NAME ? { ...it, qty } : it
        ),
      }));
    } else {
      setResForm({ ...resForm, org: newOrg });
    }
  };

  const applyMeetingRoomDeposit = (billablePax) => {
    const qty = Math.max(MEETING_ROOM_MIN_PAX, Number(billablePax) || MEETING_ROOM_MIN_PAX);
    setResForm((prev) => {
      // Item package dibuang karena mode package dan meeting room eksklusif.
      const otherItems = (prev.items || []).filter(
        (it) => it.n !== MEETING_ROOM_ITEM_NAME && !isPackageItemName(it.n)
      );
      return {
        ...prev,
        spot: prev.spot || 'Meeting Room',
        items: [{ n: MEETING_ROOM_ITEM_NAME, p: MEETING_ROOM_PRICE, qty }, ...otherItems],
      };
    });
  };

  const handleSwitchOrderMode = (mode) => {
    setOrderMode(mode);
    // Tiga mode bersifat eksklusif. Berpindah mode wajib membuang item milik mode
    // lama, kalau tidak tagihan zawannya ikut tertagih dua kali (misal package
    // Rp110.000/pax plus deposit meeting room ikut jalan bersamaan).
    setResForm((prev) => {
      const items = prev.items || [];
      const org = Number(prev.org) || 0;

      if (mode === 'party') {
        const cleaned = items.filter((it) => it.n !== MEETING_ROOM_ITEM_NAME);
        const hasPkg = cleaned.some((it) => isPackageItemName(it.n));
        if (hasPkg) return { ...prev, items: cleaned };
        const pkg = getRecommendedPackage(org);
        const qty = Math.max(1, org || 1);
        return { ...prev, items: [{ n: `${pkg.name} (per pax)`, p: pkg.pricePerPax, qty }, ...cleaned] };
      }

      if (mode === 'meeting') {
        const cleaned = items.filter((it) => !isPackageItemName(it.n));
        const hasMeeting = cleaned.some((it) => it.n === MEETING_ROOM_ITEM_NAME);
        if (hasMeeting) return { ...prev, items: cleaned };
        const qty = Math.max(MEETING_ROOM_MIN_PAX, org || MEETING_ROOM_MIN_PAX);
        return {
          ...prev,
          spot: prev.spot || 'Meeting Room',
          items: [{ n: MEETING_ROOM_ITEM_NAME, p: MEETING_ROOM_PRICE, qty }, ...cleaned],
        };
      }

      // Kembali ke menu reguler, buang sisa item package dan meeting room.
      const cleaned = items.filter(
        (it) => !isPackageItemName(it.n) && it.n !== MEETING_ROOM_ITEM_NAME
      );
      return { ...prev, items: cleaned };
    });
  };

  const handleParseWhatsAppReply = (text) => {
    const lines = String(text || '').split('\n');
    const patch = {};
    lines.forEach((line) => {
      const idx = line.indexOf(':');
      if (idx === -1) return;
      const key = line.slice(0, idx).trim().toLowerCase();
      const val = line.slice(idx + 1).trim();
      if (!val) return;
      if (key.includes('nama')) patch.nama = val;
      else if (key.includes('hp') || key.includes('wa') || key.includes('telp')) patch.hp = val.replace(/\s+/g, '');
      else if (key.includes('jumlah') || key.includes('org') || key.includes('orang')) {
        const num = parseInt(val.replace(/\D/g, ''), 10);
        if (num > 0) patch.org = num;
      } else if (key.includes('jam') || key.includes('waktu')) {
        const m = val.match(/(\d{1,2})[:.](\d{2})/);
        if (m) patch.jam = `${m[1].padStart(2, '0')}:${m[2]}`;
      } else if (key.includes('tgl') || key.includes('tanggal') || key.includes('hari')) {
        const tgl = parseTanggalWa(val);
        if (tgl) patch.tgl = tgl;
      }
    });
    if (Object.keys(patch).length === 0) return false;
    setResForm((prev) => {
      const nextOrg = patch.org || prev.org;
      const qty = Math.max(MEETING_ROOM_MIN_PAX, Number(nextOrg) || MEETING_ROOM_MIN_PAX);
      const otherItems = (prev.items || []).filter((it) => it.n !== MEETING_ROOM_ITEM_NAME);
      return {
        ...prev,
        ...patch,
        spot: prev.spot || 'Meeting Room',
        items: [{ n: MEETING_ROOM_ITEM_NAME, p: MEETING_ROOM_PRICE, qty }, ...otherItems],
      };
    });
    return true;
  };

  const handleClickIncludedMenu = (prefix, m) => {
    const fullName = `${prefix} ${m.n}`;
    if (Array.isArray(m.o) && m.o.length > 0) {
      setOptModalMenu({ ...m, n: fullName, p: 0 });
    } else {
      addOrderItem(fullName, 0);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 z-50 overflow-y-auto">
        <form onSubmit={onSave} className="bg-white rounded-2xl max-w-5xl w-full p-5 my-4 shadow-xl">
          <div className="flex justify-between items-center border-b pb-3 mb-4">
            <h3 className="font-bold text-lg text-red-700">
              {resForm.id ? 'Edit Reservasi' : 'Reservasi Baru'}
            </h3>
            <button type="button" onClick={onClose}>
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Kiri: Data Customer & Ringkasan Pesanan */}
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-stone-600">Nama Customer *</label>
                <input
                  required
                  value={resForm.nama}
                  onChange={(e) => setResForm({ ...resForm, nama: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-stone-600">Tanggal *</label>
                  <input
                    type="date"
                    required
                    value={resForm.tgl}
                    onChange={(e) => setResForm({ ...resForm, tgl: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-stone-600">Waktu</label>
                  <input
                    type="time"
                    value={resForm.jam}
                    onChange={(e) => setResForm({ ...resForm, jam: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-stone-600">Jumlah Orang</label>
                  <input
                    type="number"
                    min="1"
                    value={resForm.org}
                    onChange={(e) => handleOrgChange(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                  />
                </div>
                <div className="col-span-2">
                  <label className="text-xs font-semibold text-stone-600">Spot</label>
                  {orderMode === 'meeting' ? (
                    <div className="w-full border border-amber-200 rounded-lg px-3 py-2 text-sm bg-amber-50/50 text-stone-500 select-none">
                      Meeting Room <span className="text-xs">(otomatis)</span>
                    </div>
                  ) : (
                    <>
                      <input
                        placeholder="Pilih spot di bawah atau ketik manual"
                        value={resForm.spot}
                        onChange={(e) => setResForm({ ...resForm, spot: e.target.value })}
                        className="w-full border rounded-lg px-3 py-2 text-sm mb-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {SPOT_OPTIONS.map((spotName) => {
                          const active = resForm.spot === spotName;
                          return (
                            <button
                              key={spotName}
                              type="button"
                              onClick={() => setResForm({ ...resForm, spot: spotName })}
                              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${
                                active
                                  ? 'bg-red-700 text-white border-red-700'
                                  : 'bg-amber-50/70 text-stone-700 border-amber-200 hover:bg-amber-100'
                              }`}
                            >
                              {spotName}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
                <div>
                  <label className="text-xs font-semibold text-stone-600">No HP</label>
                  <input
                    value={resForm.hp}
                    onChange={(e) => setResForm({ ...resForm, hp: e.target.value })}
                    placeholder="0812..."
                    className="w-full border rounded-lg px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-stone-600">Payment & Status Bayar</label>
                  <div className="grid grid-cols-2 gap-1">
                    <select
                      value={resForm.pay}
                      onChange={(e) => setResForm({ ...resForm, pay: e.target.value })}
                      className="border rounded-lg px-2 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                    >
                      {PAY_METHODS.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                    <select
                      value={resForm.payment_status}
                      onChange={(e) => setResForm({ ...resForm, payment_status: e.target.value })}
                      className="border rounded-lg px-2 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="col-span-2">
                  <label className="text-xs font-semibold text-stone-600">Status Kunjungan Reservasi</label>
                  <select
                    value={resForm.visit_status || 'Aktif'}
                    onChange={(e) => setResForm({ ...resForm, visit_status: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                  >
                    {VISIT_STATUS_OPTIONS.map((vs) => (
                      <option key={vs} value={vs}>{vs}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="border-t pt-3">
                <p className="text-xs font-bold text-stone-700 mb-2">Pesanan (Harga item bisa diubah untuk promo)</p>
                {resForm.items.length === 0 ? (
                  <p className="text-xs text-stone-400 italic py-2">Belum ada pesanan. Klik menu di sebelah kanan.</p>
                ) : (
                  <div className="space-y-1.5 pr-1">
                    {resForm.items.map((it, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-[1fr_85px_78px_24px] gap-1.5 items-center bg-amber-50/60 px-2 py-1.5 rounded text-xs"
                      >
                        <span className="font-medium truncate" title={it.n}>{it.n}</span>
                        <input
                          type="number"
                          value={it.p}
                          onChange={(e) => updateItemPrice(idx, e.target.value)}
                          className="border rounded px-1.5 py-1 text-right bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                        />
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => updateItemQty(idx, -1)}
                            className="px-2 py-0.5 bg-yellow-300 rounded font-bold"
                          >
                            -
                          </button>
                          <span className="w-4 text-center font-bold">{it.qty}</span>
                          <button
                            type="button"
                            onClick={() => updateItemQty(idx, 1)}
                            className="px-2 py-0.5 bg-yellow-300 rounded font-bold"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => updateItemQty(idx, -it.qty)}
                          className="text-red-600 font-bold"
                        >
                          X
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Subtotal, PPN 10%, Pembulatan, Total & Min Order */}
              <div className="border-t border-dashed pt-2.5 text-sm space-y-1.5">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatRp(formSummary.sub)}</span>
                </div>
                <div className="flex justify-between">
                  <span>PPN 10%</span>
                  <span>{formatRp(formSummary.ppn)}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50/70 p-2 rounded-lg">
                  <span className="text-xs font-semibold text-stone-700">Pembulatan (POS)</span>
                  <div className="flex items-center gap-1">
                    {[100, 500, 1000].map((step) => (
                      <button
                        key={step}
                        type="button"
                        onClick={() =>
                          setResForm({
                            ...resForm,
                            pembulatan: calcRoundingTo(formSummary.rawTotal, step),
                          })
                        }
                        className="px-1.5 py-0.5 text-[11px] bg-white border border-amber-300 hover:bg-amber-100 rounded text-stone-700"
                        title={`Bulatkan ke kelipatan Rp${step}`}
                      >
                        {step === 1000 ? '1rb' : step}
                      </button>
                    ))}
                    <input
                      type="number"
                      value={resForm.pembulatan ?? 0}
                      onChange={(e) =>
                        setResForm({ ...resForm, pembulatan: Number(e.target.value) || 0 })
                      }
                      className="w-20 border rounded px-2 py-0.5 text-right text-xs bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                      title="Isi angka plus/minus, misal -200 atau 300"
                    />
                    {Number(resForm.pembulatan) !== 0 && (
                      <button
                        type="button"
                        onClick={() => setResForm({ ...resForm, pembulatan: 0 })}
                        className="text-[11px] text-red-700 underline ml-1"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex justify-between font-bold text-base text-red-700">
                  <span>Total</span>
                  <span>{formatRp(formSummary.total)}</span>
                </div>
                <div
                  className={`text-xs p-2 rounded-lg mt-1 ${
                    formSummary.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  Minimum order {formatRp(formSummary.min)} ({resForm.org || 0} orang x Rp50.000):{' '}
                  <strong>{formSummary.ok ? 'terpenuhi' : `kurang ${formatRp(formSummary.min - formSummary.sub)}`}</strong>
                </div>
              </div>
            </div>

            {/* Kanan: Pilih Menu Reguler, Party Package, atau Meeting Room */}
            <div className="border-t lg:border-t-0 lg:border-l lg:pl-5 pt-3 lg:pt-0 flex flex-col">
              <div className="grid grid-cols-3 gap-1.5 mb-3">
                <button
                  type="button"
                  onClick={() => handleSwitchOrderMode('reguler')}
                  className={`py-1.5 rounded-lg text-xs font-semibold border transition ${
                    orderMode === 'reguler'
                      ? 'bg-red-700 text-white border-red-700'
                      : 'bg-white text-stone-700 border-amber-200 hover:bg-amber-50'
                  }`}
                >
                  Menu Reguler
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchOrderMode('party')}
                  className={`py-1.5 rounded-lg text-xs font-semibold border transition ${
                    orderMode === 'party'
                      ? 'bg-red-700 text-white border-red-700'
                      : 'bg-white text-stone-700 border-amber-200 hover:bg-amber-50'
                  }`}
                >
                  Party Package
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchOrderMode('meeting')}
                  className={`py-1.5 rounded-lg text-xs font-semibold border transition ${
                    orderMode === 'meeting'
                      ? 'bg-red-700 text-white border-red-700'
                      : 'bg-white text-stone-700 border-amber-200 hover:bg-amber-50'
                  }`}
                >
                  Meeting Room
                </button>
              </div>

              {orderMode === 'party' ? (
                <PartyPackagePicker
                  org={resForm.org}
                  items={resForm.items}
                  onSelectPackage={(pkg) => applyPackageToItems(pkg, resForm.org)}
                  onClickIncludedMenu={handleClickIncludedMenu}
                  onAddAddon={addOrderItem}
                />
              ) : orderMode === 'meeting' ? (
                <MeetingRoomPicker
                  org={resForm.org}
                  onSetMeetingRoomDeposit={applyMeetingRoomDeposit}
                  onParseWhatsAppReply={handleParseWhatsAppReply}
                />
              ) : (
                <>
                  <p className="text-xs font-bold text-stone-700 mb-2">Pilih Menu (klik untuk menambah)</p>
                  <input
                    type="text"
                    placeholder="Cari menu..."
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    className="w-full border rounded-lg px-3 py-1.5 text-sm mb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                  />
                  <div className="flex gap-1.5 flex-wrap mb-2.5">
                    {categories.map((c) => (
                      <button
                        type="button"
                        key={c}
                        onClick={() => setMenuCat(c)}
                        className={`px-2.5 py-1 rounded-md text-xs border ${
                          menuCat === c
                            ? 'bg-red-700 text-white border-red-700'
                            : 'bg-amber-50/70 text-stone-700 border-amber-200'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[400px] overflow-y-auto pr-1">
                    {filteredModalMenus.map((m) => (
                      <button
                        type="button"
                        key={m.id}
                        onClick={() => onClickMenuCard(m)}
                        className="text-left p-2 rounded-lg border border-amber-200 bg-amber-50/40 hover:bg-amber-100/70 transition"
                      >
                        <div className="text-xs font-medium text-stone-800 line-clamp-2">{m.n}</div>
                        <div className="text-xs font-bold text-red-700 mt-0.5">
                          {formatRp(m.p)}
                          {Array.isArray(m.o) && m.o.length > 0 && (
                            <span className="text-[10px] text-stone-500 font-normal"> | pilihan</span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 mt-4 border-t">
            <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600">
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-red-700 hover:bg-red-800 text-white rounded-lg text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
            >
              {saving ? 'Menyimpan ke Sheets...' : 'Simpan Reservasi'}
            </button>
          </div>
        </form>
      </div>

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
    </>
  );
}
