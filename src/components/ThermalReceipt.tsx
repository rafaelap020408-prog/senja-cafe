import React from 'react';
import { Transaction } from '../types/index.ts';
import { formatIDR } from '../utils/storage.ts';
import { Printer, X, CheckCircle2 } from 'lucide-react';

interface ThermalReceiptProps {
  transaction: Transaction | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ThermalReceipt: React.FC<ThermalReceiptProps> = ({
  transaction,
  isOpen,
  onClose,
}) => {
  if (!isOpen || !transaction) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full border border-stone-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="bg-[#2B1D14] text-white px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Printer className="w-4 h-4 text-[#FAF6F1]" />
            <h3 className="font-heading text-sm font-semibold text-[#FAF6F1]">
              Cetak Struk Transaksi
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-stone-300 hover:text-white p-1 rounded-md transition"
            aria-label="Tutup preview struk"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body / Receipt Paper Simulation */}
        <div className="p-4 overflow-y-auto bg-stone-100 flex justify-center">
          <div
            id="thermal-receipt-print-area"
            className="w-full max-w-[300px] bg-white p-5 shadow-sm border border-stone-300 text-xs font-mono text-stone-900 leading-tight"
          >
            {/* Cafe Logo & Header */}
            <div className="text-center pb-3 border-b border-dashed border-stone-400">
              <img
                src="/assets/aistudio/logo-senja-cafe_d421ecb6.png"
                alt="Senja Café"
                referrerPolicy="no-referrer"
                className="w-40 h-auto mx-auto mb-1.5 object-contain"
              />
              <p className="text-[10px] text-stone-600">Jl. Danau Tamblingan No. 12, Sanur</p>
              <p className="text-[10px] text-stone-600">Telp: 0812-3456-7890</p>
              <p className="text-[9px] text-stone-500 mt-1">Sistem POS Internal</p>
            </div>

            {/* Meta info */}
            <div className="py-2.5 border-b border-dashed border-stone-400 space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span>No. Pesanan:</span>
                <span className="font-bold">{transaction.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>Waktu:</span>
                <span>{transaction.timestamp}</span>
              </div>
              <div className="flex justify-between">
                <span>Pelanggan:</span>
                <span className="font-semibold">{transaction.customerName || 'Umum'}</span>
              </div>
              <div className="flex justify-between">
                <span>Kasir:</span>
                <span>{transaction.cashierRole}</span>
              </div>
            </div>

            {/* Items table */}
            <div className="py-3 border-b border-dashed border-stone-400">
              <div className="flex justify-between text-[10px] uppercase font-bold text-stone-600 mb-1.5">
                <span>Item</span>
                <span>Total</span>
              </div>
              <div className="space-y-1.5">
                {transaction.items.map((it, idx) => (
                  <div key={idx}>
                    <div className="flex justify-between font-medium">
                      <span className="truncate pr-2">{it.nama}</span>
                      <span className="shrink-0">{formatIDR(it.subtotal)}</span>
                    </div>
                    <div className="text-[10px] text-stone-500">
                      {it.quantity} x {formatIDR(it.harga)}
                    </div>
                    {it.note && (
                      <div className="text-[10px] text-stone-700 italic pl-2 border-l border-stone-400 mt-0.5 break-words">
                        Catatan: {it.note}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Total calculation */}
            <div className="py-3 border-b border-dashed border-stone-400 space-y-1 text-[11px]">
              <div className="flex justify-between text-sm font-bold pt-1">
                <span>TOTAL:</span>
                <span>{formatIDR(transaction.total)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Metode:</span>
                <span className="font-semibold">{transaction.paymentMethod}</span>
              </div>

              {transaction.paymentMethod === 'Cash' && transaction.cashReceived !== undefined && (
                <>
                  <div className="flex justify-between text-stone-600">
                    <span>Uang Diterima:</span>
                    <span>{formatIDR(transaction.cashReceived)}</span>
                  </div>
                  <div className="flex justify-between text-stone-600">
                    <span>Kembalian:</span>
                    <span>{formatIDR(transaction.cashChange || 0)}</span>
                  </div>
                </>
              )}

              <div className="flex justify-between text-stone-600">
                <span>Status Bayar:</span>
                <span className="text-emerald-700 font-bold">{transaction.paymentStatus}</span>
              </div>
            </div>

            {/* Checklist verified */}
            <div className="py-2.5 border-b border-dashed border-stone-400 text-[10px] space-y-1">
              <div className="flex items-center gap-1.5 text-stone-700">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                <span>Struk tercetak</span>
              </div>
              <div className="flex items-center gap-1.5 text-stone-700">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                <span>Struk ke customer</span>
              </div>
              <div className="flex items-center gap-1.5 text-stone-700">
                <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                <span>Stok diperbarui otomatis</span>
              </div>
            </div>

            {/* Footer note */}
            <div className="text-center pt-3 text-[10px] text-stone-600 space-y-1">
              <p className="font-semibold">Terima kasih atas kunjungan Anda!</p>
              <p>Nikmati santapan dan harimu di Senja Cafe.</p>
              <p className="text-[9px] text-stone-400">WiFi: SenjaCafe / Pass: kopisenja2026</p>
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="p-3 sm:p-4 bg-white border-t border-stone-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2.5 min-h-[40px] text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg transition cursor-pointer"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-[#8B5E3C] hover:bg-[#6F472B] rounded-lg shadow-sm transition active:scale-95 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Sekarang (Print)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
