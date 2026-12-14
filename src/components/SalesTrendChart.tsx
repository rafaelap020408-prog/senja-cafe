import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { Transaction } from '../types/index.ts';
import { formatIDR, getLocalDateKey } from '../utils/storage.ts';
import { BarChart3 } from 'lucide-react';

interface SalesTrendChartProps {
  transactions: Transaction[];
  title?: string;
  subtitle?: string;
}

type ChartMetric = 'revenue' | 'count';

interface DailySalesPoint {
  dateKey: string;
  shortLabel: string;
  fullLabel: string;
  revenue: number;
  successfulCount: number;
  failedCount: number;
  isToday: boolean;
}

interface CustomTooltipPayloadItem {
  payload?: DailySalesPoint;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
}

const DAY_NAMES_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const DAY_NAMES_FULL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTH_NAMES_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const CustomSalesTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) {
    return null;
  }

  const point = payload[0].payload;

  return (
    <div className="bg-[#2B1D14] text-[#FAF6F1] rounded-lg px-3.5 py-2.5 shadow-lg border border-[#8B5E3C]/60 text-xs space-y-1 min-w-[180px]">
      <div className="font-heading font-semibold text-[#FAF6F1] flex items-center justify-between gap-2">
        <span>{point.fullLabel}</span>
        {point.isToday && (
          <span className="text-[10px] font-semibold text-[#FCD34D]">Hari Ini</span>
        )}
      </div>
      <div className="pt-1 border-t border-white/15 space-y-0.5 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-stone-300">Omset Berhasil:</span>
          <span className="font-bold text-[#FCD34D]">{formatIDR(point.revenue)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-stone-300">Transaksi Sukses:</span>
          <span className="font-semibold text-white">{point.successfulCount} order</span>
        </div>
        {point.failedCount > 0 && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-stone-300">Gagal / Batal:</span>
            <span className="font-semibold text-red-300">{point.failedCount} order</span>
          </div>
        )}
      </div>
    </div>
  );
};

