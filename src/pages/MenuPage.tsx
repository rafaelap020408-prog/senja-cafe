import React, { useState } from 'react';
import { MenuItem, MenuCategory } from '../types/index.ts';
import { formatIDR } from '../utils/storage.ts';
import {
  Search,
  PlusCircle,
  Edit2,
  CheckCircle2,
  AlertCircle,
  Info,
  ShieldCheck,
  Save,
  Tag
} from 'lucide-react';

interface MenuPageProps {
  menuItems: MenuItem[];
  onUpdateMenu: (items: MenuItem[]) => void;
}

export const MenuPage: React.FC<MenuPageProps> = ({ menuItems, onUpdateMenu }) => {
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterQuery, setFilterQuery] = useState('');

  // Form: Buat Menu Baru
  const [newJenis, setNewJenis] = useState<MenuCategory>('Minuman');
  const [newNama, setNewNama] = useState('');
  const [newPK, setNewPK] = useState('');
  const [newHarga, setNewHarga] = useState('');
  const [newStok, setNewStok] = useState('');
  const [createFeedback, setCreateFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form: Edit Menu
  const [selectedItemPK, setSelectedItemPK] = useState<string>(
    menuItems.length > 0 ? menuItems[0].primaryKey : ''
  );
  const [editTargetField, setEditTargetField] = useState<'Stock' | 'Primary Key' | 'Nama Menu'>('Stock');
  const [editValue, setEditValue] = useState<string>('');
  const [editFeedback, setEditFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const selectedItem = menuItems.find((item) => item.primaryKey === selectedItemPK) || menuItems[0];

  // Search filtering
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFilterQuery(searchQuery.trim().toLowerCase());
  };

  const handleSearchReset = () => {
    setSearchQuery('');
    setFilterQuery('');
  };

  const filteredItems = menuItems.filter((item) => {
    if (!filterQuery) return true;
    return (
      item.nama.toLowerCase().includes(filterQuery) ||
      item.primaryKey.toLowerCase().includes(filterQuery) ||
      item.jenis.toLowerCase().includes(filterQuery)
    );
  });

  // Handler: Buat Menu Baru
  const handleCreateMenu = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateFeedback(null);

    const trimmedPK = newPK.trim().toUpperCase();
    const trimmedNama = newNama.trim();
    const parsedHarga = parseInt(newHarga, 10);
    const parsedStok = parseInt(newStok, 10);

    if (!trimmedNama || !trimmedPK || isNaN(parsedStok) || isNaN(parsedHarga)) {
      setCreateFeedback({
        type: 'error',
        message: 'Harap lengkapi semua data dengan benar!',
      });
      return;
    }

    // Check unique Primary Key
    const isDuplicate = menuItems.some(
      (m) => m.primaryKey.toUpperCase() === trimmedPK
    );

    if (isDuplicate) {
      setCreateFeedback({
        type: 'error',
        message: `Primary Key "${trimmedPK}" sudah digunakan! Primary Key harus unik.`,
      });
      return;
    }

    const newItem: MenuItem = {
      id: `item-${Date.now()}`,
      primaryKey: trimmedPK,
      nama: trimmedNama,
      jenis: newJenis,
      harga: Math.max(0, parsedHarga),
      stok: Math.max(0, parsedStok),
    };

    const updated = [...menuItems, newItem];
    onUpdateMenu(updated);

    // Reset create form
    setNewNama('');
    setNewPK('');
    setNewHarga('');
    setNewStok('');
    setCreateFeedback({
      type: 'success',
      message: `Menu "${trimmedNama}" (${trimmedPK}) berhasil ditambahkan!`,
    });

    setTimeout(() => setCreateFeedback(null), 4000);
  };

  // Handler: Edit Menu
  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setEditFeedback(null);

    if (!selectedItem) {
      setEditFeedback({ type: 'error', message: 'Pilih menu yang akan diedit terlebih dahulu.' });
      return;
    }

    if (!editValue.trim()) {
      setEditFeedback({ type: 'error', message: `Nilai baru untuk ${editTargetField} tidak boleh kosong.` });
      return;
    }

    let updatedList = [...menuItems];
    const index = updatedList.findIndex((m) => m.id === selectedItem.id);
    if (index === -1) return;

    if (editTargetField === 'Stock') {
      const num = parseInt(editValue, 10);
      if (isNaN(num) || num < 0) {
        setEditFeedback({ type: 'error', message: 'Jumlah stok harus angka positif!' });
        return;
      }
      updatedList[index] = { ...updatedList[index], stok: num };
      setEditFeedback({ type: 'success', message: `Stok ${selectedItem.nama} berhasil diubah menjadi ${num}.` });
    } else if (editTargetField === 'Primary Key') {
      const newPKUpper = editValue.trim().toUpperCase();
      const duplicate = updatedList.some(
        (m) => m.id !== selectedItem.id && m.primaryKey.toUpperCase() === newPKUpper
      );
      if (duplicate) {
        setEditFeedback({ type: 'error', message: `Primary Key "${newPKUpper}" sudah dipakai menu lain!` });
        return;
      }
      updatedList[index] = { ...updatedList[index], primaryKey: newPKUpper };
      setSelectedItemPK(newPKUpper);
      setEditFeedback({ type: 'success', message: `Primary Key berhasil diubah menjadi ${newPKUpper}.` });
    } else if (editTargetField === 'Nama Menu') {
      const newNameClean = editValue.trim();
      updatedList[index] = { ...updatedList[index], nama: newNameClean };
      setEditFeedback({ type: 'success', message: `Nama menu berhasil diubah menjadi "${newNameClean}".` });
    }

    onUpdateMenu(updatedList);
    setEditValue('');
    setTimeout(() => setEditFeedback(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#D8CFC4]">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-[#2B1D14]">
            Menu &amp; Primary Key
          </h1>
          <p className="text-xs text-stone-600 mt-0.5">
            Kelola master data menu, keunikan Primary Key, dan penyesuaian stok.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#8B5E3C] text-white">
            <ShieldCheck className="w-3.5 h-3.5" />
            Akses: Owner
          </span>
        </div>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2 max-w-2xl">
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (!e.target.value) setFilterQuery('');
            }}
            placeholder="Masukkan Nama Menu atau Primary Key"
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#D8CFC4] rounded-lg text-sm placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] focus:border-[#8B5E3C] transition shadow-xs"
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="submit"
            className="flex-1 sm:flex-initial px-5 py-2.5 min-h-[40px] bg-[#8B5E3C] hover:bg-[#6F472B] text-white text-xs font-semibold rounded-lg shadow-sm transition active:scale-95 shrink-0 cursor-pointer"
          >
            Cari
          </button>
          {filterQuery && (
            <button
              type="button"
              onClick={handleSearchReset}
              className="px-3.5 py-2.5 min-h-[40px] bg-stone-200 hover:bg-stone-300 text-stone-700 text-xs font-medium rounded-lg transition shrink-0 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </form>

      {/* Grid: 2 Cards (Buat Menu Baru & Edit Menu) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Card: Buat Menu Baru */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-[#D8CFC4] p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 pb-3 mb-4 border-b border-stone-200">
              <PlusCircle className="w-5 h-5 text-[#8B5E3C]" />
              <h2 className="font-heading font-bold text-base text-[#2B1D14]">
                Buat Menu Baru
              </h2>
            </div>

            {createFeedback && (
              <div
                className={`mb-4 p-3 rounded-lg text-xs flex items-start gap-2 ${
                  createFeedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-red-50 text-red-800 border border-red-200'
                }`}
              >
                {createFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                )}
                <span>{createFeedback.message}</span>
              </div>
            )}

            <form onSubmit={handleCreateMenu} className="space-y-4">
              {/* Jenis Menu Selector Chips */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Jenis Menu
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 bg-[#FAF6F1] rounded-lg border border-[#D8CFC4]">
                  {(['Minuman', 'Makanan Ringan', 'Makanan Berat'] as MenuCategory[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setNewJenis(cat);
                        // Auto suggest prefix
                        if (!newPK) {
                          if (cat === 'Minuman') setNewPK('MN-');
                          else if (cat === 'Makanan Ringan') setNewPK('MR-');
                          else setNewPK('MB-');
                        }
                      }}
                      className={`py-2 px-2.5 rounded-md text-xs font-medium transition text-center whitespace-nowrap cursor-pointer ${
                        newJenis === cat
                          ? 'bg-[#8B5E3C] text-white shadow-xs font-semibold'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Nama Menu */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Nama Menu
                </label>
                <input
                  type="text"
                  value={newNama}
                  onChange={(e) => setNewNama(e.target.value)}
                  placeholder="cth. Es Kopi Susu"
                  required
                  className="w-full px-3 py-2 bg-stone-50 border border-[#D8CFC4] rounded-lg text-xs placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] focus:bg-white transition"
                />
              </div>

              {/* Primary Key */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-stone-700">
                    Primary Key
                  </label>
                  <span className="text-[10px] text-amber-700 font-medium">
                    Harus unik (cth. MN-001)
                  </span>
                </div>
                <input
                  type="text"
                  value={newPK}
                  onChange={(e) => setNewPK(e.target.value.toUpperCase())}
                  placeholder="cth. MN-001"
                  required
                  className="w-full px-3 py-2 bg-stone-50 border border-[#D8CFC4] rounded-lg text-xs font-mono uppercase placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] focus:bg-white transition"
                />
              </div>

              {/* Harga & Stock Awal in 2 columns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Harga (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    value={newHarga}
                    onChange={(e) => setNewHarga(e.target.value)}
                    placeholder="cth. 25000"
                    required
                    className="w-full px-3 py-2 bg-stone-50 border border-[#D8CFC4] rounded-lg text-xs placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] focus:bg-white transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Stock Awal
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={newStok}
                    onChange={(e) => setNewStok(e.target.value)}
                    placeholder="cth. 24"
                    required
                    className="w-full px-3 py-2 bg-stone-50 border border-[#D8CFC4] rounded-lg text-xs placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] focus:bg-white transition"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="w-full py-2.5 mt-2 bg-[#8B5E3C] hover:bg-[#6F472B] text-white text-xs font-semibold rounded-lg shadow-sm transition active:scale-98 flex items-center justify-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Menu Baru</span>
              </button>
            </form>
          </div>
        </div>

        {/* Right Card: Edit Menu & Table */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#D8CFC4] p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-[#8B5E3C]" />
                <h2 className="font-heading font-bold text-base text-[#2B1D14]">
                  Edit Menu
                </h2>
              </div>
              <span className="text-[11px] text-stone-500">
                {filteredItems.length} menu terdaftar
              </span>
            </div>

            {/* Mobile Menu Items Card List (< md) */}
            <div className="md:hidden space-y-2 mb-5 max-h-72 overflow-y-auto pr-1">
              {filteredItems.length === 0 ? (
                <div className="py-6 text-center text-stone-500 text-xs border border-[#D8CFC4] rounded-lg">
                  Tidak ada menu yang sesuai pencarian.
                </div>
              ) : (
                filteredItems.map((item) => {
                  const isSelected = selectedItem?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedItemPK(item.primaryKey);
                        setEditFeedback(null);
                      }}
                      className={`w-full text-left p-3 rounded-lg border transition cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-[#FAF6F1] border-[#8B5E3C] ring-1 ring-[#8B5E3C]'
                          : 'bg-white border-[#D8CFC4] hover:bg-stone-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#8B5E3C]">
                            {item.primaryKey}
                          </span>
                          <span className="text-xs font-semibold text-stone-900 truncate">
                            {item.nama}
                          </span>
                        </div>
                        <div className="text-[11px] text-stone-600 mt-0.5 tabular-nums">
                          {item.jenis} &middot; {formatIDR(item.harga)} &middot;{' '}
                          <span className={item.stok <= 5 ? 'text-[#C62828] font-bold' : 'font-semibold'}>
                            Stok: {item.stok}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold shrink-0 ${
                          isSelected ? 'bg-[#8B5E3C] text-white' : 'bg-stone-100 text-stone-700'
                        }`}
                      >
                        {isSelected ? 'Dipilih' : 'Edit'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {/* Desktop Menu Items Table (md+) */}
            <div className="hidden md:block overflow-x-auto border border-[#D8CFC4] rounded-lg mb-5 max-h-56 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF6F1] text-stone-700 font-semibold sticky top-0 border-b border-[#D8CFC4]">
                  <tr>
                    <th className="py-2 px-3">PK</th>
                    <th className="py-2 px-3">Nama Menu</th>
                    <th className="py-2 px-3">Jenis</th>
                    <th className="py-2 px-3 text-right">Harga</th>
                    <th className="py-2 px-3 text-right">Stok</th>
                    <th className="py-2 px-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-stone-500 text-xs">
                        Tidak ada menu yang sesuai pencarian.
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => {
                      const isSelected = selectedItem?.id === item.id;
                      return (
                        <tr
                          key={item.id}
                          onClick={() => {
                            setSelectedItemPK(item.primaryKey);
                            setEditFeedback(null);
                          }}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-[#FAF6F1] font-medium' : 'hover:bg-stone-50'
                          }`}
                        >
                          <td className="py-2 px-3 font-mono font-bold text-[#8B5E3C]">
                            {item.primaryKey}
                          </td>
                          <td className="py-2 px-3 text-stone-900">{item.nama}</td>
                          <td className="py-2 px-3 text-stone-600">
                            <span className="text-[11px]">{item.jenis}</span>
                          </td>
                          <td className="py-2 px-3 text-right tabular-nums text-stone-700">
                            {formatIDR(item.harga)}
                          </td>
                          <td className="py-2 px-3 text-right font-semibold tabular-nums">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[11px] ${
                                item.stok <= 5
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-stone-100 text-stone-800'
                              }`}
                            >
                              {item.stok}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-center">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedItemPK(item.primaryKey);
                              }}
                              className={`px-2.5 py-1 rounded text-[11px] font-medium transition cursor-pointer ${
                                isSelected
                                  ? 'bg-[#8B5E3C] text-white'
                                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                              }`}
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Selected Menu Editor Form */}
            {selectedItem && (
              <div className="bg-[#FAF6F1] p-4 rounded-xl border border-[#D8CFC4] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-stone-800">
                      Edit Menu Terpilih:{' '}
                      <span className="font-mono text-[#8B5E3C] font-bold">
                        {selectedItem.primaryKey}
                      </span>{' '}
                      — {selectedItem.nama}
                    </span>
                  </div>
                  <span className="text-[11px] text-stone-500 shrink-0 tabular-nums">
                    Stok saat ini: <strong>{selectedItem.stok}</strong>
                  </span>
                </div>

                {editFeedback && (
                  <div
                    className={`p-2.5 rounded-lg text-xs flex items-center gap-2 ${
                      editFeedback.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-red-50 text-red-800 border border-red-200'
                    }`}
                  >
                    {editFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                    )}
                    <span>{editFeedback.message}</span>
                  </div>
                )}

                {/* Field selector chips */}
                <div>
                  <span className="block text-[11px] font-semibold text-stone-600 mb-1.5">
                    Yang diubah:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {(['Stock', 'Primary Key', 'Nama Menu'] as const).map((field) => (
                      <button
                        key={field}
                        type="button"
                        onClick={() => {
                          setEditTargetField(field);
                          setEditValue('');
                        }}
                        className={`px-3 py-2 min-h-[38px] rounded-lg text-xs font-medium transition cursor-pointer ${
                          editTargetField === field
                            ? 'bg-[#8B5E3C] text-white font-semibold shadow-xs'
                            : 'bg-white text-stone-700 border border-[#D8CFC4] hover:bg-stone-50'
                        }`}
                      >
                        {field}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dynamic Input based on chosen chip */}
                <form onSubmit={handleEditSubmit} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      {editTargetField === 'Stock' && 'Masukkan Jumlah Stok'}
                      {editTargetField === 'Primary Key' && 'Masukkan Primary Key'}
                      {editTargetField === 'Nama Menu' && 'Masukkan Nama Menu'}
                    </label>
                    <input
                      type={editTargetField === 'Stock' ? 'number' : 'text'}
                      min={editTargetField === 'Stock' ? '0' : undefined}
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      placeholder={
                        editTargetField === 'Stock'
                          ? `cth. ${selectedItem.stok}`
                          : editTargetField === 'Primary Key'
                          ? `cth. ${selectedItem.primaryKey}`
                          : `cth. ${selectedItem.nama}`
                      }
                      className="w-full px-3 py-2 bg-white border border-[#D8CFC4] rounded-lg text-xs placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] transition"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2 bg-[#8B5E3C] hover:bg-[#6F472B] text-white text-xs font-semibold rounded-lg shadow-sm transition active:scale-98 flex items-center justify-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan Perubahan</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Info Alert Box */}
      <div className="bg-[#FDF0DC] border border-[#D97706]/30 rounded-xl p-4 text-xs text-[#2B1D14] flex items-start gap-3">
        <Info className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-stone-900">
            Info Stok &amp; Integritas Data
          </p>
          <p className="text-stone-700 leading-relaxed">
            Jumlah stok berkurang lewat transaksi di kasir dan bertambah lewat Stock Masuk. Primary Key harus unik agar tidak terjadi duplikasi saat pencarian dan sinkronisasi pesanan ke dapur.
          </p>
        </div>
      </div>
    </div>
  );
};
