import React, { useEffect } from 'react';
import { Plus, Edit3, Trash2, X } from 'lucide-react';
import { formatRp } from '../utils/formatters';

export default function MenuTab({
  menus,
  categories,
  showMenuModal,
  setShowMenuModal,
  menuForm,
  setMenuForm,
  saving,
  openNewMenu,
  openEditMenu,
  handleSaveMenu,
  handleDeleteMenu,
}) {
  // R-32: tutup modal dengan tombol Escape
  useEffect(() => {
    if (!showMenuModal) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setShowMenuModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showMenuModal, setShowMenuModal]);

  return (
    <>
      <div className="bg-white rounded-xl border border-amber-200 p-5">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold">Daftar Menu Cale Cafe ({menus.length} item)</h2>
            <p className="text-xs text-stone-500">Perubahan langsung tersimpan ke tab Menus di Google Sheets</p>
          </div>
          <button
            onClick={openNewMenu}
            className="bg-red-700 hover:bg-red-800 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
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
                  <td className="p-3 text-stone-500">
                    {Array.isArray(m.o) && m.o.length ? m.o.join(' / ') : '-'}
                  </td>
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

      {showMenuModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleSaveMenu} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-lg">{menuForm.id ? 'Edit Menu' : 'Tambah Menu Baru'}</h3>
              <button type="button" onClick={() => setShowMenuModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold">Nama Menu *</label>
                <input
                  required
                  value={menuForm.n}
                  onChange={(e) => setMenuForm({ ...menuForm, n: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Harga (Rp) *</label>
                <input
                  type="number"
                  required
                  value={menuForm.p}
                  onChange={(e) => setMenuForm({ ...menuForm, p: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Kategori</label>
                <input
                  list="cat-list"
                  value={menuForm.c}
                  onChange={(e) => setMenuForm({ ...menuForm, c: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                />
                <datalist id="cat-list">
                  {categories.filter((c) => c !== 'Semua').map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="text-xs font-semibold">Pilihan / Opsi (pisahkan dengan /)</label>
                <input
                  value={menuForm.o}
                  onChange={(e) => setMenuForm({ ...menuForm, o: e.target.value })}
                  placeholder="Nasi putih / Daun jeruk"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t">
              <button type="button" onClick={() => setShowMenuModal(false)} className="px-4 py-2 border rounded-lg text-sm">
                Batal
              </button>
              <button type="submit" disabled={saving} className="px-4 py-2 bg-red-700 text-white rounded-lg text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600">
                {saving ? 'Menyimpan...' : 'Simpan Menu'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
