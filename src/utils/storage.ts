import {
  Account,
  MenuItem,
  StockHistoryItem,
  KitchenOrder,
  UserRole,
  Transaction,
  ActivityLog,
  WarehouseAlert
} from '../types/index.ts';

const STORAGE_KEYS = {
  ACCOUNTS: 'senja_pos_accounts',
  MENU: 'senja_pos_menu',
  STOCK_HISTORY: 'senja_pos_stock_history',
  KITCHEN_ORDERS: 'senja_pos_kitchen_orders',
  TRANSACTIONS: 'senja_pos_transactions',
  ACTIVITY_LOGS: 'senja_pos_activity_logs',
  LOW_STOCK_THRESHOLD: 'senja_pos_low_stock_threshold',
  WAREHOUSE_ALERTS: 'senja_pos_warehouse_alerts',
  SESSION_ROLE: 'senja_pos_session_role',
  SESSION_USER: 'senja_pos_session_user',
};

// Initial data according to Blueprint specifications
export const INITIAL_ACCOUNTS: Account[] = [
  {
    id: 'acc-1',
    emailOrPhone: 'owner@senjacafe.id',
    name: 'Pak Rafael (Owner)',
    role: 'Owner',
    password: 'password123',
  },
  {
    id: 'acc-2',
    emailOrPhone: 'kasir@senjacafe.id',
    name: 'Budi (Kasir)',
    role: 'Kasir',
    password: 'password123',
  },
  {
    id: 'acc-3',
    emailOrPhone: 'dapur@senjacafe.id',
    name: 'Chef Komang (Dapur)',
    role: 'Dapur',
    password: 'password123',
  },
  {
    id: 'acc-4',
    emailOrPhone: '081234567890',
    name: 'Staf Mobile',
    role: 'Kasir',
    password: 'password123',
  }
];

export const INITIAL_MENU: MenuItem[] = [
  {
    id: 'item-1',
    primaryKey: 'MN-001',
    nama: 'Es Kopi Susu',
    jenis: 'Minuman',
    harga: 25000,
    stok: 24,
  },
  {
    id: 'item-2',
    primaryKey: 'MN-002',
    nama: 'Teh Lemon',
    jenis: 'Minuman',
    harga: 18000,
    stok: 30,
  },
  {
    id: 'item-3',
    primaryKey: 'MN-003',
    nama: 'Caramel Macchiato',
    jenis: 'Minuman',
    harga: 28000,
    stok: 20,
  },
  {
    id: 'item-4',
    primaryKey: 'MR-014',
    nama: 'Kentang Goreng',
    jenis: 'Makanan Ringan',
    harga: 22000,
    stok: 18,
  },
  {
    id: 'item-5',
    primaryKey: 'MR-020',
    nama: 'Croissant',
    jenis: 'Makanan Ringan',
    harga: 24000,
    stok: 15,
  },
  {
    id: 'item-6',
    primaryKey: 'MB-031',
    nama: 'Nasi Ayam Bakar',
    jenis: 'Makanan Berat',
    harga: 38000,
    stok: 12,
  },
  {
    id: 'item-7',
    primaryKey: 'MB-032',
    nama: 'Mie Goreng Senja',
    jenis: 'Makanan Berat',
    harga: 32000,
    stok: 16,
  },
];

export const INITIAL_STOCK_HISTORY: StockHistoryItem[] = [
  {
    id: 'sh-1',
    tanggal: '28 Okt',
    menuName: 'Es Kopi Susu',
    primaryKey: 'MN-001',
    jumlah: 24,
    oleh: 'Owner',
  },
  {
    id: 'sh-2',
    tanggal: '27 Okt',
    menuName: 'Nasi Ayam Bakar',
    primaryKey: 'MB-031',
    jumlah: 12,
    oleh: 'Kasir',
  },
  {
    id: 'sh-3',
    tanggal: '27 Okt',
    menuName: 'Kentang Goreng',
    primaryKey: 'MR-014',
    jumlah: 30,
    oleh: 'Owner',
  },
  {
    id: 'sh-4',
    tanggal: '26 Okt',
    menuName: 'Croissant',
    primaryKey: 'MR-020',
    jumlah: 20,
    oleh: 'Owner',
  },
  {
    id: 'sh-5',
    tanggal: '25 Okt',
    menuName: 'Teh Lemon',
    primaryKey: 'MN-002',
    jumlah: 40,
    oleh: 'Kasir',
  },
  {
    id: 'sh-6',
    tanggal: '24 Okt',
    menuName: 'Es Kopi Susu',
    primaryKey: 'MN-001',
    jumlah: 18,
    oleh: 'Owner',
  },
];

