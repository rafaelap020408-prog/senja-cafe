import React, { useState, useRef, useEffect } from 'react';
import {
  MenuItem,
  CartItem,
  PaymentMethod,
  PaymentStatus,
  Transaction,
  KitchenOrder,
  UserRole,
  WarehouseAlert
} from '../types/index.ts';
import { formatIDR, getLocalDateKey } from '../utils/storage.ts';
import { SalesSummaryCards } from '../components/SalesSummaryCards.tsx';
import { SalesTrendChart } from '../components/SalesTrendChart.tsx';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  QrCode,
  CreditCard,
  Banknote,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Printer,
  ShoppingBag,
  UserCheck,
  Lock,
  Unlock,
  Receipt,
  TrendingUp,
  Clock,
  Eye,
  FileText,
  DollarSign,
  Percent,
  CheckCircle,
  Download,
  AlertTriangle,
  BellRing,
  Send,
  Copy,
  SlidersHorizontal,
  X,
  StickyNote
} from 'lucide-react';

interface KasirPageProps {
  menuItems: MenuItem[];
  transactions: Transaction[];
  lowStockThreshold: number;
  warehouseAlerts: WarehouseAlert[];
  onUpdateLowStockThreshold: (threshold: number) => void;
  onSendWarehouseAlert: (
    itemsToNotify: { item: MenuItem; requestedQty: number; note?: string }[]
  ) => void;
  onDeductStock: (orderedItems: { id: string; qty: number }[]) => void;
  onSendToKitchen: (order: KitchenOrder) => void;
  onSaveTransaction: (tx: Transaction) => void;
  onCompleteSale?: (payload: {
    transaction: Transaction;
    kitchenOrder: KitchenOrder;
    orderedItems: { id: string; qty: number }[];
  }) => void;
  onPrintReceipt: (tx: Transaction) => void;
  currentRole: UserRole;
}

