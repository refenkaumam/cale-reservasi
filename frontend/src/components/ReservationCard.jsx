import React from 'react';
import {
  Calendar, Users, MapPin, Phone, Trash2, Edit3,
  Printer, Copy, Check, CheckCircle2, Clock, RotateCcw, XCircle, MessageCircle
} from 'lucide-react';
import {
  STATUS_OPTIONS,
  formatRp,
  formatTanggal,
  formatJam,
  hitungTotal,
  getVisitStatus,
  isSchedulePassed,
  getWhatsAppUrl,
} from '../utils/formatters';

export default function ReservationCard({
  r,
  saving,
  isCopied,
  onQuickPaymentStatus,
  onQuickVisitStatus,
  onCopyWA,
  onOpenInvoice,
  onEdit,
  onDelete,
}) {
  const t = hitungTotal(r.items, r.org, r.pembulatan);
  const visitStatus = getVisitStatus(r);
  const isDone = visitStatus === 'Selesai';
  const isCanceled = visitStatus === 'Batal';
  const schedulePassed = visitStatus === 'Aktif' && isSchedulePassed(r.tgl, r.jam);
  const waUrl = getWhatsAppUrl(r.hp);

  return (
    <div
      className={`rounded-xl border p-4 shadow-sm flex flex-col justify-between transition ${
        isDone
          ? 'bg-emerald-50/30 border-emerald-200'
          : isCanceled
          ? 'bg-stone-50 border-stone-200 opacity-75'
          : 'bg-white border-amber-200'
      }`}
    >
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
            onChange={(e) => onQuickPaymentStatus(r.id, e.target.value)}
            className={`text-xs font-semibold px-2.5 py-1 rounded-full border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 ${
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

        {/* Badge Status Kunjungan & Pengingat Jadwal Lewat */}
        <div className="flex flex-wrap items-center gap-1.5 mb-2">
          {isDone && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              <CheckCircle2 className="w-3 h-3" /> Reservasi Selesai
            </span>
          )}
          {isCanceled && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-stone-200 text-stone-700">
              <XCircle className="w-3 h-3" /> Dibatalkan
            </span>
          )}
          {schedulePassed && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
              <Clock className="w-3 h-3" /> Jadwal Sudah Lewat
            </span>
          )}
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
          <span>
            Subtotal: {formatRp(t.sub)} | PPN 10%: {formatRp(t.ppn)}
            {t.rounding !== 0 ? ` | Bulat: ${t.rounding > 0 ? '+' : ''}${formatRp(t.rounding)}` : ''}
          </span>
        </div>
        <div className="flex justify-between items-center mb-2">
          <span className="text-xs font-medium text-stone-600">Total ({r.pay})</span>
          <span className="font-bold text-red-700">{formatRp(t.total)}</span>
        </div>
        <div className={`text-[11px] px-2 py-1 rounded mb-3 ${t.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
          Min. order {formatRp(t.min)}: {t.ok ? 'Terpenuhi' : `Kurang ${formatRp(t.min - t.sub)}`}
        </div>

        {/* Tombol 1-Klik Selesai / Aktifkan Lagi */}
        <div className="mb-2">
          {visitStatus === 'Aktif' ? (
            <button
              disabled={saving}
              onClick={() => onQuickVisitStatus(r.id, 'Selesai')}
              className="w-full py-1.5 px-3 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center justify-center gap-1.5 transition"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Tandai Selesai
            </button>
          ) : (
            <button
              disabled={saving}
              onClick={() => onQuickVisitStatus(r.id, 'Aktif')}
              className="w-full py-1.5 px-3 rounded-lg text-xs font-medium bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Aktifkan Lagi
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-1.5 mb-1.5">
          {waUrl ? (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={`Chat WhatsApp ke ${r.hp}`}
              className="py-1.5 px-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-1 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Buka WA
            </a>
          ) : (
            <button
              type="button"
              disabled
              title="Nomor HP customer belum diisi"
              className="py-1.5 px-2 rounded-lg text-xs font-medium bg-stone-100 text-stone-400 flex items-center justify-center gap-1 cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Buka WA
            </button>
          )}
          <button
            onClick={() => onCopyWA(r)}
            className={`py-1.5 px-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1 border transition ${
              isCopied
                ? 'bg-stone-800 text-white border-stone-800'
                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
            }`}
          >
            {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {isCopied ? 'Tersalin!' : 'Salin WA'}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onOpenInvoice(r)}
            className="flex-1 bg-yellow-300 hover:bg-yellow-400 text-stone-900 py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1"
          >
            <Printer className="w-3.5 h-3.5" /> Invoice
          </button>
          <button
            onClick={() => onEdit(r)}
            className="p-1.5 border rounded-lg text-stone-600 hover:bg-stone-100"
            title="Edit"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDelete(r.id, r.nama)}
            className="p-1.5 border border-rose-200 rounded-lg text-rose-600 hover:bg-rose-50"
            title="Hapus"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