export const INITIAL_KITCHEN_ORDERS: KitchenOrder[] = [
  {
    id: 'ord-1',
    orderNumber: '#012',
    customerName: 'Rina',
    items: [
      { nama: 'Es Kopi Susu', qty: 2 },
      { nama: 'Kentang Goreng', qty: 1 },
    ],
    status: 'Konfirmasi Pesanan',
    createdAt: Date.now() - 2000,
    timerRemaining: 3,
    timerActive: true,
  },
  {
    id: 'ord-2',
    orderNumber: '#011',
    customerName: 'Made',
    items: [
      { nama: 'Nasi Ayam Bakar', qty: 1 },
    ],
    status: 'Menunggu',
    createdAt: Date.now() - 45000,
    timerRemaining: 0,
    timerActive: false,
  },
  {
    id: 'ord-3',
    orderNumber: '#010',
    customerName: 'Ayu',
    items: [
      { nama: 'Croissant', qty: 1 },
      { nama: 'Teh Lemon', qty: 1 },
    ],
    status: 'Dibuat',
    createdAt: Date.now() - 120000,
    timerRemaining: 0,
    timerActive: false,
  },
  {
    id: 'ord-4',
    orderNumber: '#009',
    customerName: 'Komang',
    items: [
      { nama: 'Es Kopi Susu', qty: 1 },
    ],
    status: 'Selesai',
    createdAt: Date.now() - 300000,
    timerRemaining: 0,
    timerActive: false,
    completedAt: '12:45',
  },
];

// Helper functions for LocalStorage
export function getStoredAccounts(): Account[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ACCOUNTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(INITIAL_ACCOUNTS));
      return INITIAL_ACCOUNTS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_ACCOUNTS;
  }
}

export function saveAccounts(accounts: Account[]) {
  localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(accounts));
}

export function getStoredMenu(): MenuItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MENU);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(INITIAL_MENU));
      return INITIAL_MENU;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_MENU;
  }
}

export function saveMenu(menu: MenuItem[]) {
  localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(menu));
}

export function getStoredStockHistory(): StockHistoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STOCK_HISTORY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.STOCK_HISTORY, JSON.stringify(INITIAL_STOCK_HISTORY));
      return INITIAL_STOCK_HISTORY;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_STOCK_HISTORY;
  }
}

export function saveStockHistory(history: StockHistoryItem[]) {
  localStorage.setItem(STORAGE_KEYS.STOCK_HISTORY, JSON.stringify(history));
}

export function getStoredKitchenOrders(): KitchenOrder[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.KITCHEN_ORDERS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.KITCHEN_ORDERS, JSON.stringify(INITIAL_KITCHEN_ORDERS));
      return INITIAL_KITCHEN_ORDERS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_KITCHEN_ORDERS;
  }
}

export function saveKitchenOrders(orders: KitchenOrder[]) {
  localStorage.setItem(STORAGE_KEYS.KITCHEN_ORDERS, JSON.stringify(orders));
}

