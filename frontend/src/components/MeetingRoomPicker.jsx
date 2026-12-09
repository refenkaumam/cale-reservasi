import React, { useState } from 'react';
import { Copy, Check, Users, ClipboardPaste, AlertCircle } from 'lucide-react';
import { formatRp } from '../utils/formatters';

export const MEETING_ROOM_ITEM_NAME = 'Meeting Room (Deposit 50k/pax)';
export const MEETING_ROOM_PRICE = 50000;
export const MEETING_ROOM_MIN_PAX = 4;
export const MEETING_ROOM_MAX_PAX = 10;

const WA_FORM_TEMPLATE = `baik kak , Bisa di bantu untuk mengisi
Form reservasi ya kak ☺️🙏🏻

hari/tgl : pastikan hari /tgl sama ya
Jam :
Jumlah orang :
Nama:
No hp :
pesanan: reservasi meeting room`;

export default function MeetingRoomPicker({
  org,
  onSetMeetingRoomDeposit,
  onParseWhatsAppReply,
}) {
  const [copiedForm, setCopiedForm] = useState(false);
  const [waPaste, setWaPaste] = useState('');
  const [parseMsg, setParseMsg] = useState('');

  const paxCount = Number(org) || 0;
  const billablePax = Math.max(MEETING_ROOM_MIN_PAX, paxCount);

  const handleCopyForm = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(WA_FORM_TEMPLATE).then(() => {
        setCopiedForm(true);
        setTimeout(() => setCopiedForm(false), 2000);
      });
    } else {
      window.prompt('Salin format form WA berikut:', WA_FORM_TEMPLATE);
    }
  };

  const handleApplyPaste = () => {
    if (!waPaste.trim()) return;
    const ok = onParseWhatsAppReply(waPaste);
    if (ok) {
      setParseMsg('Data dari balasan WA berhasil diisi ke form!');
      setWaPaste('');
      setTimeout(() => setParseMsg(''), 3000);
    } else {
      setParseMsg('Format tidak terbaca, silakan isi manual di sebelah kiri.');
    }
  };

  return (
    <div className="space-y-3">
      <div className="bg-amber-50/80 border border-amber-200 rounded-lg p-3 text-xs space-y-1">
        <div className="font-bold text-red-700 flex items-center gap-1.5">
          <Users className="w-4 h-4" /> Meeting Room (Deposit Rp50.000 / pax)
        </div>
        <p className="text-stone-600">
          Minimal <strong>4 pax</strong>, maksimal <strong>10 pax</strong> (durasi 3 jam).
          Deposit dipakai untuk pilih menu di kasir saat datang.
        </p>
        <div className="pt-1 flex items-center justify-between">
          <span className="text-stone-700">
            Deposit ({billablePax} pax × Rp50.000):{' '}
            <strong className="text-red-700">{formatRp(billablePax * MEETING_ROOM_PRICE)}</strong>
          </span>
          <button
            type="button"
            onClick={() => onSetMeetingRoomDeposit(billablePax)}
            className="px-2.5 py-1 bg-red-700 hover:bg-red-800 text-white rounded text-[11px] font-semibold"
          >
            Terapkan Deposit
          </button>
        </div>
      </div>

      {paxCount < MEETING_ROOM_MIN_PAX && (
        <div className="text-xs bg-rose-50 border border-rose-200 text-rose-700 px-3 py-2 rounded-lg flex items-center gap-1.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            Jumlah orang saat ini <strong>{paxCount}</strong>. Minimal Meeting Room adalah <strong>4 pax</strong> (deposit tetap dihitung 4 pax = Rp200.000).
          </span>
        </div>
      )}

      {paxCount > MEETING_ROOM_MAX_PAX && (
        <div className="text-xs bg-amber-50 border border-amber-300 text-amber-800 px-3 py-2 rounded-lg flex items-center gap-1.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            Kapasitas maksimal Meeting Room adalah <strong>10 pax</strong>.
          </span>
        </div>
      )}

      {/* Salin Form WA untuk dikirim ke Customer */}
      <div className="border border-amber-200 rounded-lg p-3 bg-white space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-stone-700">1. Kirim Form WA ke Customer</span>
          <button
            type="button"
            onClick={handleCopyForm}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
              copiedForm ? 'bg-stone-800 text-white' : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {copiedForm ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedForm ? 'Tersalin!' : 'Salin Form WA'}
          </button>
        </div>
        <pre className="text-[11px] text-stone-600 bg-amber-50/50 p-2 rounded whitespace-pre-wrap font-sans">
          {WA_FORM_TEMPLATE}
        </pre>
      </div>

      {/* Paste Balasan WA Customer */}
      <div className="border border-amber-200 rounded-lg p-3 bg-white space-y-2">
        <label className="text-xs font-bold text-stone-700 flex items-center gap-1">
          <ClipboardPaste className="w-3.5 h-3.5 text-red-700" /> 2. Paste Balasan WA Customer (Isi Otomatis)
        </label>
        <textarea
          rows={4}
          value={waPaste}
          onChange={(e) => setWaPaste(e.target.value)}
          placeholder={`Paste balasan WA di sini, contoh:\nhari/tgl : jumat, 27 november 2026\nJam : 13.00\nJumlah orang : 4\nNama: Vita\nNo hp : 082233634188`}
          className="w-full border rounded-lg p-2 text-xs outline-none focus:border-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-emerald-700 font-medium">{parseMsg}</span>
          <button
            type="button"
            onClick={handleApplyPaste}
            className="px-3 py-1.5 bg-yellow-300 hover:bg-yellow-400 text-stone-900 rounded-lg text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
          >
            Isi Otomatis ke Form
          </button>
        </div>
      </div>
    </div>
  );
}
