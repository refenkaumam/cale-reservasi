import React from 'react';
import { Sparkles, Utensils, Coffee, PlusCircle } from 'lucide-react';
import { formatRp } from '../utils/formatters';
import {
  PARTY_PACKAGES,
  PARTY_FOODS,
  PARTY_DRINKS,
  PARTY_ADDONS,
  isPackageItemName,
  countPartySelections,
} from '../utils/partyPackages';

export default function PartyPackagePicker({
  org,
  items,
  onSelectPackage,
  onClickIncludedMenu,
  onAddAddon,
}) {
  const paxCount = Number(org) || 0;
  const activePkgItem = (items || []).find((it) => isPackageItemName(it.n));
  const { food, drink } = countPartySelections(items);

  return (
    <div className="space-y-3">
      {paxCount < 5 && (
        <div className="text-xs bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2 rounded-lg">
          Minimal Party Package adalah <strong>5 orang</strong>. Ubah Jumlah Orang di sebelah kiri untuk menyesuaikan paket otomatis.
        </div>
      )}

      {/* Pilihan Paket */}
      <div>
        <p className="text-xs font-bold text-stone-700 mb-1.5 flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-red-700" /> Pilih Paket (otomatis ikut jumlah orang)
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {PARTY_PACKAGES.map((pkg) => {
            const isSelected = activePkgItem && activePkgItem.n.startsWith(pkg.name);
            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() => onSelectPackage(pkg)}
                className={`p-2 rounded-lg border text-left transition ${
                  isSelected
                    ? 'bg-red-700 text-white border-red-700 shadow-sm'
                    : 'bg-amber-50/50 text-stone-800 border-amber-200 hover:bg-amber-100/70'
                }`}
              >
                <div className="text-xs font-bold leading-tight">{pkg.name}</div>
                <div className={`text-[10px] mt-0.5 ${isSelected ? 'text-red-100' : 'text-stone-500'}`}>
                  {pkg.rangeLabel}
                </div>
                <div className={`text-xs font-bold mt-1 ${isSelected ? 'text-yellow-300' : 'text-red-700'}`}>
                  {formatRp(pkg.pricePerPax)}/org
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Penghitung Kuota Food & Minuman */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div
          className={`px-2.5 py-1.5 rounded-lg border flex justify-between items-center ${
            food >= paxCount && paxCount > 0
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-amber-50/70 border-amber-200 text-stone-700'
          }`}
        >
          <span className="font-medium">Kuota Food</span>
          <span className="font-bold">{food} / {paxCount}</span>
        </div>
        <div
          className={`px-2.5 py-1.5 rounded-lg border flex justify-between items-center ${
            drink >= paxCount && paxCount > 0
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-amber-50/70 border-amber-200 text-stone-700'
          }`}
        >
          <span className="font-medium">Kuota Minuman</span>
          <span className="font-bold">{drink} / {paxCount}</span>
        </div>
      </div>

      {/* Pilihan Food Included */}
      <div>
        <p className="text-xs font-bold text-stone-700 mb-1.5 flex items-center gap-1">
          <Utensils className="w-3.5 h-3.5 text-red-700" /> Pilihan Food (Included Rp0)
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {PARTY_FOODS.map((m) => (
            <button
              key={m.n}
              type="button"
              onClick={() => onClickIncludedMenu('[Food]', m)}
              className="text-left p-2 rounded-lg border border-amber-200 bg-amber-50/40 hover:bg-amber-100/70 transition"
            >
              <div className="text-xs font-medium text-stone-800">{m.n}</div>
              <div className="text-[10px] text-stone-500">
                {m.o.length > 0 ? m.o.join(' / ') : 'Langsung tambah'}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Pilihan Minuman Included */}
      <div>
        <p className="text-xs font-bold text-stone-700 mb-1.5 flex items-center gap-1">
          <Coffee className="w-3.5 h-3.5 text-red-700" /> Pilihan Minuman (Included Rp0)
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {PARTY_DRINKS.map((m) => (
            <button
              key={m.n}
              type="button"
              onClick={() => onClickIncludedMenu('[Minuman]', m)}
              className="text-left p-2 rounded-lg border border-amber-200 bg-amber-50/40 hover:bg-amber-100/70 transition"
            >
              <div className="text-xs font-medium text-stone-800">{m.n}</div>
              <div className="text-[10px] text-stone-500">
                {m.o.length > 0 ? m.o.join(' / ') : 'Langsung tambah'}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Additional Services */}
      <div>
        <p className="text-xs font-bold text-stone-700 mb-1.5 flex items-center gap-1">
          <PlusCircle className="w-3.5 h-3.5 text-red-700" /> Additional Services
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {PARTY_ADDONS.map((addon) => (
            <button
              key={addon.n}
              type="button"
              onClick={() => onAddAddon(addon.n, addon.p)}
              className="text-left p-2 rounded-lg border border-amber-200 bg-white hover:bg-amber-50 transition"
            >
              <div className="text-xs font-medium text-stone-800">{addon.n}</div>
              <div className="text-xs font-bold text-red-700">{formatRp(addon.p)}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
