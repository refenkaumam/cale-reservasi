import React from 'react';
import { Printer } from 'lucide-react';
import {
  formatRp,
  formatTanggal,
  formatJam,
  hitungTotal,
  getVisitStatus,
} from '../utils/formatters';

export default function ReportTab({ filteredReservations, stats, onExportCSV }) {
  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-amber-200">
          <p className="text-xs text-stone-500">Total Reservasi</p>
          <p className="text-2xl font-bold">
            {filteredReservations.length} Booking ({stats.totalTamu} Tamu)
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-amber-200">
          <p className="text-xs text-stone-500">Reservasi Selesai</p>
          <p className="text-2xl font-bold text-emerald-700">{stats.selesaiCount} Booking</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-amber-200">
          <p className="text-xs text-stone-500">Pembayaran Lunas</p>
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
              onClick={onExportCSV}
              className="bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-2 rounded-lg text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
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
                <th className="p-3">Kunjungan</th>
                <th className="p-3">Pembayaran</th>
                <th className="p-3 text-right">Total (+PPN)</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredReservations.map((r) => {
                const vs = getVisitStatus(r);
                return (
                  <tr key={r.id}>
                    <td className="p-3">{formatTanggal(r.tgl)} ({formatJam(r.jam)})</td>
                    <td className="p-3 font-medium">{r.nama}</td>
                    <td className="p-3">{r.spot} | {r.org} org</td>
                    <td className="p-3">
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          vs === 'Selesai'
                            ? 'bg-emerald-100 text-emerald-700'
                            : vs === 'Batal'
                            ? 'bg-stone-200 text-stone-600'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {vs}
                      </span>
                    </td>
                    <td className="p-3">{r.payment_status} ({r.pay})</td>
                    <td className="p-3 text-right font-semibold">{formatRp(hitungTotal(r.items, r.org, r.pembulatan).total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
