import React, { useState } from 'react';
import {
  ArrowRight,
  Coffee,
  LogIn,
  UserPlus,
  KeyRound,
  Calculator,
  UtensilsCrossed,
  BarChart3,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { Account, PageRoute, UserRole } from '../types/index.ts';
import heroSenjaImg from '../assets/images/hero_senja_cafe_1796056684444.jpg';

interface BerandaPageProps {
  currentUser: Account | null;
  currentRole: UserRole;
  onGoToAuth: (mode: 'login' | 'register', preselectedRole?: UserRole) => void;
  onEnterMainMenu: (route?: PageRoute) => void;
}

export const BerandaPage: React.FC<BerandaPageProps> = ({
  currentUser,
  currentRole,
  onGoToAuth,
  onEnterMainMenu,
}) => {
  const [heroImgError, setHeroImgError] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F1] text-[#2B1D14] overflow-x-hidden">
      {/* Clean 3-Zone Top Bar (Brand — Nav Links — Primary CTA) */}
      <header className="sticky top-0 z-40 w-full bg-[#2B1D14] text-[#FAF6F1] border-b border-[#3E2B1F]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 md:gap-8">
          {/* Zone 1: Single Brand Lockup */}
          <a
            href="#top"
            className="flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden bg-[#2B1D14] ring-1 ring-[#D8CFC4]/50 relative shrink-0">
              <img
                src="/assets/aistudio/logo-senja-cafe_d421ecb6.png"
                alt="Logo Senja Cafe"
                referrerPolicy="no-referrer"
                className="w-[112px] sm:w-[126px] max-w-none h-auto absolute left-1/2 -translate-x-1/2 -top-[5px] sm:-top-[6px] pointer-events-none select-none"
              />
            </div>
            <span className="font-heading font-bold text-base sm:text-lg tracking-tight text-[#FAF6F1]">
              Senja Café
            </span>
          </a>

          {/* Zone 2: Concise Single-Line Nav Links */}
          <nav
            aria-label="Navigasi Beranda"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-300"
          >
            <a
              href="#fitur"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Fitur Utama
            </a>
            <a
              href="#alur"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Alur Operasional
            </a>
            <a
              href="#akses"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Peran Akses
            </a>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={() => onEnterMainMenu()}
                className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 min-h-[38px] rounded-lg text-xs font-semibold bg-[#D97706] hover:bg-amber-700 text-white transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Buka Menu Utama</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onGoToAuth('login')}
                className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 min-h-[38px] rounded-lg text-xs font-semibold bg-[#8B5E3C] hover:bg-[#A6754D] text-white transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Masuk</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Landing Content */}
      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-10 sm:pt-10 sm:pb-12 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-stretch">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5 sm:space-y-6">
              <div className="space-y-3 sm:space-y-4">
                <p className="text-xs font-semibold tracking-wide text-[#8B5E3C]">
                  Senja Café &middot; Sistem Operasional Kasir &amp; Dapur
                </p>

                <h1
                  className="font-heading font-bold tracking-tight text-[#2B1D14] leading-[1.15]"
                  style={{
                    fontSize: 'clamp(1.85rem, 3.8vw, 3.35rem)',
                    textWrap: 'balance',
                  }}
                >
                  Kelola Kasir, Stok, dan Antrian Dapur dalam Satu Alur Terpadu
                </h1>

                <p className="text-sm sm:text-base text-stone-700 leading-relaxed max-w-xl">
                  Sistem Point of Sale internal Senja Café untuk mencatat pesanan pelanggan, memantau batas stok minimum, mengirim antrian ke bar dan dapur secara langsung, serta menganalisis performa omset harian.
                </p>
              </div>

              {/* Action Controls */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
                {currentUser ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onEnterMainMenu()}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-lg text-sm font-semibold bg-[#8B5E3C] hover:bg-[#6F472B] text-white shadow-xs transition active:scale-98 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Lanjutkan ke Menu Utama ({currentRole})</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onGoToAuth('login')}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-lg text-sm font-medium bg-white hover:bg-[#F1E9DF] text-[#2B1D14] border border-[#D8CFC4] transition whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4 text-[#8B5E3C]" />
                      <span>Ganti Akun</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onGoToAuth('login')}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-lg text-sm font-semibold bg-[#8B5E3C] hover:bg-[#6F472B] text-white shadow-xs transition active:scale-98 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Masuk ke Akun</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onGoToAuth('register')}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-lg text-sm font-semibold bg-white hover:bg-[#F1E9DF] text-[#2B1D14] border border-[#D8CFC4] transition whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4 text-[#8B5E3C]" />
                      <span>Buat Akun Baru</span>
                    </button>
                  </>
                )}
              </div>

              {/* Clean unboxed proof line */}
              <div className="flex items-center gap-2 sm:gap-2.5 text-xs text-stone-600 pt-1 flex-wrap">
                <span>Pembayaran QRIS, Debit &amp; Tunai</span>
                <span className="text-stone-300" aria-hidden="true">&middot;</span>
                <span>Notifikasi Stok Gudang</span>
                <span className="text-stone-300" aria-hidden="true">&middot;</span>
                <span>Laporan CSV Harian</span>
              </div>
            </div>

            {/* Right Visual Column */}
            <div className="lg:col-span-6 flex">
              <div className="relative w-full min-h-[220px] sm:min-h-[320px] lg:h-full rounded-xl overflow-hidden border border-[#D8CFC4] bg-[#2B1D14]">
                {!heroImgError ? (
                  <img
                    src={heroSenjaImg}
                    alt="Suasana meja kasir dan bar kopi Senja Café pada sore hari"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#2B1D14] via-[#4A3222] to-[#8B5E3C] text-[#FAF6F1]">
                    <Coffee className="w-12 h-12 text-[#D97706] mb-3" />
                    <p className="font-heading font-bold text-lg">Senja Café</p>
                    <p className="text-xs text-stone-300 mt-1">Kopi dan langit sore</p>
                  </div>
                )}

                {/* Subtle bottom scrim caption */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 sm:p-5 text-[#FAF6F1]">
                  <p className="text-xs font-semibold text-[#FCD34D]">
                    Kopi dan langit sore
                  </p>
                  <p className="text-xs text-stone-200 mt-0.5">
                    Terintegrasi langsung dari meja kasir hingga layar dapur secara real-time.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Full-Width Operational Snapshot Strip below Hero */}
          <div className="mt-8 sm:mt-10 bg-stone-200 rounded-xl border border-[#D8CFC4] overflow-hidden grid grid-cols-2 lg:grid-cols-4 gap-px">
            <div className="p-4 sm:p-5 bg-white">
              <div className="text-lg sm:text-xl font-heading font-bold text-[#8B5E3C] tabular-nums">
                5 Modul
              </div>
              <p className="text-xs text-stone-600 mt-1">
                Menu, Kasir, Stock Masuk, Akun &amp; Dapur dalam satu tempat.
              </p>
            </div>
            <div className="p-4 sm:p-5 bg-white">
              <div className="text-lg sm:text-xl font-heading font-bold text-[#2B1D14] tabular-nums">
                3 Peran
              </div>
              <p className="text-xs text-stone-600 mt-1">
                Hak akses terpisah untuk Owner, Kasir, dan Staf Dapur.
              </p>
            </div>
            <div className="p-4 sm:p-5 bg-white">
              <div className="text-lg sm:text-xl font-heading font-bold text-[#2B1D14] tabular-nums">
                5 Detik
              </div>
              <p className="text-xs text-stone-600 mt-1">
                Jeda konfirmasi pesanan kasir sebelum otomatis antri di dapur.
              </p>
            </div>
            <div className="p-4 sm:p-5 bg-white">
              <div className="text-lg sm:text-xl font-heading font-bold text-[#2B1D14] tabular-nums">
                7 Hari
              </div>
              <p className="text-xs text-stone-600 mt-1">
                Grafik tren omset mingguan, best seller &amp; ekspor CSV.
              </p>
            </div>
          </div>
        </section>

        {/* Section: Fitur Utama (Asymmetric Editorial Bento Grid) */}
        <section
          id="fitur"
          className="border-t border-[#D8CFC4] bg-[#F1E9DF]/60 py-14 lg:py-16"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold text-[#8B5E3C]">
                Kemampuan Inti Sistem
              </p>
              <h2
                className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#2B1D14]"
                style={{ textWrap: 'balance' }}
              >
                Dirancang untuk Kecepatan Layanan Kasir dan Ketepatan Stok
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              {/* Feature 01 - Wide */}
              <div className="md:col-span-7 bg-white rounded-xl border border-[#D8CFC4] p-6 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-[#8B5E3C]">01</span>
                    <Calculator className="w-4 h-4 text-[#8B5E3C]" />
                  </div>
                  <h3 className="font-heading font-bold text-lg text-[#2B1D14]">
                    Kasir Cepat &amp; Peringatan Stok Minimum Otomatis
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                    Proses pesanan dengan QRIS dinamis, Kartu Debit, atau Tunai, cetak struk thermal instan, dan tampilkan peringatan otomatis ketika stok menu turun di bawah ambang minimum agar kasir dapat langsung memberi tahu pihak gudang.
                  </p>
                </div>
                <div className="pt-3 border-t border-stone-100 text-xs text-stone-600 flex items-center gap-2 flex-wrap">
                  <span>QRIS, Debit &amp; Cash</span>
                  <span className="text-stone-300" aria-hidden="true">&middot;</span>
                  <span>Struk Thermal</span>
                  <span className="text-stone-300" aria-hidden="true">&middot;</span>
                  <span>Peringatan Gudang 1-Klik</span>
                </div>
              </div>

              {/* Feature 02 */}
              <div className="md:col-span-5 bg-white rounded-xl border border-[#D8CFC4] p-6 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-[#8B5E3C]">02</span>
                    <KeyRound className="w-4 h-4 text-[#8B5E3C]" />
                  </div>
                  <h3 className="font-heading font-bold text-lg text-[#2B1D14]">
                    Katalog Menu &amp; Primary Key
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                    Kelola setiap minuman, makanan ringan, dan makanan berat dengan kode unik (MN, MR, MB) yang sinkron dengan pengurangan stok kasir dan penambahan stok masuk.
                  </p>
                </div>
                <div className="pt-3 border-t border-stone-100 text-xs text-stone-600">
                  Khusus kendali penuh Owner
                </div>
              </div>

              {/* Feature 03 */}
              <div className="md:col-span-5 bg-white rounded-xl border border-[#D8CFC4] p-6 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-[#8B5E3C]">03</span>
                    <UtensilsCrossed className="w-4 h-4 text-[#2E7D32]" />
                  </div>
                  <h3 className="font-heading font-bold text-lg text-[#2B1D14]">
                    Layar Antrian Dapur Real-Time
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                    Pesanan lunas dari kasir langsung masuk ke papan Dapur dengan status Konfirmasi, Menunggu, Dibuat, hingga Selesai.
                  </p>
                </div>
                <div className="pt-3 border-t border-stone-100 text-xs text-stone-600">
                  Timer konfirmasi 5 detik otomatis
                </div>
              </div>

              {/* Feature 04 - Wide */}
              <div className="md:col-span-7 bg-white rounded-xl border border-[#D8CFC4] p-6 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-[#8B5E3C]">04</span>
                    <BarChart3 className="w-4 h-4 text-[#D97706]" />
                  </div>
                  <h3 className="font-heading font-bold text-lg text-[#2B1D14]">
                    Analitik Penjualan, Best Seller &amp; Log Aktivitas Karyawan
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                    Pantau total pendapatan hari ini, produk paling laris, grafik batang tren penjualan 7 hari terakhir, unduh laporan CSV, serta awasi riwayat login, logout, dan perubahan stok oleh setiap karyawan.
                  </p>
                </div>
                <div className="pt-3 border-t border-stone-100 text-xs text-stone-600 flex items-center gap-2 flex-wrap">
                  <span>Grafik Tren 7 Hari</span>
                  <span className="text-stone-300" aria-hidden="true">&middot;</span>
                  <span>Ekspor CSV Harian</span>
                  <span className="text-stone-300" aria-hidden="true">&middot;</span>
                  <span>Audit Log Karyawan</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section: Alur Operasional */}
        <section id="alur" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-[#8B5E3C]">
              Alur Kerja Harian
            </p>
            <h2
              className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#2B1D14]"
              style={{ textWrap: 'balance' }}
            >
              Dari Pintu Masuk Akun Hingga Pesanan Selesai Disajikan
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-[#D8CFC4] p-5 space-y-2">
              <span className="text-xs font-mono font-bold text-[#8B5E3C]">Langkah 01</span>
              <h3 className="font-heading font-bold text-sm text-[#2B1D14]">
                Login atau Buat Akun
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Pilih peran Owner, Kasir, atau Dapur terlebih dahulu sebelum masuk ke ruang kerja utama.
              </p>
            </div>

            <div className="bg-white rounded-xl border border-[#D8CFC4] p-5 space-y-2">
              <span className="text-xs font-mono font-bold text-[#8B5E3C]">Langkah 02</span>
              <h3 className="font-heading font-bold text-sm text-[#2B1D14]">
                Catat Pesanan di Kasir
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Pilih menu, proses pembayaran, cetak struk, dan stok otomatis berkurang sesuai pesanan.
              </p>
            </div>

            <div className="bg-white rounded-xl border border-[#D8CFC4] p-5 space-y-2">
              <span className="text-xs font-mono font-bold text-[#8B5E3C]">Langkah 03</span>
              <h3 className="font-heading font-bold text-sm text-[#2B1D14]">
                Dapur &amp; Restock Gudang
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Dapur memproses antrian pesanan sementara gudang menindaklanjuti permintaan restock stok menipis.
              </p>
            </div>

            <div className="bg-white rounded-xl border border-[#D8CFC4] p-5 space-y-2">
              <span className="text-xs font-mono font-bold text-[#8B5E3C]">Langkah 04</span>
              <h3 className="font-heading font-bold text-sm text-[#2B1D14]">
                Evaluasi Laporan Owner
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Tinjau pendapatan harian, produk terlaris, tren 7 hari, log aktivitas karyawan, dan unduh CSV.
              </p>
            </div>
          </div>
        </section>

        {/* Section: Peran Akses */}
        <section
          id="akses"
          className="border-t border-[#D8CFC4] bg-white py-14 lg:py-16"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2">
                <p className="text-xs font-semibold text-[#8B5E3C]">
                  Pembatasan Hak Akses Berbasis Peran
                </p>
                <h2
                  className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#2B1D14]"
                  style={{ textWrap: 'balance' }}
                >
                  Pilih Peran Tugas Anda untuk Masuk ke Menu Utama
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Role: Owner */}
              <div className="bg-[#FAF6F1] rounded-xl border border-[#D8CFC4] p-6 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-heading font-bold text-base text-[#2B1D14]">
                      Owner
                    </span>
                    <ShieldCheck className="w-4 h-4 text-[#8B5E3C]" />
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    Akses penuh seluruh halaman: Manajemen Menu &amp; Primary Key, Kasir, Stock Masuk, Analitik Penjualan, Log Karyawan, dan Dapur.
                  </p>
                  <ul className="space-y-1.5 text-xs text-stone-700 pt-1">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#8B5E3C] shrink-0" />
                      <span>Halaman 1 s.d. 5 terbuka</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#8B5E3C] shrink-0" />
                      <span>Grafik tren 7 hari &amp; ringkasan omset</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onGoToAuth('login', 'Owner')}
                  className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-[#8B5E3C] hover:bg-[#6F472B] text-white transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <span>Masuk sebagai Owner</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Role: Kasir */}
              <div className="bg-[#FAF6F1] rounded-xl border border-[#D8CFC4] p-6 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-heading font-bold text-base text-[#2B1D14]">
                      Kasir
                    </span>
                    <Calculator className="w-4 h-4 text-[#D97706]" />
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    Fokus pelayanan transaksi pelanggan, riwayat penjualan, ekspor CSV, pengisian Stock Masuk, serta pengiriman info stok menipis ke gudang.
                  </p>
                  <ul className="space-y-1.5 text-xs text-stone-700 pt-1">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                      <span>Akses Kasir, Stock Masuk &amp; Akun</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                      <span>Cetak struk &amp; peringatan stok minimum</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onGoToAuth('login', 'Kasir')}
                  className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-[#2B1D14] hover:bg-[#3E2B1F] text-white transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <span>Masuk sebagai Kasir</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Role: Dapur */}
              <div className="bg-[#FAF6F1] rounded-xl border border-[#D8CFC4] p-6 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-heading font-bold text-base text-[#2B1D14]">
                      Dapur
                    </span>
                    <UtensilsCrossed className="w-4 h-4 text-[#2E7D32]" />
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    Khusus memantau antrian pesanan masuk dari kasir secara langsung dan memperbarui status pembuatan hingga siap disajikan.
                  </p>
                  <ul className="space-y-1.5 text-xs text-stone-700 pt-1">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2E7D32] shrink-0" />
                      <span>Akses layar Dapur &amp; Akun</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2E7D32] shrink-0" />
                      <span>Update status antrian real-time</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onGoToAuth('login', 'Dapur')}
                  className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-white hover:bg-[#F1E9DF] text-[#2B1D14] border border-[#D8CFC4] transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <span>Masuk sebagai Dapur</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Conversion Strip */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="bg-[#2B1D14] text-[#FAF6F1] rounded-xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-xl">
              <h2 className="font-heading text-xl sm:text-2xl font-bold">
                Siap Membuka Shift Operasional Hari Ini?
              </h2>
              <p className="text-xs sm:text-sm text-stone-300">
                Masuk dengan akun karyawan terdaftar atau daftarkan akun baru untuk membuka menu utama Senja Café POS.
              </p>
            </div>
            <div className="flex items-center gap-3 flex-wrap shrink-0">
              {currentUser ? (
                <button
                  type="button"
                  onClick={() => onEnterMainMenu()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#D97706] hover:bg-amber-700 text-white transition whitespace-nowrap cursor-pointer"
                >
                  <span>Buka Menu Utama</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onGoToAuth('login')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#8B5E3C] hover:bg-[#A6754D] text-white transition whitespace-nowrap cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Masuk Sekarang</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onGoToAuth('register')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/15 transition whitespace-nowrap cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Daftar Akun</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#D8CFC4] bg-[#F1E9DF] py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-600">
          <div className="flex items-center gap-2">
            <span className="font-heading font-semibold text-[#2B1D14]">Senja Café POS</span>
            <span className="text-stone-400" aria-hidden="true">&middot;</span>
            <span>Kopi dan langit sore</span>
          </div>
          <span>Sistem Kasir, Inventori, dan Dapur Terpadu</span>
        </div>
      </footer>
    </div>
  );
};
