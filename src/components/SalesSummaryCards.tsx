import React, { useMemo } from 'react';
import { Transaction } from '../types/index.ts';
import { formatIDR, getLocalDateKey } from '../utils/storage.ts';
import { Wallet, ReceiptText, Award } from 'lucide-react';

interface SalesSummaryCardsProps {
  transactions: Transaction[];
}

interface ProductSalesAggregate {
  primaryKey: string;
  nama: string;
  totalQty: number;
  totalRevenue: number;
  orderCount: number;
}

export const SalesSummaryCards: React.FC<SalesSummaryCardsProps> = ({
  transactions,
}) => {
  const summary = useMemo(() => {
    const todayKey = getLocalDateKey(new Date());

    const todayTransactions = transactions.filter(
      (tx) => (tx.dateKey || todayKey) === todayKey
    );
    const todaySuccessful = todayTransactions.filter(
      (tx) => tx.paymentStatus === 'Berhasil'
    );
    const todayFailed = todayTransactions.filter(
      (tx) => tx.paymentStatus === 'Tidak Berhasil'
    );

    const todayRevenue = todaySuccessful.reduce((sum, tx) => sum + tx.total, 0);
    const todayItemsSold = todaySuccessful.reduce(
      (sum, tx) =>
        sum + tx.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
      0
    );

    const allSuccessful = transactions.filter(
      (tx) => tx.paymentStatus === 'Berhasil'
    );

    // Aggregate best-selling product across all recorded successful transactions
    const productMap = new Map<string, ProductSalesAggregate>();
    allSuccessful.forEach((tx) => {
      const seenInTx = new Set<string>();
      tx.items.forEach((item) => {
        const key = item.primaryKey || item.nama;
        const existing = productMap.get(key);
        if (existing) {
          existing.totalQty += item.quantity;
          existing.totalRevenue += item.subtotal;
          if (!seenInTx.has(key)) {
            existing.orderCount += 1;
            seenInTx.add(key);
          }
        } else {
          productMap.set(key, {
            primaryKey: item.primaryKey,
            nama: item.nama,
            totalQty: item.quantity,
            totalRevenue: item.subtotal,
            orderCount: 1,
          });
          seenInTx.add(key);
        }
      });
    });

    const rankedProducts = Array.from(productMap.values()).sort((a, b) => {
      if (b.totalQty !== a.totalQty) return b.totalQty - a.totalQty;
      return b.totalRevenue - a.totalRevenue;
    });

    const bestSeller = rankedProducts.length > 0 ? rankedProducts[0] : null;
    const runnerUp = rankedProducts.length > 1 ? rankedProducts[1] : null;

    return {
      todayRevenue,
      todayProcessedCount: todayTransactions.length,
      todaySuccessCount: todaySuccessful.length,
      todayFailedCount: todayFailed.length,
      todayItemsSold,
      totalTransactionsCount: transactions.length,
      bestSeller,
      runnerUp,
    };
  }, [transactions]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
      {/* Card 1: Total Pendapatan Hari Ini */}
      <div className="bg-white rounded-xl border border-[#D8CFC4] p-4 sm:p-5 flex flex-col justify-between gap-2.5 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-stone-600">
            Total Pendapatan Hari Ini
          </span>
          <Wallet className="w-4 h-4 text-[#8B5E3C] shrink-0" />
        </div>

        <div className="min-w-0">
          <div className="text-xl sm:text-2xl font-heading font-bold text-[#8B5E3C] tabular-nums truncate">
            {formatIDR(summary.todayRevenue)}
          </div>
          <div className="flex items-center gap-2 text-xs text-stone-600 mt-1.5 flex-wrap tabular-nums">
            <span>{summary.todaySuccessCount} transaksi berhasil</span>
            <span className="text-stone-300" aria-hidden="true">&middot;</span>
            <span>{summary.todayItemsSold} item terjual</span>
          </div>
        </div>
      </div>

      {/* Card 2: Jumlah Transaksi yang Diproses */}
      <div className="bg-white rounded-xl border border-[#D8CFC4] p-4 sm:p-5 flex flex-col justify-between gap-2.5 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-stone-600">
            Jumlah Transaksi Diproses
          </span>
          <ReceiptText className="w-4 h-4 text-[#2B1D14] shrink-0" />
        </div>

        <div className="min-w-0">
          <div className="text-xl sm:text-2xl font-heading font-bold text-[#2B1D14] tabular-nums">
            {summary.todayProcessedCount}{' '}
            <span className="text-sm font-medium text-stone-500">hari ini</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-stone-600 mt-1.5 flex-wrap tabular-nums">
            <span className="text-[#2E7D32] font-medium">
              {summary.todaySuccessCount} berhasil
            </span>
            <span className="text-stone-300" aria-hidden="true">&middot;</span>
            <span className={summary.todayFailedCount > 0 ? 'text-[#C62828] font-medium' : ''}>
              {summary.todayFailedCount} gagal
            </span>
            <span className="text-stone-300" aria-hidden="true">&middot;</span>
            <span>Total riwayat: {summary.totalTransactionsCount}</span>
          </div>
        </div>
      </div>

      {/* Card 3: Produk Paling Laris (Best Seller) */}
      <div className="sm:col-span-2 lg:col-span-1 bg-white rounded-xl border border-[#D8CFC4] p-4 sm:p-5 flex flex-col justify-between gap-2.5 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-stone-600">
            Produk Paling Laris (Best Seller)
          </span>
          <Award className="w-4 h-4 text-[#D97706] shrink-0" />
        </div>

        {summary.bestSeller ? (
          <div className="min-w-0">
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-lg sm:text-xl font-heading font-bold text-[#2B1D14] truncate max-w-full">
                {summary.bestSeller.nama}
              </span>
              <span className="text-xs font-mono text-stone-500 shrink-0">
                {summary.bestSeller.primaryKey}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-stone-600 mt-1.5 flex-wrap tabular-nums">
              <span className="font-semibold text-[#8B5E3C]">
                {summary.bestSeller.totalQty} porsi terjual
              </span>
              <span className="text-stone-300" aria-hidden="true">&middot;</span>
              <span>Omset {formatIDR(summary.bestSeller.totalRevenue)}</span>
              {summary.runnerUp && (
                <>
                  <span className="text-stone-300" aria-hidden="true">&middot;</span>
                  <span>
                    #2 {summary.runnerUp.nama} ({summary.runnerUp.totalQty})
                  </span>
                </>
              )}
            </div>
          </div>
        ) : (
          <div>
            <div className="text-lg font-heading font-bold text-stone-500">
              Belum ada penjualan
            </div>
            <p className="text-xs text-stone-500 mt-1">
              Data produk terlaris muncul setelah ada transaksi berhasil.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