export const KasirPage: React.FC<KasirPageProps> = ({
  menuItems,
  transactions,
  lowStockThreshold,
  warehouseAlerts,
  onUpdateLowStockThreshold,
  onSendWarehouseAlert,
  onDeductStock,
  onSendToKitchen,
  onSaveTransaction,
  onCompleteSale,
  onPrintReceipt,
  currentRole,
}) => {
  // Page View Tab: 'pos' (Mesin Kasir) vs 'history' (Riwayat Penjualan)
  const [activeTab, setActiveTab] = useState<'pos' | 'history'>('pos');
  // Mobile/Tablet POS Panel Switcher (< lg): 'menu' vs 'cart'
  const [mobilePosPanel, setMobilePosPanel] = useState<'menu' | 'cart'>('menu');

  // Menu selection & Cart
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('Semua');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [openQuickNotesForItemId, setOpenQuickNotesForItemId] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [isMenuSelectionLocked, setIsMenuSelectionLocked] = useState(false);

  // Payment State
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS');
  const [showQRISCanvas, setShowQRISCanvas] = useState(true);
  const [cashReceived, setCashReceived] = useState<string>('');
  const [debitStatus, setDebitStatus] = useState<'idle' | 'swiped' | 'pin_ok'>('idle');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('Belum Bayar');
  const [paymentFailureReason, setPaymentFailureReason] = useState<string>('');

  // Post-payment checklist
  const [checklist, setChecklist] = useState({
    strukTercetak: false,
    strukKeCustomer: false,
    stokDiperbarui: false,
  });

  // Current finished transaction
  const [currentTransaction, setCurrentTransaction] = useState<Transaction | null>(null);

  // History Tab: Search and Filter State
  const [historySearch, setHistorySearch] = useState('');
  const [historyMethodFilter, setHistoryMethodFilter] = useState<string>('Semua');
  const [historyStatusFilter, setHistoryStatusFilter] = useState<string>('Semua');
  const [selectedHistoryTx, setSelectedHistoryTx] = useState<Transaction | null>(null);
  const [exportSuccessMsg, setExportSuccessMsg] = useState<string | null>(null);

  // Low-Stock Visual Warning & Warehouse Notification State
  const [warehouseModalItems, setWarehouseModalItems] = useState<MenuItem[] | null>(null);
  const [warehouseRequestedQtys, setWarehouseRequestedQtys] = useState<Record<string, number>>({});
  const [warehouseNote, setWarehouseNote] = useState('');
  const [warehouseToast, setWarehouseToast] = useState<string | null>(null);
  const [copiedWarehouseMsg, setCopiedWarehouseMsg] = useState(false);

  // Canvas ref for QRIS
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Calculate totals
  const totalAmount = cart.reduce(
    (sum, item) => sum + item.menuItem.harga * item.quantity,
    0
  );
  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const cashReceivedNum = parseInt(cashReceived, 10) || 0;
  const cashChange = Math.max(0, cashReceivedNum - totalAmount);

  // Filter menu
  const filteredMenu = menuItems.filter((item) => {
    const matchesSearch =
      item.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.primaryKey.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      activeCategory === 'Semua' || item.jenis === activeCategory;
    return matchesSearch && matchesCategory;
  });

  // Add item to cart
  const handleAddToCart = (item: MenuItem) => {
    if (isMenuSelectionLocked) return;
    if (item.stok <= 0) return;

    setCart((prev) => {
      const existing = prev.find((ci) => ci.menuItem.id === item.id);
      if (existing) {
        if (existing.quantity >= item.stok) return prev; // Cannot exceed stock
        return prev.map((ci) =>
          ci.menuItem.id === item.id
            ? { ...ci, quantity: ci.quantity + 1 }
            : ci
        );
      }
      return [...prev, { menuItem: item, quantity: 1 }];
    });
  };

  const handleUpdateQuantity = (itemId: string, delta: number) => {
    if (isMenuSelectionLocked) return;
    setCart((prev) =>
      prev
        .map((ci) => {
          if (ci.menuItem.id === itemId) {
            const newQty = ci.quantity + delta;
            if (newQty > ci.menuItem.stok) return ci;
            return { ...ci, quantity: newQty };
          }
          return ci;
        })
        .filter((ci) => ci.quantity > 0)
    );
  };

  const handleRemoveFromCart = (itemId: string) => {
    if (isMenuSelectionLocked) return;
    setCart((prev) => prev.filter((ci) => ci.menuItem.id !== itemId));
    if (openQuickNotesForItemId === itemId) {
      setOpenQuickNotesForItemId(null);
    }
  };

  const getQuickNotePresets = (jenis: MenuItem['jenis']): string[] => {
    if (jenis === 'Minuman') {
      return ['Kurangi gula', 'Tanpa gula', 'Sedikit es', 'Tanpa es'];
    }
    if (jenis === 'Makanan Berat') {
      return ['Kurangi porsi nasi', 'Tidak pedas', 'Ekstra pedas', 'Pisah sambal'];
    }
    return ['Hangatkan', 'Pisah saus', 'Tanpa saus', 'Kurangi garam'];
  };

  const handleUpdateItemNote = (itemId: string, note: string) => {
    if (paymentStatus === 'Berhasil') return;
    setCart((prev) =>
      prev.map((ci) => (ci.menuItem.id === itemId ? { ...ci, note } : ci))
    );
  };

  const handleToggleQuickNotePreset = (itemId: string, preset: string) => {
    if (paymentStatus === 'Berhasil') return;
    setCart((prev) =>
      prev.map((ci) => {
        if (ci.menuItem.id !== itemId) return ci;
        const parts = (ci.note || '')
          .split(',')
          .map((p) => p.trim())
          .filter(Boolean);
        const existsIdx = parts.findIndex(
          (p) => p.toLowerCase() === preset.toLowerCase()
        );
        const nextParts =
          existsIdx >= 0
            ? parts.filter((_, idx) => idx !== existsIdx)
            : [...parts, preset];
        return { ...ci, note: nextParts.join(', ') };
      })
    );
  };

  // Lock / Unlock Menu selection
  const handleToggleLockSelection = () => {
    if (cart.length === 0) return;
    setIsMenuSelectionLocked(!isMenuSelectionLocked);
  };

  // Draw QR code on canvas whenever QRIS or total changes
  useEffect(() => {
    if (activeTab === 'pos' && paymentMethod === 'QRIS' && qrCanvasRef.current) {
      const canvas = qrCanvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const size = 180;
        canvas.width = size;
        canvas.height = size;

        // Background
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, size, size);

        // Pattern representation
        ctx.fillStyle = '#2B1D14';
        const cellSize = 10;
        const gridCount = 18;

        // Generate deterministic QR pattern based on total amount
        const seed = totalAmount || 72000;
        for (let row = 0; row < gridCount; row++) {
          for (let col = 0; col < gridCount; col++) {
            // Corner position detection patterns
            const isTopLeft = row < 5 && col < 5;
            const isTopRight = row < 5 && col >= gridCount - 5;
            const isBottomLeft = row >= gridCount - 5 && col < 5;

            if (isTopLeft || isTopRight || isBottomLeft) {
              const border =
                row === 0 || row === 4 || col === 0 || col === 4 ||
                row === gridCount - 1 || row === gridCount - 5 ||
                col === gridCount - 1 || col === gridCount - 5;
              const innerCenter =
                (row === 2 && col === 2) ||
                (row === 2 && col === gridCount - 3) ||
                (row === gridCount - 3 && col === 2);
              if (border || innerCenter) {
                ctx.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
              }
            } else {
              const val = ((row * 37 + col * 19 + seed) % 100) > 46;
              if (val) {
                ctx.fillRect(col * cellSize, row * cellSize, cellSize - 1, cellSize - 1);
              }
            }
          }
        }

        // Center badge for "SENJA"
        const centerSize = 36;
        const centerPos = (size - centerSize) / 2;
        ctx.fillStyle = '#FAF6F1';
        ctx.fillRect(centerPos, centerPos, centerSize, centerSize);
        ctx.strokeStyle = '#8B5E3C';
        ctx.lineWidth = 2;
        ctx.strokeRect(centerPos, centerPos, centerSize, centerSize);

        ctx.fillStyle = '#8B5E3C';
        ctx.font = 'bold 9px Poppins, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('SENJA', size / 2, size / 2);
      }
    }
  }, [paymentMethod, totalAmount, showQRISCanvas, activeTab]);

  // Payment Execution: Berhasil
  const handlePaymentSuccess = () => {
    if (cart.length === 0) return;

    if (paymentMethod === 'Cash' && cashReceivedNum < totalAmount) {
      setPaymentStatus('Tidak Berhasil');
      setPaymentFailureReason('Uang tunai yang diterima kurang dari total transaksi!');
      return;
    }

    const orderNum = `#0${Math.floor(10 + Math.random() * 89)}`;
    const tx: Transaction = {
      id: `tx-${Date.now()}`,
      orderNumber: orderNum,
      customerName: customerName.trim() || 'Pelanggan Senja',
      items: cart.map((ci) => ({
        primaryKey: ci.menuItem.primaryKey,
        nama: ci.menuItem.nama,
        harga: ci.menuItem.harga,
        quantity: ci.quantity,
        subtotal: ci.menuItem.harga * ci.quantity,
        ...(ci.note?.trim() ? { note: ci.note.trim() } : {}),
      })),
      total: totalAmount,
      paymentMethod,
      paymentStatus: 'Berhasil',
      cashReceived: paymentMethod === 'Cash' ? cashReceivedNum : undefined,
      cashChange: paymentMethod === 'Cash' ? cashChange : undefined,
      timestamp: new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      dateKey: getLocalDateKey(),
      cashierRole: currentRole,
    };

    const orderedItems = cart.map((ci) => ({ id: ci.menuItem.id, qty: ci.quantity }));

    // Push new order to Kitchen (Page 5)
    const kitchenOrder: KitchenOrder = {
      id: `ko-${Date.now()}`,
      orderNumber: orderNum,
      customerName: customerName.trim() || 'Pelanggan Senja',
      items: cart.map((ci) => ({
        nama: ci.menuItem.nama,
        qty: ci.quantity,
        ...(ci.note?.trim() ? { note: ci.note.trim() } : {}),
      })),
      status: 'Konfirmasi Pesanan',
      createdAt: Date.now(),
      timerRemaining: 5,
      timerActive: true,
    };

    if (onCompleteSale) {
      onCompleteSale({
        transaction: tx,
        kitchenOrder,
        orderedItems,
      });
    } else {
      onDeductStock(orderedItems);
      onSendToKitchen(kitchenOrder);
      onSaveTransaction(tx);
    }

    setCurrentTransaction(tx);

    setPaymentStatus('Berhasil');
    setPaymentFailureReason('');
    setChecklist({
      strukTercetak: true,
      strukKeCustomer: true,
      stokDiperbarui: true,
    });
  };

  // Payment Execution: Tidak Berhasil
  const handlePaymentFailure = () => {
    setPaymentStatus('Tidak Berhasil');
    setPaymentFailureReason('Koneksi EDC terputus atau saldo tidak mencukupi.');

    // Record the failed attempt in transaction history for reporting KPI
    const orderNum = `#0${Math.floor(10 + Math.random() * 89)}`;
    const failedTx: Transaction = {
      id: `tx-fail-${Date.now()}`,
      orderNumber: orderNum,
      customerName: customerName.trim() || 'Pelanggan Senja',
      items: cart.map((ci) => ({
        primaryKey: ci.menuItem.primaryKey,
        nama: ci.menuItem.nama,
        harga: ci.menuItem.harga,
        quantity: ci.quantity,
        subtotal: ci.menuItem.harga * ci.quantity,
        ...(ci.note?.trim() ? { note: ci.note.trim() } : {}),
      })),
      total: totalAmount,
      paymentMethod,
      paymentStatus: 'Tidak Berhasil',
      timestamp: new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      dateKey: getLocalDateKey(),
      cashierRole: currentRole,
    };
    onSaveTransaction(failedTx);
  };

  // Ulang button (returns to payment method selection)
  const handleRetryPayment = () => {
    setPaymentStatus('Belum Bayar');
    setPaymentFailureReason('');
    setDebitStatus('idle');
  };

  // Transaksi Baru (reset everything)
  const handleNewTransaction = () => {
    setCart([]);
    setOpenQuickNotesForItemId(null);
    setCustomerName('');
    setIsMenuSelectionLocked(false);
    setPaymentStatus('Belum Bayar');
    setPaymentFailureReason('');
    setCashReceived('');
    setDebitStatus('idle');
    setChecklist({
      strukTercetak: false,
      strukKeCustomer: false,
      stokDiperbarui: false,
    });
    setCurrentTransaction(null);
    setMobilePosPanel('menu');
  };

  // History KPI metrics calculations
  const successfulTransactions = transactions.filter((t) => t.paymentStatus === 'Berhasil');
  const failedTransactions = transactions.filter((t) => t.paymentStatus === 'Tidak Berhasil');
  const totalRevenue = successfulTransactions.reduce((acc, curr) => acc + curr.total, 0);
  const successRate = transactions.length > 0
    ? Math.round((successfulTransactions.length / transactions.length) * 100)
    : 100;
  const averageOrderValue = successfulTransactions.length > 0
    ? Math.round(totalRevenue / successfulTransactions.length)
    : 0;

  // Filter history list
  const filteredHistory = transactions.filter((tx) => {
    const matchesSearch =
      tx.orderNumber.toLowerCase().includes(historySearch.toLowerCase()) ||
      tx.customerName.toLowerCase().includes(historySearch.toLowerCase()) ||
      tx.items.some(
        (it) =>
          it.nama.toLowerCase().includes(historySearch.toLowerCase()) ||
          (it.note && it.note.toLowerCase().includes(historySearch.toLowerCase()))
      );

    const matchesMethod =
      historyMethodFilter === 'Semua' || tx.paymentMethod === historyMethodFilter;

    const matchesStatus =
      historyStatusFilter === 'Semua' || tx.paymentStatus === historyStatusFilter;

    return matchesSearch && matchesMethod && matchesStatus;
  });

  // Export filtered sales history to CSV
  const handleExportCSV = () => {
    if (filteredHistory.length === 0) return;

    const escapeCsvCell = (value: string | number | undefined | null): string => {
      if (value === undefined || value === null) return '';
      if (typeof value === 'number') return String(value);
      let str = String(value);
      // Prevent CSV formula injection on text cells
      if (/^[=+\-@\t\r]/.test(str)) {
        str = `'${str}`;
      }
      if (/[",\n\r]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = [
      'No. Pesanan',
      'Waktu',
      'Customer',
      'Item Dipesan',
      'Jumlah Item',
      'Total (Rp)',
      'Metode Pembayaran',
      'Uang Diterima (Rp)',
      'Kembalian (Rp)',
      'Status Pembayaran',
      'Kasir Bertugas',
    ];

    const rows = filteredHistory.map((tx) => {
      const itemsText = tx.items
        .map(
          (it) =>
            `${it.quantity}x ${it.nama} (${it.primaryKey})${
              it.note ? ` [Catatan: ${it.note}]` : ''
            }`
        )
        .join('; ');
      const totalQty = tx.items.reduce((sum, it) => sum + it.quantity, 0);

      return [
        escapeCsvCell(tx.orderNumber),
        escapeCsvCell(tx.timestamp),
        escapeCsvCell(tx.customerName),
        escapeCsvCell(itemsText),
        escapeCsvCell(totalQty),
        escapeCsvCell(tx.total),
        escapeCsvCell(tx.paymentMethod),
        escapeCsvCell(tx.cashReceived !== undefined ? tx.cashReceived : ''),
        escapeCsvCell(tx.cashChange !== undefined ? tx.cashChange : ''),
        escapeCsvCell(tx.paymentStatus),
        escapeCsvCell(tx.cashierRole),
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const filename = `laporan-penjualan-senja-cafe-${yyyy}-${mm}-${dd}.csv`;

    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportSuccessMsg(
      `Laporan CSV berhasil diunduh (${filteredHistory.length} transaksi) — ${filename}`
    );
    setTimeout(() => setExportSuccessMsg(null), 4000);
  };

  const latestTransaction = transactions.length > 0 ? transactions[0] : null;

  // Low-stock & out-of-stock computed lists
  const lowStockItems = menuItems.filter((item) => item.stok < lowStockThreshold);
  const outOfStockItems = lowStockItems.filter((item) => item.stok === 0);
  const pendingAlertItemIds = new Set(
    warehouseAlerts.filter((a) => a.status === 'Menunggu').map((a) => a.menuItemId)
  );

  const openWarehouseNotifyModal = (items: MenuItem[]) => {
    if (items.length === 0) return;
    const initialQtys: Record<string, number> = {};
    items.forEach((it) => {
      initialQtys[it.id] = Math.max(10, lowStockThreshold * 2 - it.stok);
    });
    setWarehouseRequestedQtys(initialQtys);
    setWarehouseNote('');
    setCopiedWarehouseMsg(false);
    setWarehouseModalItems(items);
  };

  const handleConfirmSendWarehouseAlert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!warehouseModalItems || warehouseModalItems.length === 0) return;

    onSendWarehouseAlert(
      warehouseModalItems.map((item) => ({
        item,
        requestedQty: warehouseRequestedQtys[item.id] || 20,
        note: warehouseNote,
      }))
    );

    const count = warehouseModalItems.length;
    setWarehouseModalItems(null);
    setWarehouseToast(
      `Notifikasi stok menipis untuk ${count} menu telah dikirim ke pihak gudang (Stock Masuk).`
    );
    setTimeout(() => setWarehouseToast(null), 5000);
  };

  const handleCopyWarehouseMessage = () => {
    if (!warehouseModalItems || warehouseModalItems.length === 0) return;
    const lines = warehouseModalItems.map(
      (it) =>
        `- ${it.nama} (${it.primaryKey}): sisa ${it.stok} (min ${lowStockThreshold}), mohon restock +${
          warehouseRequestedQtys[it.id] || 20
        }`
    );
    const msg = `[PERINGATAN STOK KASIR - SENJA CAFE]\nMohon pengiriman stok ke bar/dapur:\n${lines.join(
      '\n'
    )}${warehouseNote.trim() ? `\nCatatan: ${warehouseNote.trim()}` : ''}`;

    navigator.clipboard?.writeText(msg).then(() => {
      setCopiedWarehouseMsg(true);
      setTimeout(() => setCopiedWarehouseMsg(false), 2500);
    });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#D8CFC4]">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-[#2B1D14]">
            Kasir
          </h1>
          <p className="text-xs text-stone-600 mt-0.5">
            Pencatatan pesanan cepat, pilihan pembayaran digital/tunai, cetak struk, dan riwayat transaksi.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          {/* View Mode Toggle: Transaksi Kasir vs Riwayat Penjualan */}
          <div className="flex items-center p-1 bg-[#FAF6F1] rounded-lg border border-[#D8CFC4] w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveTab('pos')}
              className={`flex-1 sm:flex-initial justify-center flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                activeTab === 'pos'
                  ? 'bg-[#8B5E3C] text-white shadow-xs'
                  : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span>Transaksi Kasir</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`flex-1 sm:flex-initial justify-center flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                activeTab === 'history'
                  ? 'bg-[#8B5E3C] text-white shadow-xs'
                  : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              <Receipt className="w-3.5 h-3.5 shrink-0" />
              <span>Riwayat Penjualan</span>
              <span
                className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-mono tabular-nums ${
                  activeTab === 'history'
                    ? 'bg-white/20 text-white'
                    : 'bg-stone-200 text-stone-700'
                }`}
              >
                {transactions.length}
              </span>
            </button>
          </div>

          <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#D97706] text-white">
            <UserCheck className="w-3.5 h-3.5" />
            Akses: Kasir &amp; Owner
          </span>
        </div>
      </div>

      {/* VIEW 1: TRANSAKSI KASIR (PILIH MENU + PESANAN & PEMBAYARAN) */}
      {activeTab === 'pos' && (
        <div className="space-y-6">
          {/* Quick banner to show latest completed sale with reprint button */}
          {latestTransaction && (
            <div className="bg-[#FAF6F1] border border-[#D8CFC4] rounded-xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#8B5E3C] shrink-0" />
                <span className="text-stone-700">
                  Transaksi Terakhir: <strong>{latestTransaction.orderNumber}</strong> ({latestTransaction.customerName}) &bull; {formatIDR(latestTransaction.total)} ({latestTransaction.paymentMethod})
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  latestTransaction.paymentStatus === 'Berhasil'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-red-100 text-red-800'
                }`}>
                  {latestTransaction.paymentStatus}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onPrintReceipt(latestTransaction)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-stone-100 text-[#8B5E3C] border border-[#D8CFC4] rounded-md text-xs font-semibold shadow-2xs transition"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Ulang Struk</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className="text-stone-600 hover:text-stone-900 text-xs font-medium underline"
                >
                  Lihat Semua Riwayat &rarr;
                </button>
              </div>
            </div>
          )}

          {/* Warehouse notification confirmation toast */}
          {warehouseToast && (
            <div className="bg-emerald-50 border border-emerald-300 rounded-xl px-4 py-3 text-xs text-emerald-900 flex items-center justify-between gap-2 shadow-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-medium">{warehouseToast}</span>
              </div>
              <button
                type="button"
                onClick={() => setWarehouseToast(null)}
                className="text-emerald-800 hover:text-emerald-950 font-semibold underline shrink-0 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          )}

          {/* Low-Stock Visual Warning Banner + Threshold Control */}
          {lowStockItems.length > 0 ? (
            <div
              role="status"
              className={`rounded-xl border p-4 shadow-xs space-y-3 ${
                outOfStockItems.length > 0
                  ? 'bg-red-50 border-red-300 text-[#2B1D14]'
                  : 'bg-[#FDF0DC] border-[#D97706]/50 text-[#2B1D14]'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      outOfStockItems.length > 0 ? 'text-[#C62828]' : 'text-[#D97706]'
                    }`}
                  />
                  <div>
                    <h3 className="font-heading font-bold text-sm text-[#2B1D14]">
                      Peringatan Stok Minimum ({lowStockItems.length} Menu Perlu Restock)
                    </h3>
                    <p className="text-xs text-stone-700 mt-0.5">
                      Menu berikut berada di bawah ambang batas minimum ({lowStockThreshold} porsi). Segera informasikan ke pihak gudang agar tidak kehabisan saat jam ramai.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap shrink-0">
                  <label className="inline-flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-lg border border-[#D8CFC4] text-xs text-stone-700">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#8B5E3C]" />
                    <span className="font-medium whitespace-nowrap">Ambang Min:</span>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={lowStockThreshold}
                      onChange={(e) => onUpdateLowStockThreshold(parseInt(e.target.value, 10) || 1)}
                      className="w-12 text-center font-mono font-bold text-[#2B1D14] bg-stone-50 border border-[#D8CFC4] rounded px-1 py-0.5 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C]"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => openWarehouseNotifyModal(lowStockItems)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white shadow-xs transition active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                      outOfStockItems.length > 0
                        ? 'bg-[#C62828] hover:bg-red-800'
                        : 'bg-[#D97706] hover:bg-amber-700'
                    }`}
                  >
                    <BellRing className="w-3.5 h-3.5" />
                    <span>Beri Tahu Pihak Gudang</span>
                  </button>
                </div>
              </div>

              {/* Affected Items Summary Strip */}
              <div className="flex flex-wrap gap-2 pt-1">
                {lowStockItems.map((item) => {
                  const isEmpty = item.stok === 0;
                  const alreadyNotified = pendingAlertItemIds.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openWarehouseNotifyModal([item])}
                      title="Klik untuk kirim peringatan khusus menu ini ke gudang"
                      className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs border transition cursor-pointer ${
                        isEmpty
                          ? 'bg-white border-red-300 text-[#C62828] hover:bg-red-100/60'
                          : 'bg-white border-amber-300 text-stone-900 hover:bg-amber-50'
                      }`}
                    >
                      <span className="font-mono font-bold text-[11px]">{item.primaryKey}</span>
                      <span className="font-semibold">{item.nama}</span>
                      <span className="text-stone-300" aria-hidden="true">&middot;</span>
                      <span
                        className={`font-bold tabular-nums ${
                          isEmpty ? 'text-[#C62828]' : 'text-[#B45309]'
                        }`}
                      >
                        {isEmpty ? 'Habis (0)' : `Sisa ${item.stok}`}
                      </span>
                      {alreadyNotified && (
                        <span className="text-[10px] font-semibold text-[#2E7D32] flex items-center gap-0.5">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Diinfokan</span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="bg-white border border-[#D8CFC4] rounded-xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-stone-700">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0" />
                <span>
                  Semua stok menu berada di atas ambang batas minimum (<strong>{lowStockThreshold}</strong>).
                </span>
              </div>
              <label className="inline-flex items-center gap-1.5 text-xs text-stone-700 shrink-0">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#8B5E3C]" />
                <span className="font-medium">Ambang Batas Min:</span>
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={lowStockThreshold}
                  onChange={(e) => onUpdateLowStockThreshold(parseInt(e.target.value, 10) || 1)}
                  className="w-14 text-center font-mono font-bold text-[#2B1D14] bg-stone-50 border border-[#D8CFC4] rounded px-1.5 py-1 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C]"
                />
              </label>
            </div>
          )}

          {/* Mobile & Tablet POS Sub-View Switcher (< lg) */}
          <div className="lg:hidden flex items-center p-1 bg-white rounded-xl border border-[#D8CFC4] shadow-2xs">
            <button
              type="button"
              onClick={() => setMobilePosPanel('menu')}
              className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                mobilePosPanel === 'menu'
                  ? 'bg-[#8B5E3C] text-white shadow-xs'
                  : 'text-stone-700 hover:bg-[#FAF6F1]'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Pilih Menu</span>
            </button>
            <button
              type="button"
              onClick={() => setMobilePosPanel('cart')}
              className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer tabular-nums ${
                mobilePosPanel === 'cart'
                  ? 'bg-[#8B5E3C] text-white shadow-xs'
                  : 'text-stone-700 hover:bg-[#FAF6F1]'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>
                Pesanan &amp; Bayar{totalCartItems > 0 ? ` (${totalCartItems})` : ''}
              </span>
            </button>
          </div>

          {/* Two-Column CSS Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
            {/* Left Column: Pilih Menu */}
            <div
              className={`lg:col-span-6 bg-white rounded-xl border border-[#D8CFC4] p-4 sm:p-5 shadow-xs flex-col h-full min-w-0 ${
                mobilePosPanel === 'menu' ? 'flex' : 'hidden lg:flex'
              }`}
            >
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-stone-200">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-[#8B5E3C]" />
                  <h2 className="font-heading font-bold text-base text-[#2B1D14]">
                    Pilih Menu
                  </h2>
                </div>
                {isMenuSelectionLocked && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    <Lock className="w-3 h-3" /> Pilihan Terkunci
                  </span>
                )}
              </div>

              {/* Search Field */}
              <div className="relative mb-3">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Ketik Nama Menu"
                  disabled={isMenuSelectionLocked}
                  className="w-full pl-10 pr-4 py-2 bg-stone-50 border border-[#D8CFC4] rounded-lg text-xs placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] focus:bg-white transition disabled:opacity-60"
                />
              </div>

              {/* Category Tabs */}
              <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1">
                {['Semua', 'Minuman', 'Makanan Ringan', 'Makanan Berat'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    disabled={isMenuSelectionLocked}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                      activeCategory === cat
                        ? 'bg-[#8B5E3C] text-white shadow-xs font-semibold'
                        : 'bg-[#FAF6F1] text-stone-700 hover:bg-[#F1E9DF] border border-[#D8CFC4]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Menu Rows List */}
              <div className="space-y-2 overflow-y-auto max-h-[460px] pr-1">
                {filteredMenu.length === 0 ? (
                  <div className="text-center py-10 text-stone-400 text-xs">
                    Tidak ada menu ditemukan.
                  </div>
                ) : (
                  filteredMenu.map((item) => {
                    const inCart = cart.find((ci) => ci.menuItem.id === item.id);
                    const currentQty = inCart ? inCart.quantity : 0;
                    const isOutOfStock = item.stok <= 0;
                    const isLowStock = item.stok > 0 && item.stok < lowStockThreshold;
                    const isMaxReached = currentQty >= item.stok;
                    const alreadyNotified = pendingAlertItemIds.has(item.id);

                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between p-3 rounded-lg border transition ${
                          isOutOfStock
                            ? 'bg-red-50/80 border-red-300'
                            : isLowStock
                            ? 'bg-[#FDF0DC]/70 border-amber-300'
                            : inCart
                            ? 'bg-[#FAF6F1] border-[#8B5E3C]/50'
                            : 'bg-white border-stone-200 hover:border-[#D8CFC4]'
                        }`}
                      >
                        <div className="min-w-0 pr-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-xs text-stone-900 truncate">
                              {item.nama}
                            </span>
                            <span className="font-mono text-[10px] text-stone-500">
                              {item.primaryKey}
                            </span>
                            {isOutOfStock && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#C62828]">
                                <XCircle className="w-3 h-3" />
                                <span>Stok Habis</span>
                              </span>
                            )}
                            {isLowStock && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#B45309]">
                                <AlertTriangle className="w-3 h-3" />
                                <span>Stok Menipis</span>
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-stone-600 flex-wrap">
                            <span className="font-medium text-[#8B5E3C] tabular-nums">
                              {formatIDR(item.harga)}
                            </span>
                            <span aria-hidden="true">&bull;</span>
                            <span
                              className={`tabular-nums ${
                                isOutOfStock
                                  ? 'text-[#C62828] font-bold'
                                  : isLowStock
                                  ? 'text-[#B45309] font-bold'
                                  : ''
                              }`}
                            >
                              Stok: {item.stok}
                              {isLowStock ? ` / Min ${lowStockThreshold}` : ''}
                            </span>
                            {alreadyNotified && (
                              <>
                                <span aria-hidden="true">&bull;</span>
                                <span className="text-[#2E7D32] font-semibold">
                                  Gudang Diberitahu
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {(isOutOfStock || isLowStock) && (
                            <button
                              type="button"
                              onClick={() => openWarehouseNotifyModal([item])}
                              title="Beri tahu pihak gudang tentang stok menu ini"
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition whitespace-nowrap cursor-pointer ${
                                isOutOfStock
                                  ? 'bg-[#C62828] hover:bg-red-800 text-white'
                                  : 'bg-white hover:bg-amber-50 text-[#B45309] border border-amber-400'
                              }`}
                            >
                              <BellRing className="w-3 h-3" />
                              <span>Info Gudang</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleAddToCart(item)}
                          disabled={isMenuSelectionLocked || isOutOfStock || isMaxReached}
                          title={
                            isOutOfStock
                              ? 'Stok habis'
                              : isMaxReached
                              ? 'Stok maksimum tercapai'
                              : 'Tambahkan ke pesanan'
                          }
                          className={`w-10 h-10 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center transition active:scale-90 shrink-0 cursor-pointer ${
                            isOutOfStock || isMaxReached || isMenuSelectionLocked
                              ? 'bg-stone-200 text-stone-400 cursor-not-allowed'
                              : 'bg-[#8B5E3C] hover:bg-[#6F472B] text-white shadow-xs'
                          }`}
                        >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Mobile Quick Checkout Jump Strip when items are in cart */}
              {cart.length > 0 && (
                <div className="lg:hidden mt-3 p-3 rounded-lg bg-[#FAF6F1] border border-[#8B5E3C]/40 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] text-stone-600 tabular-nums">
                      {totalCartItems} item dipilih
                    </div>
                    <div className="font-heading font-bold text-sm text-[#8B5E3C] tabular-nums truncate">
                      {formatIDR(totalAmount)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobilePosPanel('cart')}
                    className="px-3.5 py-2 min-h-[38px] bg-[#8B5E3C] hover:bg-[#6F472B] text-white rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Lanjut Bayar &rarr;
                  </button>
                </div>
              )}

              {/* Bottom Action: Simpan Pilihan Menu */}
              <div className="mt-4 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={handleToggleLockSelection}
                  disabled={cart.length === 0}
                  className={`w-full py-2.5 min-h-[42px] rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${
                    isMenuSelectionLocked
                      ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs'
                      : 'bg-[#8B5E3C] hover:bg-[#6F472B] text-white shadow-xs disabled:opacity-40 disabled:cursor-not-allowed'
                  }`}
                >
                  {isMenuSelectionLocked ? (
                    <>
                      <Unlock className="w-3.5 h-3.5" />
                      <span>Buka Kunci Pilihan Menu</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Simpan Pilihan Menu</span>
                    </>
                  )}
                </button>
                <p className="text-[10px] text-stone-500 text-center mt-1.5">
                  Klik &quot;Simpan Pilihan Menu&quot; untuk mengunci pesanan sebelum memproses pembayaran.
                </p>
              </div>
            </div>

            {/* Right Column: Pesanan & Payment */}
            <div
              className={`lg:col-span-6 bg-white rounded-xl border border-[#D8CFC4] p-4 sm:p-5 shadow-xs space-y-4 min-w-0 ${
                mobilePosPanel === 'cart' ? 'block' : 'hidden lg:block'
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-stone-200">
                <h2 className="font-heading font-bold text-base text-[#2B1D14]">
                  Pesanan
                </h2>
                <span className="text-xs text-stone-500 font-mono tabular-nums">
                  {totalCartItems} item
                </span>
              </div>

              {/* Customer Name Input */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Nama Customer
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Masukkan Nama Customer (cth. Rina)"
                  disabled={paymentStatus === 'Berhasil'}
                  className="w-full px-3 py-2 bg-stone-50 border border-[#D8CFC4] rounded-lg text-xs placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] focus:bg-white transition disabled:opacity-60"
                />
              </div>

              {/* Order Lines */}
              <div className="bg-[#FAF6F1] rounded-lg p-3 border border-[#D8CFC4] min-h-[140px] max-h-[320px] overflow-y-auto">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center py-6 text-stone-400 text-xs">
                    <p>Belum ada menu yang dipilih.</p>
                    <p className="text-[11px] text-stone-400 mt-1">
                      Pilih menu di panel sebelah kiri lalu tekan tombol &quot;+&quot;.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {cart.map((ci) => {
                      const presets = getQuickNotePresets(ci.menuItem.jenis);
                      const showPresets = openQuickNotesForItemId === ci.menuItem.id;
                      return (
                        <div
                          key={ci.menuItem.id}
                          className="bg-white rounded-lg p-2.5 border border-[#D8CFC4]/80 space-y-2"
                        >
                          <div className="flex items-center justify-between text-xs gap-2">
                            <div className="flex-1 min-w-0 pr-1">
                              <div className="font-semibold text-stone-900 truncate">
                                {ci.quantity}x {ci.menuItem.nama}
                              </div>
                              <div className="text-[10px] text-stone-500 tabular-nums">
                                @{formatIDR(ci.menuItem.harga)}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                              {!isMenuSelectionLocked && paymentStatus !== 'Berhasil' && (
                                <div className="flex items-center bg-white rounded-md border border-stone-300">
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateQuantity(ci.menuItem.id, -1)}
                                    className="w-8 h-8 flex items-center justify-center hover:bg-stone-100 text-stone-600 rounded-l-md cursor-pointer"
                                    aria-label="Kurangi jumlah"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="px-2 font-mono text-[11px] font-semibold tabular-nums">
                                    {ci.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateQuantity(ci.menuItem.id, 1)}
                                    disabled={ci.quantity >= ci.menuItem.stok}
                                    className="w-8 h-8 flex items-center justify-center hover:bg-stone-100 text-stone-600 rounded-r-md disabled:opacity-40 cursor-pointer"
                                    aria-label="Tambah jumlah"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                              )}

                              <span className="font-semibold tabular-nums text-stone-900 shrink-0 min-w-[68px] text-right">
                                {formatIDR(ci.menuItem.harga * ci.quantity)}
                              </span>

                              {!isMenuSelectionLocked && paymentStatus !== 'Berhasil' && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveFromCart(ci.menuItem.id)}
                                  className="text-stone-400 hover:text-red-600 w-8 h-8 flex items-center justify-center transition cursor-pointer"
                                  title="Hapus"
                                  aria-label="Hapus item"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Per-menu custom note input & quick presets */}
                          <div className="space-y-1.5 pt-1 border-t border-stone-100">
                            <div className="flex items-center gap-1.5">
                              <div className="relative flex-1 min-w-0">
                                <StickyNote className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#8B5E3C]" />
                                <input
                                  type="text"
                                  maxLength={120}
                                  value={ci.note || ''}
                                  onChange={(e) =>
                                    handleUpdateItemNote(ci.menuItem.id, e.target.value)
                                  }
                                  placeholder="Catatan (cth: kurangi gula / kurangi porsi nasi)"
                                  disabled={paymentStatus === 'Berhasil'}
                                  aria-label={`Catatan untuk ${ci.menuItem.nama}`}
                                  className="w-full pl-8 pr-2.5 py-1.5 bg-[#FAF6F1] border border-[#D8CFC4] rounded-md text-[11px] text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] focus:bg-white transition disabled:opacity-60"
                                />
                              </div>

                              {paymentStatus !== 'Berhasil' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenQuickNotesForItemId(
                                      showPresets ? null : ci.menuItem.id
                                    )
                                  }
                                  className={`px-2 py-1.5 rounded-md text-[10px] font-semibold border transition whitespace-nowrap shrink-0 cursor-pointer ${
                                    showPresets
                                      ? 'bg-[#8B5E3C] text-white border-[#8B5E3C]'
                                      : 'bg-white hover:bg-[#FAF6F1] text-[#8B5E3C] border-[#D8CFC4]'
                                  }`}
                                >
                                  {showPresets ? 'Tutup' : '+ Cepat'}
                                </button>
                              )}
                            </div>

                            {showPresets && paymentStatus !== 'Berhasil' && (
                              <div className="flex flex-wrap gap-1 pt-0.5">
                                {presets.map((preset) => {
                                  const isActive = (ci.note || '')
                                    .toLowerCase()
                                    .includes(preset.toLowerCase());
                                  return (
                                    <button
                                      key={preset}
                                      type="button"
                                      onClick={() =>
                                        handleToggleQuickNotePreset(ci.menuItem.id, preset)
                                      }
                                      className={`px-2 py-1 rounded text-[10px] font-medium border transition cursor-pointer ${
                                        isActive
                                          ? 'bg-[#8B5E3C] text-white border-[#8B5E3C]'
                                          : 'bg-[#FAF6F1] hover:bg-[#F1E9DF] text-stone-700 border-[#D8CFC4]'
                                      }`}
                                    >
                                      {preset}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Total Display */}
              <div className="flex items-center justify-between p-3.5 bg-[#FAF6F1] rounded-lg border border-[#D8CFC4]">
                <span className="font-heading font-bold text-sm text-[#2B1D14]">
                  Total
                </span>
                <span className="font-heading font-bold text-lg text-[#8B5E3C] tabular-nums">
                  {formatIDR(totalAmount)}
                </span>
              </div>

              {/* Metode Pembayaran: 3 cards */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                  Metode Pembayaran
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['QRIS', 'Kartu Debit', 'Cash'] as PaymentMethod[]).map((method) => {
                    const isSelected = paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => {
                          if (paymentStatus === 'Berhasil') return;
                          setPaymentMethod(method);
                          setPaymentStatus('Belum Bayar');
                          setPaymentFailureReason('');
                        }}
                        disabled={paymentStatus === 'Berhasil'}
                        className={`py-2 px-2 rounded-lg text-xs font-medium flex flex-col items-center gap-1 transition cursor-pointer ${
                          isSelected
                            ? 'bg-[#8B5E3C] text-white shadow-xs font-semibold'
                            : 'bg-stone-50 hover:bg-stone-100 text-stone-700 border border-[#D8CFC4]'
                        }`}
                      >
                        {method === 'QRIS' && <QrCode className="w-4 h-4" />}
                        {method === 'Kartu Debit' && <CreditCard className="w-4 h-4" />}
                        {method === 'Cash' && <Banknote className="w-4 h-4" />}
                        <span>{method}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Payment Panel: Dynamic based on chosen method */}
              <div className="p-3 bg-stone-50 rounded-lg border border-[#D8CFC4] space-y-3">
                {paymentMethod === 'QRIS' && (
                  <div className="flex flex-col items-center justify-center text-center space-y-2">
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs font-semibold text-stone-800">
                        Tampilkan QRIS
                      </span>
                      <span className="text-[11px] font-mono text-[#8B5E3C] font-semibold">
                        {formatIDR(totalAmount)}
                      </span>
                    </div>

                    <div className="p-2 bg-white rounded-lg border border-stone-300 shadow-xs inline-block">
                      <canvas ref={qrCanvasRef} className="w-36 h-36" />
                    </div>

                    <p className="text-[10px] text-stone-500 leading-tight">
                      QRIS dibuat otomatis dan terhubung ke akun bank. Minta pelanggan scan dengan GoPay, OVO, BCA, atau aplikasi perbankan.
                    </p>
                  </div>
                )}

                {paymentMethod === 'Kartu Debit' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-stone-800">
                        Instruksi EDC
                      </span>
                      <span className="text-[11px] font-mono text-[#8B5E3C] font-semibold">
                        {formatIDR(totalAmount)}
                      </span>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-stone-200 text-xs space-y-1.5">
                      <p className="text-stone-700 font-medium">
                        &bull; Gesek / masukkan kartu nasabah ke terminal EDC.
                      </p>
                      <p className="text-stone-700 font-medium">
                        &bull; Pastikan nominal yang tertera pada EDC adalah {formatIDR(totalAmount)}.
                      </p>
                      <p className="text-stone-500 text-[11px]">
                        &bull; Tunggu nasabah memasukkan 6 digit PIN debit.
                      </p>
                    </div>

                    {debitStatus === 'idle' && (
                      <button
                        type="button"
                        onClick={() => setDebitStatus('swiped')}
                        className="w-full py-1.5 bg-stone-200 hover:bg-stone-300 text-stone-800 rounded-md text-xs font-medium transition cursor-pointer"
                      >
                        Simulasi: Kartu Dimasukkan ke EDC
                      </button>
                    )}
                    {debitStatus === 'swiped' && (
                      <div className="p-2 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-800 flex items-center justify-between">
                        <span>Menunggu PIN nasabah di EDC...</span>
                        <button
                          type="button"
                          onClick={() => setDebitStatus('pin_ok')}
                          className="px-2 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-[10px] font-semibold cursor-pointer"
                        >
                          PIN Sukses
                        </button>
                      </div>
                    )}
                    {debitStatus === 'pin_ok' && (
                      <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-800 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>EDC Approve: Transaksi Kartu Diotorisasi!</span>
                      </div>
                    )}
                  </div>
                )}

                {paymentMethod === 'Cash' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-stone-800">
                        Terima Cash
                      </span>
                      <span className="text-[11px] font-mono text-[#8B5E3C] font-semibold">
                        Total: {formatIDR(totalAmount)}
                      </span>
                    </div>

                    <div>
                      <input
                        type="number"
                        value={cashReceived}
                        onChange={(e) => setCashReceived(e.target.value)}
                        placeholder="Masukkan Uang Diterima (Rp)"
                        disabled={paymentStatus === 'Berhasil'}
                        className="w-full px-3 py-2 bg-white border border-[#D8CFC4] rounded-lg text-xs placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C]"
                      />
                    </div>

                    {/* Quick cash shortcuts */}
                    {paymentStatus !== 'Berhasil' && (
                      <div className="flex gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setCashReceived(totalAmount.toString())}
                          className="px-2 py-1 bg-stone-200 hover:bg-stone-300 text-stone-700 rounded text-[11px] font-medium cursor-pointer"
                        >
                          Uang Pas
                        </button>
                        <button
                          type="button"
                          onClick={() => setCashReceived('50000')}
                          className="px-2 py-1 bg-stone-200 hover:bg-stone-300 text-stone-700 rounded text-[11px] font-medium cursor-pointer"
                        >
                          50.000
                        </button>
                        <button
                          type="button"
                          onClick={() => setCashReceived('100000')}
                          className="px-2 py-1 bg-stone-200 hover:bg-stone-300 text-stone-700 rounded text-[11px] font-medium cursor-pointer"
                        >
                          100.000
                        </button>
                      </div>
                    )}

                    {/* Kembalian Calculation */}
                    {cashReceivedNum > 0 && (
                      <div
                        className={`p-2.5 rounded-lg border text-xs flex justify-between items-center ${
                          cashReceivedNum >= totalAmount
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-red-50 border-red-200 text-red-900'
                        }`}
                      >
                        <span>
                          {cashReceivedNum >= totalAmount ? 'Kembalian:' : 'Uang Kurang:'}
                        </span>
                        <span className="font-bold text-sm font-mono">
                          {cashReceivedNum >= totalAmount
                            ? formatIDR(cashChange)
                            : formatIDR(totalAmount - cashReceivedNum)}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Status Pembayaran ("Berhasil" / "Tidak Berhasil" + "Ulang") */}
              <div className="pt-2 border-t border-stone-200 space-y-2">
                <span className="block text-xs font-semibold text-stone-700">
                  Status Pembayaran
                </span>

                {paymentStatus === 'Belum Bayar' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handlePaymentSuccess}
                      disabled={cart.length === 0}
                      className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition active:scale-95 disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Berhasil</span>
                    </button>
                    <button
                      type="button"
                      onClick={handlePaymentFailure}
                      disabled={cart.length === 0}
                      className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold shadow-xs transition active:scale-95 disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Tidak Berhasil</span>
                    </button>
                  </div>
                )}

                {paymentStatus === 'Tidak Berhasil' && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 space-y-2">
                    <div className="flex items-center gap-2">
                      <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                      <span className="font-semibold">Pembayaran Gagal!</span>
                    </div>
                    <p className="text-[11px] text-red-700">
                      {paymentFailureReason || 'Pembayaran tidak berhasil diproses.'}
                    </p>
                    <button
                      type="button"
                      onClick={handleRetryPayment}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-md text-xs font-semibold shadow-xs transition cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Ulang Pembayaran</span>
                    </button>
                  </div>
                )}

                {paymentStatus === 'Berhasil' && (
                  <div className="space-y-3">
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      <div>
                        <span className="font-bold">Pembayaran Berhasil!</span>
                        <p className="text-[11px] text-emerald-700">
                          Pesanan {currentTransaction?.orderNumber} otomatis dikirim ke antrian dapur &amp; dicatat di riwayat penjualan.
                        </p>
                      </div>
                    </div>

                    {/* Checklist as specified in Section 3.2 */}
                    <div className="bg-[#FAF6F1] p-3 rounded-lg border border-[#D8CFC4] space-y-1.5 text-xs">
                      <div className="flex items-center gap-2 text-stone-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Struk tercetak</span>
                      </div>
                      <div className="flex items-center gap-2 text-stone-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Struk ke customer</span>
                      </div>
                      <div className="flex items-center gap-2 text-stone-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Stok diperbarui otomatis</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons: Cetak Struk and Transaksi Baru */}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (currentTransaction) onPrintReceipt(currentTransaction);
                  }}
                  disabled={paymentStatus !== 'Berhasil' || !currentTransaction}
                  className="flex-1 py-2.5 bg-[#8B5E3C] hover:bg-[#6F472B] text-white rounded-lg text-xs font-semibold shadow-xs transition flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Struk</span>
                </button>
                <button
                  type="button"
                  onClick={handleNewTransaction}
                  className="flex-1 py-2.5 bg-stone-200 hover:bg-stone-300 text-stone-800 rounded-lg text-xs font-semibold transition active:scale-95 cursor-pointer"
                >
                  Transaksi Baru
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: RIWAYAT PENJUALAN DI KASIR */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          {/* Today Revenue, Processed Transactions & Best Seller Summary Cards */}
          <SalesSummaryCards transactions={transactions} />

          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white rounded-xl border border-[#D8CFC4] p-4 shadow-xs">
              <div className="flex items-center justify-between text-stone-500 mb-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider">
                  Total Omset Berhasil
                </span>
                <DollarSign className="w-4 h-4 text-[#8B5E3C]" />
              </div>
              <div className="text-xl font-heading font-bold text-[#8B5E3C] tabular-nums">
                {formatIDR(totalRevenue)}
              </div>
              <p className="text-[10px] text-stone-500 mt-1">
                Dari {successfulTransactions.length} transaksi sukses
              </p>
            </div>

            <div className="bg-white rounded-xl border border-[#D8CFC4] p-4 shadow-xs">
              <div className="flex items-center justify-between text-stone-500 mb-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider">
                  Transaksi Berhasil
                </span>
                <CheckCircle className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-xl font-heading font-bold text-stone-900 tabular-nums">
                {successfulTransactions.length}{' '}
                <span className="text-xs font-normal text-stone-500">
                  / {transactions.length} total
                </span>
              </div>
              <p className="text-[10px] text-stone-500 mt-1">
                {failedTransactions.length} transaksi gagal / dibatalkan
              </p>
            </div>

            <div className="bg-white rounded-xl border border-[#D8CFC4] p-4 shadow-xs">
              <div className="flex items-center justify-between text-stone-500 mb-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider">
                  Payment Success Rate
                </span>
                <Percent className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-xl font-heading font-bold text-stone-900 tabular-nums">
                {successRate}%
              </div>
              <p className="text-[10px] text-stone-500 mt-1">
                Tingkat keberhasilan EDC &amp; QRIS
              </p>
            </div>

            <div className="bg-white rounded-xl border border-[#D8CFC4] p-4 shadow-xs">
              <div className="flex items-center justify-between text-stone-500 mb-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider">
                  Rata-rata Penjualan (AOV)
                </span>
                <TrendingUp className="w-4 h-4 text-stone-600" />
              </div>
              <div className="text-xl font-heading font-bold text-stone-900 tabular-nums">
                {formatIDR(averageOrderValue)}
              </div>
              <p className="text-[10px] text-stone-500 mt-1">
                Per transaksi pelanggan
              </p>
            </div>
          </div>

          {/* 7-Day Sales Trend Bar Chart */}
          <SalesTrendChart transactions={transactions} />

          {/* Filter & Search Bar */}
          <div className="bg-white rounded-xl border border-[#D8CFC4] p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Cari No. Pesanan (#010), nama customer, atau menu..."
                className="w-full pl-10 pr-4 py-2 bg-stone-50 border border-[#D8CFC4] rounded-lg text-xs placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] focus:bg-white transition"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Filter Metode */}
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-stone-500 font-medium">Metode:</span>
                <select
                  value={historyMethodFilter}
                  onChange={(e) => setHistoryMethodFilter(e.target.value)}
                  className="bg-stone-50 border border-[#D8CFC4] rounded-lg px-2.5 py-1.5 text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C]"
                >
                  <option value="Semua">Semua Metode</option>
                  <option value="QRIS">QRIS</option>
                  <option value="Kartu Debit">Kartu Debit</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>

              {/* Filter Status */}
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-stone-500 font-medium">Status:</span>
                <select
                  value={historyStatusFilter}
                  onChange={(e) => setHistoryStatusFilter(e.target.value)}
                  className="bg-stone-50 border border-[#D8CFC4] rounded-lg px-2.5 py-1.5 text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C]"
                >
                  <option value="Semua">Semua Status</option>
                  <option value="Berhasil">Berhasil</option>
                  <option value="Tidak Berhasil">Tidak Berhasil</option>
                </select>
              </div>
            </div>
          </div>

          {/* Sales History Table Card */}
          <div className="bg-white rounded-xl border border-[#D8CFC4] overflow-hidden shadow-xs">
            <div className="p-4 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-[#8B5E3C]" />
                <h2 className="font-heading font-bold text-base text-[#2B1D14]">
                  Daftar Riwayat Transaksi Kasir
                </h2>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-xs text-stone-500 font-medium tabular-nums">
                  Menampilkan {filteredHistory.length} dari {transactions.length} transaksi
                </span>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  disabled={filteredHistory.length === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#8B5E3C] hover:bg-[#6F472B] text-white text-xs font-semibold rounded-lg shadow-xs transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Ekspor CSV</span>
                </button>
              </div>
            </div>

            {exportSuccessMsg && (
              <div className="px-4 py-2.5 bg-emerald-50 border-b border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{exportSuccessMsg}</span>
              </div>
            )}

            {/* Mobile Transaction Card List (< md) */}
            <div className="md:hidden divide-y divide-stone-200">
              {filteredHistory.length === 0 ? (
                <div className="py-12 px-4 text-center text-stone-400 text-xs">
                  Tidak ada riwayat transaksi yang cocok dengan filter pencarian.
                </div>
              ) : (
                filteredHistory.map((tx) => (
                  <div key={tx.id} className="p-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono font-bold text-[#8B5E3C] shrink-0">
                          {tx.orderNumber}
                        </span>
                        <span className="font-semibold text-stone-900 truncate">
                          {tx.customerName}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                          tx.paymentStatus === 'Berhasil'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {tx.paymentStatus}
                      </span>
                    </div>

                    <p className="text-stone-600 text-[11px] line-clamp-2">
                      {tx.items
                        .map(
                          (it) =>
                            `${it.quantity}x ${it.nama}${it.note ? ` (${it.note})` : ''}`
                        )
                        .join(', ')}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="text-[11px] text-stone-500 tabular-nums">
                        {tx.timestamp} &middot; {tx.paymentMethod} &middot; {tx.cashierRole}
                      </div>
                      <span className="font-bold text-sm text-stone-900 tabular-nums shrink-0">
                        {formatIDR(tx.total)}
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedHistoryTx(tx)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-md text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Detail</span>
                      </button>
                      {tx.paymentStatus === 'Berhasil' && (
                        <button
                          type="button"
                          onClick={() => onPrintReceipt(tx)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-md text-xs font-semibold bg-[#8B5E3C] hover:bg-[#6F472B] text-white shadow-2xs transition active:scale-95 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Cetak Struk</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Transaction Table (md+) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF6F1] text-stone-700 font-semibold border-b border-[#D8CFC4]">
                  <tr>
                    <th className="py-3 px-4">No. Pesanan</th>
                    <th className="py-3 px-4">Waktu</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Item Dipesan</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4">Metode</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Kasir</th>
                    <th className="py-3 px-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {filteredHistory.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-stone-400 text-xs">
                        Tidak ada riwayat transaksi yang cocok dengan filter pencarian.
                      </td>
                    </tr>
                  ) : (
                    filteredHistory.map((tx) => (
                      <tr key={tx.id} className="hover:bg-stone-50 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-[#8B5E3C]">
                          {tx.orderNumber}
                        </td>
                        <td className="py-3 px-4 text-stone-600 whitespace-nowrap">
                          {tx.timestamp}
                        </td>
                        <td className="py-3 px-4 font-medium text-stone-900">
                          {tx.customerName}
                        </td>
                        <td className="py-3 px-4">
                          <div
                            className="max-w-[240px] truncate text-stone-700"
                            title={tx.items
                              .map(
                                (it) =>
                                  `${it.quantity}x ${it.nama}${
                                    it.note ? ` (${it.note})` : ''
                                  }`
                              )
                              .join(', ')}
                          >
                            {tx.items
                              .map(
                                (it) =>
                                  `${it.quantity}x ${it.nama}${
                                    it.note ? ` (${it.note})` : ''
                                  }`
                              )
                              .join(', ')}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-bold tabular-nums text-stone-900 whitespace-nowrap">
                          {formatIDR(tx.total)}
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-stone-100 text-stone-800 border border-stone-200">
                            {tx.paymentMethod === 'QRIS' && <QrCode className="w-3 h-3" />}
                            {tx.paymentMethod === 'Kartu Debit' && <CreditCard className="w-3 h-3" />}
                            {tx.paymentMethod === 'Cash' && <Banknote className="w-3 h-3" />}
                            <span>{tx.paymentMethod}</span>
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold ${
                              tx.paymentStatus === 'Berhasil'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {tx.paymentStatus === 'Berhasil' ? (
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <XCircle className="w-3 h-3 text-red-600" />
                            )}
                            <span>{tx.paymentStatus}</span>
                          </span>
                        </td>
                        <td className="py-3 px-4 text-stone-600">
                          <span className="px-1.5 py-0.5 bg-[#FAF6F1] rounded text-[10px] font-semibold border border-[#D8CFC4]">
                            {tx.cashierRole}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedHistoryTx(tx)}
                              title="Lihat detail transaksi"
                              className="p-1.5 rounded-md text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {tx.paymentStatus === 'Berhasil' && (
                              <button
                                type="button"
                                onClick={() => onPrintReceipt(tx)}
                                title="Cetak ulang struk thermal"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-[#8B5E3C] hover:bg-[#6F472B] text-white shadow-2xs transition active:scale-95 cursor-pointer"
                              >
                                <Printer className="w-3 h-3" />
                                <span>Cetak</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quick return button to POS */}
          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => setActiveTab('pos')}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8B5E3C] hover:bg-[#6F472B] text-white text-xs font-semibold rounded-lg shadow-sm transition active:scale-95 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Kembali ke Mesin Kasir &amp; Catat Pesanan Baru</span>
            </button>
          </div>
        </div>
      )}

      {/* Transaction Details Modal */}
      {selectedHistoryTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-stone-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-[#2B1D14] text-white px-5 py-3.5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#FAF6F1]" />
                <h3 className="font-heading font-semibold text-sm text-[#FAF6F1]">
                  Detail Transaksi {selectedHistoryTx.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedHistoryTx(null)}
                className="text-stone-300 hover:text-white p-1.5 rounded transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4 bg-white text-xs overflow-y-auto">
              <div className="grid grid-cols-2 gap-3 p-3 bg-[#FAF6F1] rounded-lg border border-[#D8CFC4]">
                <div>
                  <span className="text-stone-500 block">Waktu:</span>
                  <span className="font-semibold text-stone-900">{selectedHistoryTx.timestamp}</span>
                </div>
                <div>
                  <span className="text-stone-500 block">Customer:</span>
                  <span className="font-semibold text-stone-900">{selectedHistoryTx.customerName}</span>
                </div>
                <div>
                  <span className="text-stone-500 block">Metode Pembayaran:</span>
                  <span className="font-semibold text-stone-900">{selectedHistoryTx.paymentMethod}</span>
                </div>
                <div>
                  <span className="text-stone-500 block">Kasir Bertugas:</span>
                  <span className="font-semibold text-stone-900">{selectedHistoryTx.cashierRole}</span>
                </div>
              </div>

              <div>
                <span className="font-semibold text-stone-700 block mb-2">
                  Daftar Pesanan:
                </span>
                <div className="border border-stone-200 rounded-lg divide-y divide-stone-100">
                  {selectedHistoryTx.items.map((item, idx) => (
                    <div key={idx} className="p-2.5 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium text-stone-900">
                          {item.quantity}x {item.nama}
                        </div>
                        <div className="text-[10px] text-stone-500 font-mono">
                          {item.primaryKey} &bull; @{formatIDR(item.harga)}
                        </div>
                        {item.note && (
                          <div className="text-[11px] text-[#8B5E3C] italic mt-0.5 break-words">
                            Catatan: {item.note}
                          </div>
                        )}
                      </div>
                      <span className="font-semibold tabular-nums text-stone-800 shrink-0">
                        {formatIDR(item.subtotal)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-stone-200 space-y-1.5">
                <div className="flex justify-between text-sm font-bold">
                  <span>Total Transaksi:</span>
                  <span className="text-[#8B5E3C] font-mono">{formatIDR(selectedHistoryTx.total)}</span>
                </div>

                {selectedHistoryTx.cashReceived !== undefined && (
                  <>
                    <div className="flex justify-between text-stone-600">
                      <span>Uang Diterima:</span>
                      <span>{formatIDR(selectedHistoryTx.cashReceived)}</span>
                    </div>
                    <div className="flex justify-between text-stone-600">
                      <span>Kembalian:</span>
                      <span>{formatIDR(selectedHistoryTx.cashChange || 0)}</span>
                    </div>
                  </>
                )}

                <div className="flex justify-between items-center pt-2">
                  <span className="text-stone-600">Status Pembayaran:</span>
                  <span
                    className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                      selectedHistoryTx.paymentStatus === 'Berhasil'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {selectedHistoryTx.paymentStatus}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-3 bg-stone-50 border-t border-stone-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedHistoryTx(null)}
                className="px-3 py-1.5 text-xs text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-100 transition cursor-pointer"
              >
                Tutup
              </button>
              {selectedHistoryTx.paymentStatus === 'Berhasil' && (
                <button
                  type="button"
                  onClick={() => {
                    const tx = selectedHistoryTx;
                    setSelectedHistoryTx(null);
                    onPrintReceipt(tx);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#8B5E3C] hover:bg-[#6F472B] rounded-lg shadow-sm transition active:scale-95 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak Struk Thermal</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Warehouse Notification Modal */}
      {warehouseModalItems && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-[#D8CFC4] overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-[#2B1D14] text-white px-5 py-3.5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <BellRing className="w-4 h-4 text-[#D97706]" />
                <h3 className="font-heading font-semibold text-sm text-[#FAF6F1]">
                  Beri Tahu Pihak Gudang (Restock)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setWarehouseModalItems(null)}
                className="text-stone-300 hover:text-white p-1.5 rounded transition cursor-pointer"
                aria-label="Tutup modal peringatan gudang"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmSendWarehouseAlert} className="p-4 sm:p-5 space-y-4 text-xs overflow-y-auto">
              <p className="text-stone-600 leading-relaxed">
                Kirim laporan stok di bawah batas minimum (<strong>{lowStockThreshold}</strong>) ke sistem gudang (halaman <strong>Stock Masuk</strong>) atau salin pesan untuk grup chat staf gudang.
              </p>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {warehouseModalItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#FAF6F1] border border-[#D8CFC4]"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-stone-900 flex items-center gap-1.5">
                        <span className="font-mono text-[#8B5E3C]">{item.primaryKey}</span>
                        <span className="truncate">{item.nama}</span>
                      </div>
                      <div className="text-[11px] text-stone-600 mt-0.5 tabular-nums">
                        Sisa saat ini:{' '}
                        <strong className={item.stok === 0 ? 'text-[#C62828]' : 'text-[#B45309]'}>
                          {item.stok}
                        </strong>{' '}
                        &middot; Batas min: {lowStockThreshold}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[11px] text-stone-600 font-medium">Minta +</span>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        value={warehouseRequestedQtys[item.id] ?? 20}
                        onChange={(e) =>
                          setWarehouseRequestedQtys((prev) => ({
                            ...prev,
                            [item.id]: Math.max(1, parseInt(e.target.value, 10) || 1),
                          }))
                        }
                        className="w-16 px-2 py-1.5 bg-white border border-[#D8CFC4] rounded-md text-center font-mono font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C]"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Catatan Tambahan untuk Gudang (Opsional)
                </label>
                <input
                  type="text"
                  value={warehouseNote}
                  onChange={(e) => setWarehouseNote(e.target.value)}
                  placeholder="cth. Tolong kirim segera ke kasir depan, antrean ramai."
                  className="w-full px-3 py-2 bg-stone-50 border border-[#D8CFC4] rounded-lg text-xs placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#8B5E3C] focus:bg-white transition"
                />
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2 border-t border-stone-200">
                <button
                  type="button"
                  onClick={handleCopyWarehouseMessage}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 border border-[#D8CFC4] rounded-lg transition whitespace-nowrap cursor-pointer"
                >
                  {copiedWarehouseMsg ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2E7D32]" />
                      <span>Pesan Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Pesan Gudang</span>
                    </>
                  )}
                </button>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setWarehouseModalItems(null)}
                    className="px-3.5 py-2 text-xs font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-100 transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#8B5E3C] hover:bg-[#6F472B] rounded-lg shadow-sm transition active:scale-95 whitespace-nowrap cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Kirim ke Gudang</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