export function getLocalDateKey(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function daysAgoDateKey(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return getLocalDateKey(d);
}

const HISTORICAL_BASELINE_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-hist-1',
    orderNumber: '#005',
    customerName: 'Nadia Putri',
    items: [
      { primaryKey: 'MN-003', nama: 'Caramel Macchiato', harga: 28000, quantity: 3, subtotal: 84000 },
      { primaryKey: 'MR-020', nama: 'Croissant', harga: 24000, quantity: 3, subtotal: 72000 },
      { primaryKey: 'MB-031', nama: 'Nasi Ayam Bakar', harga: 38000, quantity: 2, subtotal: 76000 },
    ],
    total: 232000,
    paymentMethod: 'QRIS',
    paymentStatus: 'Berhasil',
    timestamp: '16:20',
    dateKey: daysAgoDateKey(1),
    cashierRole: 'Kasir',
  },
  {
    id: 'tx-hist-1b',
    orderNumber: '#004',
    customerName: 'Rizky Mahendra',
    items: [
      { primaryKey: 'MN-001', nama: 'Es Kopi Susu', harga: 25000, quantity: 2, subtotal: 50000 },
      { primaryKey: 'MR-014', nama: 'Kentang Goreng', harga: 22000, quantity: 2, subtotal: 44000 },
    ],
    total: 94000,
    paymentMethod: 'Cash',
    paymentStatus: 'Berhasil',
    cashReceived: 100000,
    cashChange: 6000,
    timestamp: '11:10',
    dateKey: daysAgoDateKey(1),
    cashierRole: 'Kasir',
  },
  {
    id: 'tx-hist-2',
    orderNumber: '#003',
    customerName: 'Tania Wijaya',
    items: [
      { primaryKey: 'MB-031', nama: 'Nasi Ayam Bakar', harga: 38000, quantity: 4, subtotal: 152000 },
      { primaryKey: 'MN-001', nama: 'Es Kopi Susu', harga: 25000, quantity: 4, subtotal: 100000 },
      { primaryKey: 'MR-014', nama: 'Kentang Goreng', harga: 22000, quantity: 2, subtotal: 44000 },
    ],
    total: 296000,
    paymentMethod: 'Kartu Debit',
    paymentStatus: 'Berhasil',
    timestamp: '19:05',
    dateKey: daysAgoDateKey(2),
    cashierRole: 'Owner',
  },
  {
    id: 'tx-hist-3',
    orderNumber: '#002',
    customerName: 'Hendra Gunawan',
    items: [
      { primaryKey: 'MB-032', nama: 'Mie Goreng Senja', harga: 32000, quantity: 3, subtotal: 96000 },
      { primaryKey: 'MN-002', nama: 'Teh Lemon', harga: 18000, quantity: 4, subtotal: 72000 },
    ],
    total: 168000,
    paymentMethod: 'QRIS',
    paymentStatus: 'Berhasil',
    timestamp: '14:45',
    dateKey: daysAgoDateKey(3),
    cashierRole: 'Kasir',
  },
  {
    id: 'tx-hist-4',
    orderNumber: '#001',
    customerName: 'Larasati',
    items: [
      { primaryKey: 'MN-003', nama: 'Caramel Macchiato', harga: 28000, quantity: 4, subtotal: 112000 },
      { primaryKey: 'MR-020', nama: 'Croissant', harga: 24000, quantity: 4, subtotal: 96000 },
      { primaryKey: 'MB-032', nama: 'Mie Goreng Senja', harga: 32000, quantity: 2, subtotal: 64000 },
    ],
    total: 272000,
    paymentMethod: 'QRIS',
    paymentStatus: 'Berhasil',
    timestamp: '15:30',
    dateKey: daysAgoDateKey(4),
    cashierRole: 'Kasir',
  },
  {
    id: 'tx-hist-5',
    orderNumber: '#099',
    customerName: 'Gita Savitri',
    items: [
      { primaryKey: 'MN-001', nama: 'Es Kopi Susu', harga: 25000, quantity: 3, subtotal: 75000 },
      { primaryKey: 'MR-014', nama: 'Kentang Goreng', harga: 22000, quantity: 2, subtotal: 44000 },
    ],
    total: 119000,
    paymentMethod: 'Cash',
    paymentStatus: 'Berhasil',
    cashReceived: 120000,
    cashChange: 1000,
    timestamp: '10:15',
    dateKey: daysAgoDateKey(5),
    cashierRole: 'Kasir',
  },
  {
    id: 'tx-hist-6',
    orderNumber: '#098',
    customerName: 'Arif Rahman',
    items: [
      { primaryKey: 'MB-031', nama: 'Nasi Ayam Bakar', harga: 38000, quantity: 3, subtotal: 114000 },
      { primaryKey: 'MN-003', nama: 'Caramel Macchiato', harga: 28000, quantity: 2, subtotal: 56000 },
      { primaryKey: 'MN-002', nama: 'Teh Lemon', harga: 18000, quantity: 2, subtotal: 36000 },
    ],
    total: 206000,
    paymentMethod: 'Kartu Debit',
    paymentStatus: 'Berhasil',
    timestamp: '13:50',
    dateKey: daysAgoDateKey(6),
    cashierRole: 'Owner',
  },
];

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-010',
    orderNumber: '#010',
    customerName: 'Ayu',
    items: [
      { primaryKey: 'MR-020', nama: 'Croissant', harga: 24000, quantity: 1, subtotal: 24000 },
      { primaryKey: 'MN-002', nama: 'Teh Lemon', harga: 18000, quantity: 1, subtotal: 18000 },
    ],
    total: 42000,
    paymentMethod: 'QRIS',
    paymentStatus: 'Berhasil',
    timestamp: '12:40',
    dateKey: daysAgoDateKey(0),
    cashierRole: 'Kasir',
  },
  {
    id: 'tx-009',
    orderNumber: '#009',
    customerName: 'Komang',
    items: [
      { primaryKey: 'MN-001', nama: 'Es Kopi Susu', harga: 25000, quantity: 1, subtotal: 25000 },
    ],
    total: 25000,
    paymentMethod: 'Cash',
    paymentStatus: 'Berhasil',
    cashReceived: 50000,
    cashChange: 25000,
    timestamp: '12:30',
    dateKey: daysAgoDateKey(0),
    cashierRole: 'Kasir',
  },
  {
    id: 'tx-008',
    orderNumber: '#008',
    customerName: 'Budi Santoso',
    items: [
      { primaryKey: 'MN-001', nama: 'Es Kopi Susu', harga: 25000, quantity: 2, subtotal: 50000 },
      { primaryKey: 'MR-014', nama: 'Kentang Goreng', harga: 22000, quantity: 1, subtotal: 22000 },
    ],
    total: 72000,
    paymentMethod: 'Kartu Debit',
    paymentStatus: 'Berhasil',
    timestamp: '12:15',
    dateKey: daysAgoDateKey(0),
    cashierRole: 'Kasir',
  },
  {
    id: 'tx-007',
    orderNumber: '#007',
    customerName: 'Doni Pratama',
    items: [
      { primaryKey: 'MB-031', nama: 'Nasi Ayam Bakar', harga: 38000, quantity: 1, subtotal: 38000 },
      { primaryKey: 'MN-002', nama: 'Teh Lemon', harga: 18000, quantity: 1, subtotal: 18000 },
    ],
    total: 56000,
    paymentMethod: 'QRIS',
    paymentStatus: 'Berhasil',
    timestamp: '11:55',
    dateKey: daysAgoDateKey(0),
    cashierRole: 'Owner',
  },
  {
    id: 'tx-006',
    orderNumber: '#006',
    customerName: 'Siti Rahma',
    items: [
      { primaryKey: 'MB-032', nama: 'Mie Goreng Senja', harga: 32000, quantity: 1, subtotal: 32000 },
    ],
    total: 32000,
    paymentMethod: 'Kartu Debit',
    paymentStatus: 'Tidak Berhasil',
    timestamp: '11:40',
    dateKey: daysAgoDateKey(0),
    cashierRole: 'Kasir',
  },
  ...HISTORICAL_BASELINE_TRANSACTIONS,
];

