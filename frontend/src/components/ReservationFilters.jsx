import React from 'react';
import { Plus, Search, X, Calendar } from 'lucide-react';
import {
  STATUS_OPTIONS,
  VISIT_STATUS_OPTIONS,
  getTodayDateStr,
} from '../utils/formatters';

export default function ReservationFilters({
  search,
  setSearch,
  filterStatus,
  setFilterStatus,
  filterDate,
  setFilterDate,
  filterVisitStatus,
  setFilterVisitStatus,
  visitCounts,
  onOpenNewRes,
}) {
  const todayStr = getTodayDateStr(0);
  const tomorrowStr = getTodayDateStr(1);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          {/* Search Nama / No HP / Spot */}
          <div className="relative min-w-[230px] flex-1 sm:flex-initial">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-stone-400" />
            <input
              type="text"
              placeholder="Cari nama, no HP, spot..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-8 py-2 bg-white border border-amber-200 rounded-lg text-sm w-full outline-none focus:border-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                title="Hapus pencarian"
                className="absolute right-2.5 top-2.5 text-stone-400 hover:text-stone-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filter Status Pembayaran */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 bg-white border border-amber-200 rounded-lg text-sm outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
          >
            <option value="Semua">Semua Pembayaran</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          {/* Filter Tanggal (Shortcut + Date Picker) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterDate('')}
              className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition ${
                !filterDate
                  ? 'bg-red-700 text-white border-red-700'
                  : 'bg-white text-stone-700 border-amber-200 hover:bg-amber-50'
              }`}
            >
              Semua Tgl
            </button>
            <button
              type="button"
              onClick={() => setFilterDate(filterDate === todayStr ? '' : todayStr)}
              className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition ${
                filterDate === todayStr
                  ? 'bg-red-700 text-white border-red-700'
                  : 'bg-white text-stone-700 border-amber-200 hover:bg-amber-50'
              }`}
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => setFilterDate(filterDate === tomorrowStr ? '' : tomorrowStr)}
              className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition ${
                filterDate === tomorrowStr
                  ? 'bg-red-700 text-white border-red-700'
                  : 'bg-white text-stone-700 border-amber-200 hover:bg-amber-50'
              }`}
            >
              Besok
            </button>
            <div className="relative flex items-center">
              <Calendar className="w-3.5 h-3.5 absolute left-2.5 text-stone-400 pointer-events-none" />
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                title="Pilih tanggal spesifik"
                className="pl-8 pr-2.5 py-1.5 bg-white border border-amber-200 rounded-lg text-sm outline-none focus:border-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenNewRes}
          className="bg-red-700 hover:bg-red-800 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
        >
          <Plus className="w-4 h-4" /> Reservasi Baru
        </button>
      </div>

      {/* Filter Cepat Status Kunjungan */}
      <div className="flex flex-wrap items-center gap-2">
        {['Semua', ...VISIT_STATUS_OPTIONS].map((vs) => (
          <button
            key={vs}
            type="button"
            onClick={() => setFilterVisitStatus(vs)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
              filterVisitStatus === vs
                ? 'bg-red-700 text-white border-red-700'
                : 'bg-white text-stone-600 border-amber-200 hover:bg-amber-50'
            }`}
          >
            {vs} ({visitCounts[vs] || 0})
          </button>
        ))}
      </div>
    </>
  );
}
