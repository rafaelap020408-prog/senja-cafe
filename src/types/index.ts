export type UserRole = 'Owner' | 'Kasir' | 'Dapur';

export interface Account {
  id: string;
  emailOrPhone: string;
  role: UserRole;
  password?: string;
  name: string;
}

export type MenuCategory = 'Minuman' | 'Makanan Ringan' | 'Makanan Berat';

export interface MenuItem {
  id: string;
  primaryKey: string; // e.g. "MN-001"
  nama: string;
  jenis: MenuCategory;
  harga: number;
  stok: number;
}

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
  note?: string;
}

export type PaymentMethod = 'QRIS' | 'Kartu Debit' | 'Cash';
export type PaymentStatus = 'Belum Bayar' | 'Berhasil' | 'Tidak Berhasil';

export interface Transaction {
  id: string;
  orderNumber: string; // e.g. "#012"
  customerName: string;
  items: {
    primaryKey: string;
    nama: string;
    harga: number;
    quantity: number;
    subtotal: number;
    note?: string;
  }[];
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  cashReceived?: number;
  cashChange?: number;
  timestamp: string;
  dateKey?: string; // YYYY-MM-DD for 7-day trend aggregation
  cashierRole: UserRole;
}

export interface StockHistoryItem {
  id: string;
  tanggal: string; // e.g. "28 Okt 2026"
  menuName: string;
  primaryKey: string;
  jumlah: number; // e.g. 24
  oleh: UserRole | string;
}

export type KitchenStatus = 'Konfirmasi Pesanan' | 'Menunggu' | 'Dibuat' | 'Selesai';

export interface KitchenOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  items: {
    nama: string;
    qty: number;
    note?: string;
  }[];
  status: KitchenStatus;
  createdAt: number; // timestamp ms
  timerRemaining: number; // seconds remaining for auto-transition to Menunggu
  timerActive: boolean;
  completedAt?: string;
}

export type PageRoute = '/' | '/login' | '/buat-akun' | '/menu' | '/kasir' | '/stock-masuk' | '/akun' | '/dapur';

export type ActivityCategory = 'Autentikasi' | 'Perubahan Stok';

export type ActivityAction =
  | 'Login'
  | 'Buat Akun & Login'
  | 'Logout'
  | 'Reset Password'
  | 'Stock Masuk'
  | 'Pengurangan Stok (Kasir)'
  | 'Edit Stok (Menu)'
  | 'Menu Baru (Stok Awal)'
  | 'Peringatan Gudang';

export interface ActivityLog {
  id: string;
  timestamp: string;
  actorName: string;
  actorIdentifier: string;
  role: UserRole;
  category: ActivityCategory;
  action: ActivityAction;
  detail: string;
}

export interface WarehouseAlert {
  id: string;
  menuItemId: string;
  primaryKey: string;
  menuName: string;
  category: MenuCategory;
  currentStock: number;
  threshold: number;
  requestedQty: number;
  note?: string;
  notifiedBy: string;
  role: UserRole;
  timestamp: string;
  status: 'Menunggu' | 'Diproses';
}

export interface ConnectedDevice {
  deviceId: string;
  accountId: string;
  emailOrPhone: string;
  userName: string;
  role: UserRole;
  deviceLabel: string;
  connectedAt: string;
  lastSeenAt: number;
  wsConnected: boolean;
}

export interface WorkspaceSyncState {
  accounts: Account[];
  menuItems: MenuItem[];
  stockHistory: StockHistoryItem[];
  kitchenOrders: KitchenOrder[];
  transactions: Transaction[];
  activityLogs: ActivityLog[];
  lowStockThreshold: number;
  warehouseAlerts: WarehouseAlert[];
  connectedDevices: ConnectedDevice[];
}