export const SalesTrendChart: React.FC<SalesTrendChartProps> = ({
  transactions,
  title = 'Tren Penjualan 7 Hari Terakhir',
  subtitle = 'Analisis performa omset harian dan volume pesanan berhasil selama satu minggu terakhir.',
}) => {
  const [metric, setMetric] = useState<ChartMetric>('revenue');

  const dailyData = useMemo<DailySalesPoint[]>(() => {
    const today = new Date();
    const todayKey = getLocalDateKey(today);
    const points: DailySalesPoint[] = [];
    const byDateMap = new Map<string, DailySalesPoint>();

    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const dateKey = getLocalDateKey(d);
      const dayShort = DAY_NAMES_SHORT[d.getDay()];
      const dayFull = DAY_NAMES_FULL[d.getDay()];
      const dateNum = d.getDate();
      const monthName = MONTH_NAMES_SHORT[d.getMonth()];

      const point: DailySalesPoint = {
        dateKey,
        shortLabel: `${dayShort} ${dateNum}`,
        fullLabel: `${dayFull}, ${dateNum} ${monthName}`,
        revenue: 0,
        successfulCount: 0,
        failedCount: 0,
        isToday: dateKey === todayKey,
      };
      points.push(point);
      byDateMap.set(dateKey, point);
    }

    transactions.forEach((tx) => {
      const key = tx.dateKey || todayKey;
      const target = byDateMap.get(key);
      if (!target) return;

      if (tx.paymentStatus === 'Berhasil') {
        target.revenue += tx.total;
        target.successfulCount += 1;
      } else if (tx.paymentStatus === 'Tidak Berhasil') {
        target.failedCount += 1;
      }
    });

    return points;
  }, [transactions]);

  const totalWeeklyRevenue = dailyData.reduce((sum, d) => sum + d.revenue, 0);
  const totalWeeklyOrders = dailyData.reduce((sum, d) => sum + d.successfulCount, 0);
  const averageDailyRevenue = Math.round(totalWeeklyRevenue / 7);
  const peakDay = dailyData.reduce<DailySalesPoint | null>((best, curr) => {
    if (!best || curr.revenue > best.revenue) return curr;
    return best;
  }, null);

  const formatYAxis = (val: number) => {
    if (metric === 'count') return `${val}`;
    if (val === 0) return 'Rp0';
    if (val >= 1000000) return `Rp${(val / 1000000).toFixed(1)}jt`;
    if (val >= 1000) return `Rp${Math.round(val / 1000)}rb`;
    return `Rp${val}`;
  };

  return (
    <section className="bg-white rounded-xl border border-[#D8CFC4] overflow-hidden shadow-xs">
      {/* Header & Metric Toggle */}
      <div className="p-4 sm:p-5 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#8B5E3C] shrink-0" />
            <h2 className="font-heading font-bold text-base text-[#2B1D14]">
              {title}
            </h2>
          </div>
          <p className="text-xs text-stone-600 mt-0.5">{subtitle}</p>
        </div>

        <div className="flex items-center gap-3 flex-wrap shrink-0">
          <div className="flex items-center p-1 bg-[#FAF6F1] rounded-lg border border-[#D8CFC4] w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setMetric('revenue')}
              className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition cursor-pointer ${
                metric === 'revenue'
                  ? 'bg-[#8B5E3C] text-white font-semibold shadow-2xs'
                  : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              Omset (Rp)
            </button>
            <button
              type="button"
              onClick={() => setMetric('count')}
              className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition cursor-pointer ${
                metric === 'count'
                  ? 'bg-[#8B5E3C] text-white font-semibold shadow-2xs'
                  : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              Jumlah Transaksi
            </button>
          </div>
        </div>
      </div>

      {/* 7-Day KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-stone-200 border-b border-[#D8CFC4]">
        <div className="p-3.5 sm:px-5 bg-[#FAF6F1] min-w-0">
          <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-stone-500 block">
            Total Omset 7 Hari
          </span>
          <span className="text-sm sm:text-lg font-heading font-bold text-[#8B5E3C] tabular-nums mt-0.5 block truncate">
            {formatIDR(totalWeeklyRevenue)}
          </span>
        </div>

        <div className="p-3.5 sm:px-5 bg-[#FAF6F1] min-w-0">
          <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-stone-500 block">
            Transaksi Berhasil
          </span>
          <span className="text-sm sm:text-lg font-heading font-bold text-[#2B1D14] tabular-nums mt-0.5 block">
            {totalWeeklyOrders} <span className="text-xs font-normal text-stone-500">order</span>
          </span>
        </div>

        <div className="p-3.5 sm:px-5 bg-[#FAF6F1] min-w-0">
          <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-stone-500 block">
            Rata-rata Harian
          </span>
          <span className="text-sm sm:text-lg font-heading font-bold text-[#2B1D14] tabular-nums mt-0.5 block truncate">
            {formatIDR(averageDailyRevenue)}
          </span>
        </div>

        <div className="p-3.5 sm:px-5 bg-[#FAF6F1] min-w-0">
          <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-stone-500 block">
            Hari Tertinggi
          </span>
          <span className="text-xs sm:text-base font-heading font-bold text-[#2B1D14] tabular-nums mt-0.5 block truncate">
            {peakDay && peakDay.revenue > 0
              ? `${peakDay.shortLabel} (${formatIDR(peakDay.revenue)})`
              : 'Belum ada penjualan'}
          </span>
        </div>
      </div>

      {/* Recharts Bar Chart */}
      <div className="p-3 sm:p-5">
        <div className="w-full h-56 sm:h-72 min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={dailyData}
              margin={{ top: 10, right: 8, left: -8, bottom: 4 }}
              barCategoryGap="22%"
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7DED3" />
              <XAxis
                dataKey="shortLabel"
                tick={{ fill: '#57534E', fontSize: 10, fontWeight: 500 }}
                axisLine={{ stroke: '#D8CFC4' }}
                tickLine={false}
                interval={0}
              />
              <YAxis
                tickFormatter={formatYAxis}
                tick={{ fill: '#57534E', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                width={52}
                allowDecimals={metric === 'revenue'}
              />
              <Tooltip
                cursor={{ fill: '#FAF6F1' }}
                content={<CustomSalesTooltip />}
              />
              <Bar
                dataKey={metric === 'revenue' ? 'revenue' : 'successfulCount'}
                radius={[6, 6, 0, 0]}
                maxBarSize={48}
              >
                {dailyData.map((entry) => (
                  <Cell
                    key={entry.dateKey}
                    fill={entry.isToday ? '#D97706' : '#8B5E3C'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Simple Legend */}
        <div className="mt-3 pt-3 border-t border-stone-100 flex items-center justify-between flex-wrap gap-2 text-[11px] text-stone-600">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#8B5E3C] inline-block" />
              <span>6 Hari Sebelumnya</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706] inline-block" />
              <span className="font-semibold text-[#2B1D14]">Hari Ini (Real-time)</span>
            </span>
          </div>
          <span>Hanya menghitung transaksi berstatus Berhasil</span>
        </div>
      </div>
    </section>
  );
};