export function getStoredTransactions(): Transaction[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(INITIAL_TRANSACTIONS));
      return INITIAL_TRANSACTIONS;
    }
    const parsed: Transaction[] = JSON.parse(raw);
    const hasAnyDateKey = parsed.some((tx) => Boolean(tx.dateKey));
    if (!hasAnyDateKey && parsed.length > 0) {
      const todayKey = getLocalDateKey(new Date());
      const migrated = [
        ...parsed.map((tx) => ({ ...tx, dateKey: todayKey })),
        ...HISTORICAL_BASELINE_TRANSACTIONS,
      ];
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(migrated));
      return migrated;
    }
    return parsed;
  } catch {
    return INITIAL_TRANSACTIONS;
  }
}

export function saveTransactions(transactions: Transaction[]) {
  localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
}

// Session Role & User
export function getSessionRole(): UserRole {
  try {
    const role = sessionStorage.getItem(STORAGE_KEYS.SESSION_ROLE);
    if (role === 'Owner' || role === 'Kasir' || role === 'Dapur') {
      return role;
    }
    // Default initial role for preview is Owner so everything can be tested immediately
    return 'Owner';
  } catch {
    return 'Owner';
  }
}

export function setSessionRole(role: UserRole | null) {
  if (role) {
    sessionStorage.setItem(STORAGE_KEYS.SESSION_ROLE, role);
  } else {
    sessionStorage.removeItem(STORAGE_KEYS.SESSION_ROLE);
  }
}

export function getSessionUser(): Account | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEYS.SESSION_USER);
    if (raw) return JSON.parse(raw);
    return null;
  } catch {
    return null;
  }
}

