import React, { useState } from 'react';
import { MenuItem, MenuCategory, StockHistoryItem, UserRole, WarehouseAlert } from '../types/index.ts';
import {
  PackagePlus,
  History,
  CheckCircle2,
  AlertCircle,
  Plus,
  Minus,
  Save,
  ArrowRight,
  UserCheck,
  BellRing
} from 'lucide-react';

interface StockMasukPageProps {
  menuItems: MenuItem[];
  stockHistory: StockHistoryItem[];
  warehouseAlerts: WarehouseAlert[];
  onAddStock: (itemId: string, qty: number, role: UserRole) => void;
  onResolveWarehouseAlert: (alertId: string) => void;
  currentRole: UserRole;
}

export const StockMasukPage: React.FC<StockMasukPageProps> = ({
  menuItems,
  stockHistory,
  warehouseAlerts,
  onAddStock,
  onResolveWarehouseAlert,
  currentRole,
}) => {
  // Step 1: Category selection
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory>('Minuman');

  // Step 2: Selected menu item
  const [selectedItemPK, setSelectedItemPK] = useState<string>('MN-001');
  const [filterMenuQuery, setFilterMenuQuery] = useState('');

  // Step 3: Quantity to add with stepper
  const [quantityToAdd, setQuantityToAdd] = useState<number>(24);

  // Feedback state
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Filter items in the chosen category
  const categoryItems = menuItems.filter((item) => item.jenis === selectedCategory);

  // Active selected item
  const activeItem =
    categoryItems.find((item) => item.primaryKey === selectedItemPK) ||
    categoryItems[0] ||
    menuItems[0];

  const currentStock = activeItem ? activeItem.stok : 0;
  const newProjectedStock = currentStock + (quantityToAdd || 0);

  // Stepper handlers
  const handleStep = (delta: number) => {
    setQuantityToAdd((prev) => Math.max(1, prev + delta));
  };

  const handleSaveStock = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!activeItem) {
      setFeedback({ type: 'error', message: 'Pilih item menu terlebih dahulu!' });
      return;
    }

    if (!quantityToAdd || quantityToAdd <= 0) {
      setFeedback({ type: 'error', message: 'Jumlah stok harus lebih besar dari 0!' });
      return;
    }

    onAddStock(activeItem.id, quantityToAdd, currentRole);

    setFeedback({
      type: 'success',
      message: `Berhasil menambahkan +${quantityToAdd} stok untuk ${activeItem.nama} (${activeItem.primaryKey}). Stok baru: ${currentStock + quantityToAdd}.`,
    });

    // Reset stepper
    setQuantityToAdd(10);
    setTimeout(() => setFeedback(null), 4000);
  };

  const pendingAlerts = warehouseAlerts.filter((a) => a.status === 'Menunggu');

  const handleSelectAlertIntoForm = (alert: WarehouseAlert) => {
    setSelectedCategory(alert.category);
    setSelectedItemPK(alert.primaryKey);
    setQuantityToAdd(alert.requestedQty);
    setFeedback(null);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#D8CFC4]">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-[#2B1D14]">
            Stock Masuk
          </h1>
          <p className="text-xs text-stone-600 mt-0.5">
            Pencatatan pengiriman barang / restock persediaan bahan &amp; menu dari supplier.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#D97706] text-white">
            <UserCheck className="w-3.5 h-3.5" />
            Akses: Kasir &amp; Owner
          </span>
        </div>
      </div>

      {/* Incoming Restock Alerts from Kasir */}
      {pendingAlerts.length > 0 && (
        <div className="bg-[#FDF0DC] border border-[#D97706]/50 rounded-xl p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BellRing className="w-4 h-4 text-[#D97706] shrink-0" />
              <h2 className="font-heading font-bold text-sm text-[#2B1D14]">
                Permintaan Restock dari Kasir ({pendingAlerts.length})
              </h2>
            </div>
            <span className="text-[11px] text-stone-600">
              Otomatis selesai saat Stock Masuk disimpan
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {pendingAlerts.map((alert) => (
              <div
                key={alert.id}
                className="bg-white rounded-lg border border-amber-300 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-1.5 font-semibold text-stone-900">
                    <span className="font-mono text-[#8B5E3C]">{alert.primaryKey}</span>
                    <span className="truncate">{alert.menuName}</span>
                  </div>
                  <div className="text-[11px] text-stone-600 tabular-nums">
                    Sisa di kasir: <strong className="text-[#C62828]">{alert.currentStock}</strong> &middot; Diminta: <strong className="text-[#2E7D32]">+{alert.requestedQty}</strong> &middot; Oleh: {alert.notifiedBy}
                  </div>
                  {alert.note && (
                    <p className="text-[11px] text-stone-500 italic truncate">
                      &quot;{alert.note}&quot;
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleSelectAlertIntoForm(alert)}
                    className="px-2.5 py-1.5 bg-[#8B5E3C] hover:bg-[#6F472B] text-white rounded-md text-[11px] font-semibold transition whitespace-nowrap cursor-pointer"
                  >
                    Isi Form
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveWarehouseAlert(alert.id)}
                    className="px-2.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-md text-[11px] font-medium transition whitespace-nowrap cursor-pointer"
                  >
                    Tandai Selesai
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Grid: 2 Cards (Input Stock Barang Masuk & Riwayat Stock Masuk) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Card: Input Stock Barang Masuk */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-[#D8CFC4] p-5 shadow-xs space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-stone-200">
            <PackagePlus className="w-5 h-5 text-[#8B5E3C]" />
            <h2 className="font-heading font-bold text-base text-[#2B1D14]">
              Input Stock Barang Masuk
            </h2>
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-lg text-xs flex items-start gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          <form onSubmit={handleSaveStock} className="space-y-4">
            {/* Step 1: Pilih Menu (Category Cards) */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                1. Pilih Menu
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(['Minuman', 'Makanan Ringan', 'Makanan Berat'] as MenuCategory[]).map((cat) => {
                  const isSelected = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat);
                        const firstInCat = menuItems.find((m) => m.jenis === cat);
                        if (firstInCat) setSelectedItemPK(firstInCat.primaryKey);
                      }}
                      className={`p-2.5 min-h-[40px] rounded-lg text-xs font-medium text-center transition cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#8B5E3C] text-white shadow-xs font-semibold'
                          : 'bg-[#FAF6F1] hover:bg-[#F1E9DF] text-stone-700 border border-[#D8CFC4]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Masukkan Nama Menu atau Primary Key */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                2. Masukkan Nama Menu atau Primary Key
              </label>

              {/* Suggestions / Dropdown List */}
              <div className="space-y-1.5 max-h-40 overflow-y-auto border border-[#D8CFC4] rounded-lg p-2 bg-[#FAF6F1]">
                {categoryItems.map((item) => {
                  const isChosen = activeItem?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedItemPK(item.primaryKey)}
                      className={`flex items-center justify-between p-2 rounded-md text-xs cursor-pointer transition ${
                        isChosen
                          ? 'bg-[#8B5E3C] text-white font-medium shadow-xs'
                          : 'hover:bg-white text-stone-800'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className={`font-mono text-[11px] font-bold ${isChosen ? 'text-stone-200' : 'text-[#8B5E3C]'}`}>
                          {item.primaryKey}
                        </span>
                        <span>{item.nama}</span>
                      </div>
                      <span className={`tabular-nums text-[11px] ${isChosen ? 'text-stone-200' : 'text-stone-500'}`}>
                        Stok: {item.stok}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Masukkan Jumlah Stok */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                3. Masukkan Jumlah Stok
              </label>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
                <div className="flex items-center bg-stone-50 border border-[#D8CFC4] rounded-lg overflow-hidden w-fit">
                  <button
                    type="button"
                    onClick={() => handleStep(-5)}
                    className="p-2.5 min-w-[40px] min-h-[40px] flex items-center justify-center hover:bg-stone-200 text-stone-600 transition cursor-pointer"
                    title="-5 stok"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    min="1"
                    value={quantityToAdd}
                    onChange={(e) => setQuantityToAdd(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="w-20 py-2 text-center text-sm font-semibold font-mono bg-transparent focus:outline-none tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => handleStep(5)}
                    className="p-2.5 min-w-[40px] min-h-[40px] flex items-center justify-center hover:bg-stone-200 text-stone-600 transition cursor-pointer"
                    title="+5 stok"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex gap-2 flex-wrap">
                  {[10, 24, 50].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setQuantityToAdd(preset)}
                      className="px-3 py-2 min-h-[38px] bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-md text-xs font-medium cursor-pointer"
                    >
                      +{preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Preview Box */}
            <div className="p-3.5 bg-[#FAF6F1] border border-[#D8CFC4] rounded-lg">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-stone-600">Proyeksi Perubahan Stok:</span>
                <span className="font-semibold text-stone-900 truncate">{activeItem?.nama}</span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 mt-2 font-mono text-sm font-bold tabular-nums">
                <div className="text-stone-700">
                  Stok saat ini: <span className="text-stone-900">{currentStock}</span>
                </div>
                <ArrowRight className="w-4 h-4 text-[#8B5E3C] shrink-0" />
                <div className="text-emerald-700">
                  Stok baru: <span className="text-emerald-900">{newProjectedStock}</span>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="w-full py-2.5 bg-[#8B5E3C] hover:bg-[#6F472B] text-white text-xs font-semibold rounded-lg shadow-sm transition active:scale-98 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Simpan Stock Masuk</span>
            </button>
          </form>

          <p className="text-[10px] text-stone-500 text-center leading-tight">
            Stok bertambah hanya lewat halaman ini, stok berkurang lewat transaksi di kasir.
          </p>
        </div>

        {/* Right Card: Riwayat Stock Masuk */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-[#D8CFC4] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-stone-200">
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-[#8B5E3C]" />
              <h2 className="font-heading font-bold text-base text-[#2B1D14]">
                Riwayat Stock Masuk
              </h2>
            </div>
            <span className="text-[11px] text-stone-500">
              {stockHistory.length} transaksi tercatat
            </span>
          </div>

          {/* Mobile Stock History List (< sm) */}
          <div className="sm:hidden space-y-2 max-h-[420px] overflow-y-auto">
            {stockHistory.length === 0 ? (
              <div className="py-8 text-center text-stone-400 text-xs border border-[#D8CFC4] rounded-lg">
                Belum ada riwayat stock masuk.
              </div>
            ) : (
              stockHistory.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-lg border border-[#D8CFC4] bg-[#FAF6F1]/50 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-stone-900 truncate">{item.menuName}</div>
                    <div className="text-[11px] text-stone-500 mt-0.5">
                      <span className="font-mono text-[#8B5E3C]">{item.primaryKey}</span>
                      {' · '}
                      <span>{item.tanggal}</span>
                      {' · '}
                      <span>Oleh: {item.oleh}</span>
                    </div>
                  </div>
                  <span className="font-bold text-sm text-emerald-700 tabular-nums shrink-0">
                    +{item.jumlah}
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Tablet/Desktop Stock History Table (sm+) */}
          <div className="hidden sm:block overflow-x-auto border border-[#D8CFC4] rounded-lg max-h-[460px] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF6F1] text-stone-700 font-semibold sticky top-0 border-b border-[#D8CFC4]">
                <tr>
                  <th className="py-2.5 px-3">Tanggal</th>
                  <th className="py-2.5 px-3">Menu</th>
                  <th className="py-2.5 px-3 text-right">Jml</th>
                  <th className="py-2.5 px-3 text-right">Oleh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200">
                {stockHistory.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-stone-400 text-xs">
                      Belum ada riwayat stock masuk.
                    </td>
                  </tr>
                ) : (
                  stockHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-stone-50 transition-colors">
                      <td className="py-2.5 px-3 font-medium text-stone-700 whitespace-nowrap">
                        {item.tanggal}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-stone-900">{item.menuName}</div>
                        <div className="font-mono text-[10px] text-stone-400">
                          {item.primaryKey}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-700 tabular-nums">
                        +{item.jumlah}
                      </td>
                      <td className="py-2.5 px-3 text-right font-medium text-stone-600 whitespace-nowrap">
                        {item.oleh}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
