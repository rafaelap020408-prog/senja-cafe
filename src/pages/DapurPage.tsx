import React, { useEffect, useState } from 'react';
import { KitchenOrder, UserRole } from '../types/index.ts';
import {
  Clock,
  CheckCircle2,
  Play,
  Plus,
  Info,
  ChefHat
} from 'lucide-react';

interface DapurPageProps {
  orders: KitchenOrder[];
  onUpdateOrders: (orders: KitchenOrder[]) => void;
  currentRole: UserRole;
  onSimulateIncomingOrder: () => void;
}

type MobileColumnFilter = 'Semua' | 'Konfirmasi Pesanan' | 'Menunggu' | 'Dibuat' | 'Selesai';

export const DapurPage: React.FC<DapurPageProps> = ({
  orders,
  onUpdateOrders,
  onSimulateIncomingOrder,
}) => {
  const [mobileColumnFilter, setMobileColumnFilter] = useState<MobileColumnFilter>('Semua');
  // 5-second interval timer for "Konfirmasi Pesanan" cards as specified in Section 3.2, 4.5 & 6
  useEffect(() => {
    const interval = setInterval(() => {
      let hasChanges = false;

      const updated = orders.map((ord) => {
        if (ord.status === 'Konfirmasi Pesanan' && ord.timerActive) {
          if (ord.timerRemaining > 1) {
            hasChanges = true;
            return { ...ord, timerRemaining: ord.timerRemaining - 1 };
          } else {
            // Auto transition to "Menunggu" after 5 seconds of no confirmation!
            hasChanges = true;
            return {
              ...ord,
              status: 'Menunggu' as const,
              timerRemaining: 0,
              timerActive: false,
            };
          }
        }
        return ord;
      });

      if (hasChanges) {
        onUpdateOrders(updated);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [orders, onUpdateOrders]);

  // Action: Move to "Dibuat"
  const handleConfirmOrder = (orderId: string) => {
    const updated = orders.map((ord) => {
      if (ord.id === orderId) {
        return {
          ...ord,
          status: 'Dibuat' as const,
          timerActive: false,
        };
      }
      return ord;
    });
    onUpdateOrders(updated);
  };

  // Action: Move to "Selesai"
  const handleMarkFinished = (orderId: string) => {
    const updated = orders.map((ord) => {
      if (ord.id === orderId) {
        return {
          ...ord,
          status: 'Selesai' as const,
          timerActive: false,
          completedAt: new Date().toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        };
      }
      return ord;
    });
    onUpdateOrders(updated);
  };

  // Clear completed orders if desired
  const handleClearCompleted = () => {
    const updated = orders.filter((ord) => ord.status !== 'Selesai');
    onUpdateOrders(updated);
  };

  // Filter columns
  const konfirmasiOrders = orders.filter((o) => o.status === 'Konfirmasi Pesanan');
  const menungguOrders = orders.filter((o) => o.status === 'Menunggu');
  const dibuatOrders = orders.filter((o) => o.status === 'Dibuat');
  const selesaiOrders = orders.filter((o) => o.status === 'Selesai');

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#D8CFC4]">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-[#2B1D14]">
            Dapur
          </h1>
          <p className="text-xs text-stone-600 mt-0.5">
            Kitchen Display System (KDS) untuk memantau urutan pesanan dan kemajuan masakan secara real-time.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#2E7D32] text-white">
            <ChefHat className="w-3.5 h-3.5" />
            Akses: Dapur &amp; Owner
          </span>
          <button
            type="button"
            onClick={onSimulateIncomingOrder}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#8B5E3C] hover:bg-[#6F472B] text-white shadow-xs transition active:scale-95 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Simulasi Pesanan Baru</span>
          </button>
        </div>
      </div>

      {/* Banner */}
      <div className="bg-[#FAF6F1] border border-[#D8CFC4] rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-[#2B1D14]">
        <div className="flex items-start sm:items-center gap-2">
          <Info className="w-4 h-4 text-[#8B5E3C] shrink-0 mt-0.5 sm:mt-0" />
          <span className="font-medium leading-relaxed">
            Pesanan masuk dari kasir sesuai urutan. Belum dikonfirmasi setelah 5 detik: otomatis pindah ke Menunggu.
          </span>
        </div>
        {selesaiOrders.length > 0 && (
          <button
            type="button"
            onClick={handleClearCompleted}
            className="text-[11px] text-stone-600 hover:text-stone-900 underline shrink-0 self-end sm:self-auto cursor-pointer"
          >
            Bersihkan Selesai
          </button>
        )}
      </div>

      {/* Mobile Kanban Filter Strip (< md) */}
      <div className="md:hidden flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { key: 'Semua', label: `Semua (${orders.length})` },
            { key: 'Konfirmasi Pesanan', label: `Konfirmasi (${konfirmasiOrders.length})` },
            { key: 'Menunggu', label: `Menunggu (${menungguOrders.length})` },
            { key: 'Dibuat', label: `Dibuat (${dibuatOrders.length})` },
            { key: 'Selesai', label: `Selesai (${selesaiOrders.length})` },
          ] as { key: MobileColumnFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setMobileColumnFilter(tab.key)}
            className={`px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
              mobileColumnFilter === tab.key
                ? 'bg-[#8B5E3C] text-white shadow-xs'
                : 'bg-white text-stone-700 border border-[#D8CFC4] hover:bg-[#FAF6F1]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Four-Column Kanban Layout (CSS Grid) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {/* Column 1: Konfirmasi Pesanan */}
        <div
          className={`bg-stone-50 rounded-xl border border-[#D8CFC4] overflow-hidden flex-col ${
            mobileColumnFilter === 'Semua' || mobileColumnFilter === 'Konfirmasi Pesanan'
              ? 'flex'
              : 'hidden md:flex'
          }`}
        >
          <div className="bg-[#D97706] text-white p-3 flex items-center justify-between">
            <h2 className="font-heading font-bold text-xs uppercase tracking-wide">
              Konfirmasi Pesanan
            </h2>
            <span className="w-5 h-5 rounded-full bg-white/20 text-white flex items-center justify-center text-[11px] font-bold tabular-nums">
              {konfirmasiOrders.length}
            </span>
          </div>

          <div className="p-3 space-y-3 min-h-[140px] md:min-h-[340px] max-h-[560px] overflow-y-auto">
            {konfirmasiOrders.length === 0 ? (
              <div className="text-center py-8 md:py-12 text-stone-400 text-xs">
                Tidak ada pesanan menunggu konfirmasi.
              </div>
            ) : (
              konfirmasiOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="bg-white rounded-lg p-3.5 border-2 border-[#D97706] shadow-xs space-y-2.5 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-stone-900">
                      {ord.orderNumber} &bull; {ord.customerName}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 font-mono">
                      <Clock className="w-3 h-3 text-amber-700" />
                      Timer 00:0{ord.timerRemaining}
                    </span>
                  </div>

                  <div className="space-y-1.5 py-1.5 border-y border-stone-100 text-xs text-stone-700">
                    {ord.items.map((it, idx) => (
                      <div key={idx}>
                        <div className="font-medium">
                          {it.qty}x {it.nama}
                        </div>
                        {it.note && (
                          <div className="text-[11px] text-[#8B5E3C] bg-[#FAF6F1] border border-[#D8CFC4]/80 rounded px-2 py-0.5 mt-0.5 italic break-words">
                            Catatan: {it.note}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleConfirmOrder(ord.id)}
                    className="w-full py-1.5 bg-[#8B5E3C] hover:bg-[#6F472B] text-white rounded-md text-xs font-semibold shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    <span>Konfirmasi</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 2: Menunggu */}
        <div
          className={`bg-stone-50 rounded-xl border border-[#D8CFC4] overflow-hidden flex-col ${
            mobileColumnFilter === 'Semua' || mobileColumnFilter === 'Menunggu'
              ? 'flex'
              : 'hidden md:flex'
          }`}
        >
          <div className="bg-[#B45309] text-white p-3 flex items-center justify-between">
            <h2 className="font-heading font-bold text-xs uppercase tracking-wide">
              Menunggu
            </h2>
            <span className="w-5 h-5 rounded-full bg-white/20 text-white flex items-center justify-center text-[11px] font-bold tabular-nums">
              {menungguOrders.length}
            </span>
          </div>

          <div className="p-3 space-y-3 min-h-[140px] md:min-h-[340px] max-h-[560px] overflow-y-auto">
            {menungguOrders.length === 0 ? (
              <div className="text-center py-8 md:py-12 text-stone-400 text-xs">
                Antrian kosong.
              </div>
            ) : (
              menungguOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="bg-white rounded-lg p-3.5 border border-stone-200 shadow-xs space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-stone-900">
                      {ord.orderNumber} &bull; {ord.customerName}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-stone-100 text-stone-700">
                      Menunggu
                    </span>
                  </div>

                  <div className="space-y-1.5 py-1.5 border-y border-stone-100 text-xs text-stone-700">
                    {ord.items.map((it, idx) => (
                      <div key={idx}>
                        <div className="font-medium">
                          {it.qty}x {it.nama}
                        </div>
                        {it.note && (
                          <div className="text-[11px] text-[#8B5E3C] bg-[#FAF6F1] border border-[#D8CFC4]/80 rounded px-2 py-0.5 mt-0.5 italic break-words">
                            Catatan: {it.note}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleConfirmOrder(ord.id)}
                    className="w-full py-1.5 bg-[#8B5E3C] hover:bg-[#6F472B] text-white rounded-md text-xs font-semibold shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    <span>Konfirmasi</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 3: Dibuat */}
        <div
          className={`bg-stone-50 rounded-xl border border-[#D8CFC4] overflow-hidden flex-col ${
            mobileColumnFilter === 'Semua' || mobileColumnFilter === 'Dibuat'
              ? 'flex'
              : 'hidden md:flex'
          }`}
        >
          <div className="bg-[#8B5E3C] text-white p-3 flex items-center justify-between">
            <h2 className="font-heading font-bold text-xs uppercase tracking-wide">
              Dibuat
            </h2>
            <span className="w-5 h-5 rounded-full bg-white/20 text-white flex items-center justify-center text-[11px] font-bold tabular-nums">
              {dibuatOrders.length}
            </span>
          </div>

          <div className="p-3 space-y-3 min-h-[140px] md:min-h-[340px] max-h-[560px] overflow-y-auto">
            {dibuatOrders.length === 0 ? (
              <div className="text-center py-8 md:py-12 text-stone-400 text-xs">
                Tidak ada pesanan sedang diracik.
              </div>
            ) : (
              dibuatOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="bg-white rounded-lg p-3.5 border border-[#8B5E3C]/40 shadow-xs space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-stone-900">
                      {ord.orderNumber} &bull; {ord.customerName}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                      Sedang dibuat
                    </span>
                  </div>

                  <div className="space-y-1.5 py-1.5 border-y border-stone-100 text-xs text-stone-700">
                    {ord.items.map((it, idx) => (
                      <div key={idx}>
                        <div className="font-medium">
                          {it.qty}x {it.nama}
                        </div>
                        {it.note && (
                          <div className="text-[11px] text-[#8B5E3C] bg-[#FAF6F1] border border-[#D8CFC4]/80 rounded px-2 py-0.5 mt-0.5 italic break-words">
                            Catatan: {it.note}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleMarkFinished(ord.id)}
                    className="w-full py-1.5 bg-[#2E7D32] hover:bg-[#1B5E20] text-white rounded-md text-xs font-semibold shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Tandai Selesai</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 4: Selesai */}
        <div
          className={`bg-stone-50 rounded-xl border border-[#D8CFC4] overflow-hidden flex-col ${
            mobileColumnFilter === 'Semua' || mobileColumnFilter === 'Selesai'
              ? 'flex'
              : 'hidden md:flex'
          }`}
        >
          <div className="bg-[#2E7D32] text-white p-3 flex items-center justify-between">
            <h2 className="font-heading font-bold text-xs uppercase tracking-wide">
              Selesai
            </h2>
            <span className="w-5 h-5 rounded-full bg-white/20 text-white flex items-center justify-center text-[11px] font-bold tabular-nums">
              {selesaiOrders.length}
            </span>
          </div>

          <div className="p-3 space-y-3 min-h-[140px] md:min-h-[340px] max-h-[560px] overflow-y-auto">
            {selesaiOrders.length === 0 ? (
              <div className="text-center py-8 md:py-12 text-stone-400 text-xs">
                Belum ada pesanan diselesaikan hari ini.
              </div>
            ) : (
              selesaiOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="bg-white rounded-lg p-3.5 border border-emerald-200 shadow-xs space-y-2 opacity-90"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-stone-900">
                      {ord.orderNumber} &bull; {ord.customerName}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                      Selesai {ord.completedAt ? `(${ord.completedAt})` : ''}
                    </span>
                  </div>

                  <div className="space-y-1.5 py-1.5 border-y border-stone-100 text-xs text-stone-600">
                    {ord.items.map((it, idx) => (
                      <div key={idx}>
                        <div className="line-through text-stone-400">
                          {it.qty}x {it.nama}
                        </div>
                        {it.note && (
                          <div className="text-[10px] text-stone-400 italic pl-2">
                            Catatan: {it.note}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="text-[10px] text-emerald-700 flex items-center gap-1 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Pesanan siap disajikan ke meja</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Alur Status Note */}
      <div className="p-3 bg-[#FAF6F1] border border-[#D8CFC4] rounded-xl text-center text-xs text-stone-700">
        <p className="font-medium">
          Alur status: <strong>Konfirmasi Pesanan</strong> &gt; (5 detik belum ada konfirmasi) <strong>Menunggu</strong> &gt; setelah konfirmasi &gt; <strong>Dibuat</strong> &gt; <strong>Selesai</strong>
        </p>
      </div>
    </div>
  );
};