export function setSessionUser(account: Account | null) {
  if (account) {
    sessionStorage.setItem(STORAGE_KEYS.SESSION_USER, JSON.stringify(account));
    setSessionRole(account.role);
  } else {
    sessionStorage.removeItem(STORAGE_KEYS.SESSION_USER);
    sessionStorage.removeItem(STORAGE_KEYS.SESSION_ROLE);
  }
}

// Activity Logs Storage
export const INITIAL_ACTIVITY_LOGS: ActivityLog[] = [
  {
    id: 'log-init-1',
    timestamp: '12:40:12',
    actorName: 'Budi (Kasir)',
    actorIdentifier: 'kasir@senjacafe.id',
    role: 'Kasir',
    category: 'Perubahan Stok',
    action: 'Pengurangan Stok (Kasir)',
    detail: 'Croissant (MR-020): 16 -> 15 (-1) · Transaksi #010',
  },
  {
    id: 'log-init-2',
    timestamp: '12:30:05',
    actorName: 'Budi (Kasir)',
    actorIdentifier: 'kasir@senjacafe.id',
    role: 'Kasir',
    category: 'Perubahan Stok',
    action: 'Pengurangan Stok (Kasir)',
    detail: 'Es Kopi Susu (MN-001): 25 -> 24 (-1) · Transaksi #009',
  },
  {
    id: 'log-init-3',
    timestamp: '11:20:44',
    actorName: 'Chef Komang (Dapur)',
    actorIdentifier: 'dapur@senjacafe.id',
    role: 'Dapur',
    category: 'Autentikasi',
    action: 'Login',
    detail: 'Masuk ke sistem sebagai Dapur',
  },
  {
    id: 'log-init-4',
    timestamp: '09:15:30',
    actorName: 'Pak Rafael (Owner)',
    actorIdentifier: 'owner@senjacafe.id',
    role: 'Owner',
    category: 'Perubahan Stok',
    action: 'Stock Masuk',
    detail: 'Es Kopi Susu (MN-001): 0 -> 24 (+24)',
  },
  {
    id: 'log-init-5',
    timestamp: '08:05:18',
    actorName: 'Budi (Kasir)',
    actorIdentifier: 'kasir@senjacafe.id',
    role: 'Kasir',
    category: 'Autentikasi',
    action: 'Login',
    detail: 'Masuk ke sistem sebagai Kasir',
  },
  {
    id: 'log-init-6',
    timestamp: '08:00:00',
    actorName: 'Pak Rafael (Owner)',
    actorIdentifier: 'owner@senjacafe.id',
    role: 'Owner',
    category: 'Autentikasi',
    action: 'Login',
    detail: 'Masuk ke sistem sebagai Owner',
  },
];

export function getStoredActivityLogs(): ActivityLog[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOGS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOGS, JSON.stringify(INITIAL_ACTIVITY_LOGS));
      return INITIAL_ACTIVITY_LOGS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_ACTIVITY_LOGS;
  }
}

export function saveActivityLogs(logs: ActivityLog[]) {
  localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOGS, JSON.stringify(logs));
}

export function formatActivityTimestamp(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const month = months[date.getMonth()];
  const time = date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  return `${day} ${month}, ${time}`;
}

export const DEFAULT_LOW_STOCK_THRESHOLD = 15;

export function getStoredLowStockThreshold(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LOW_STOCK_THRESHOLD);
    if (!raw) return DEFAULT_LOW_STOCK_THRESHOLD;
    const parsed = parseInt(raw, 10);
    return !isNaN(parsed) && parsed >= 1 ? parsed : DEFAULT_LOW_STOCK_THRESHOLD;
  } catch {
    return DEFAULT_LOW_STOCK_THRESHOLD;
  }
}

export function saveLowStockThreshold(threshold: number) {
  localStorage.setItem(STORAGE_KEYS.LOW_STOCK_THRESHOLD, String(Math.max(1, threshold)));
}

export function getStoredWarehouseAlerts(): WarehouseAlert[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.WAREHOUSE_ALERTS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveWarehouseAlerts(alerts: WarehouseAlert[]) {
  localStorage.setItem(STORAGE_KEYS.WAREHOUSE_ALERTS, JSON.stringify(alerts));
}

// Format IDR Currency
export function formatIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount).replace(/\s/g, ' ');
}
