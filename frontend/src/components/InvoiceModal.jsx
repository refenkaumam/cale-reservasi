import React, { useEffect } from 'react';
import { Printer } from 'lucide-react';
import {
  formatRp,
  formatTanggal,
  formatJam,
  hitungTotal,
  getVisitStatus,
} from '../utils/formatters';

export default function InvoiceModal({ invoiceData, onClose }) {
  // R-32: tutup modal dengan tombol Escape
  useEffect(() => {
    if (!invoiceData) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [invoiceData, onClose]);

  if (!invoiceData) return null;

  const t = hitungTotal(invoiceData.items, invoiceData.org, invoiceData.pembulatan);
  const visitStatus = getVisitStatus(invoiceData);

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 print:static print:bg-white print:p-0">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl print:shadow-none print:max-w-full">
        <div className="text-center border-b pb-4 mb-4">
          <h2 className="text-xl font-bold text-red-700">CALE CAFE MALANG</h2>
          <p className="text-xs text-stone-500">Bukti Reservasi & Pre-Order</p>
        </div>

        <div className="text-sm space-y-1.5 mb-4">
          <div className="flex justify-between">
            <span className="text-stone-500">No. Booking:</span>
            <span className="font-mono">#{invoiceData.id}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Nama Tamu:</span>
            <span className="font-semibold">{invoiceData.nama}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Jadwal:</span>
            <span>{formatTanggal(invoiceData.tgl)} | {formatJam(invoiceData.jam)} WIB</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Area / Pax:</span>
            <span>{invoiceData.spot || '-'} ({invoiceData.org} Org)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Pembayaran:</span>
            <span className="font-bold">{invoiceData.payment_status} ({invoiceData.pay})</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Status Reservasi:</span>
            <span className="font-semibold">{visitStatus}</span>
          </div>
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
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatRp(t.sub)}</span>
          </div>
          <div className="flex justify-between">
            <span>PPN 10%</span>
            <span>{formatRp(t.ppn)}</span>
          </div>
          {t.rounding !== 0 && (
            <div className="flex justify-between text-stone-600">
              <span>Pembulatan</span>
              <span>{t.rounding > 0 ? '+' : ''}{formatRp(t.rounding)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-base text-red-700 pt-1 border-t">
            <span>TOTAL</span>
            <span>{formatRp(t.total)}</span>
          </div>
        </div>

        <div className="flex gap-2 print:hidden">
          <button onClick={onClose} className="flex-1 py-2 border rounded-lg text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600">
            Tutup
          </button>
          <button
            onClick={() => window.print()}
            className="flex-1 py-2 bg-red-700 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5"
          >
            <Printer className="w-4 h-4" /> Cetak / Simpan PDF
          </button>
        </div>
      </div>
    </div>
  );
}
