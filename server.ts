import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';

type UserRole = 'Owner' | 'Kasir' | 'Dapur';
type MenuCategory = 'Minuman' | 'Makanan Ringan' | 'Makanan Berat';
type PaymentMethod = 'QRIS' | 'Kartu Debit' | 'Cash';
type PaymentStatus = 'Belum Bayar' | 'Berhasil' | 'Tidak Berhasil';
type KitchenStatus = 'Konfirmasi Pesanan' | 'Menunggu' | 'Dibuat' | 'Selesai';
type ActivityCategory = 'Autentikasi' | 'Perubahan Stok';

interface StoredAccount {
  id: string;
  emailOrPhone: string;
  name: string;
  role: UserRole;
  passwordHash: string;
}

interface PublicAccount {
  id: string;
  emailOrPhone: string;
  name: string;
  role: UserRole;
}

interface MenuItem {
  id: string;
  primaryKey: string;
  nama: string;
  jenis: MenuCategory;
  harga: number;
  stok: number;
}

interface TransactionItem {
  primaryKey: string;
  nama: string;
  harga: number;
  quantity: number;
  subtotal: number;
  note?: string;
}

interface Transaction {
  id: string;
  orderNumber: string;
  customerName: string;
  items: TransactionItem[];
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  cashReceived?: number;
  cashChange?: number;
  timestamp: string;
  dateKey?: string;
  cashierRole: UserRole;
}

interface StockHistoryItem {
  id: string;
  tanggal: string;
  menuName: string;
  primaryKey: string;
  jumlah: number;
  oleh: UserRole | string;
}

interface KitchenOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  items: { nama: string; qty: number; note?: string }[];
  status: KitchenStatus;
  createdAt: number;
  timerRemaining: number;
  timerActive: boolean;
  completedAt?: string;
}

interface ActivityLog {
  id: string;
  timestamp: string;
  actorName: string;
  actorIdentifier: string;
  role: UserRole;
  category: ActivityCategory;
  action: string;
  detail: string;
}

interface WarehouseAlert {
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

interface ConnectedDevice {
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

interface SessionRecord {
  token: string;
  deviceId: string;
  accountId: string;
  emailOrPhone: string;
  userName: string;
  role: UserRole;
  deviceLabel: string;
  connectedAt: string;
  lastSeenAt: number;
}

interface RememberTokenRecord {
  id: string;
  tokenHash: string;
  accountId: string;
  deviceId: string;
  deviceLabel: string;
  createdAt: number;
  lastUsedAt: number;
  expiresAt: number;
}

interface PersistedDatabase {
  accounts: StoredAccount[];
  menuItems: MenuItem[];
  stockHistory: StockHistoryItem[];
  kitchenOrders: KitchenOrder[];
  transactions: Transaction[];
  activityLogs: ActivityLog[];
  lowStockThreshold: number;
  warehouseAlerts: WarehouseAlert[];
  rememberTokens?: RememberTokenRecord[];
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

const REMEMBER_COOKIE_NAME = 'senja_remember_token';
const REMEMBER_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function hashRememberToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  cookieHeader.split(';').forEach((part) => {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) return;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  });
  return result;
}

function isHttpsRequest(req: Request): boolean {
  const xfProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return req.secure || xfProto === 'https';
}

function setRememberCookie(req: Request, res: Response, rawToken: string) {
  const maxAgeSec = Math.floor(REMEMBER_TTL_MS / 1000);
  const parts = [
    `${REMEMBER_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    'HttpOnly',
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearRememberCookie(req: Request, res: Response) {
  const parts = [
    `${REMEMBER_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function verifySameOriginRequest(req: Request): boolean {
  const originHeader = req.headers.origin;
  const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (typeof originHeader === 'string' && originHeader) {
    try {
      const originHost = new URL(originHeader).host;
      if (!hostHeader || originHost !== hostHeader) {
        return false;
      }
    } catch {
      return false;
    }
  }
  return req.headers['x-requested-with'] === 'XMLHttpRequest' || Boolean(originHeader);
}

function maskEmailOrPhone(raw: string): string {
  const val = raw.trim();
  if (val.includes('@')) {
    const [local, domain] = val.split('@');
    const prefix = local.slice(0, local.length > 2 ? 2 : 1);
    return `${prefix}***@${domain}`;
  }
  if (val.length >= 8) {
    return `${val.slice(0, 3)}****${val.slice(-4)}`;
  }
  if (val.length >= 4) {
    return `${val.slice(0, 1)}***${val.slice(-2)}`;
  }
  return '***';
}

function getLocalDateKey(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function daysAgoDateKey(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return getLocalDateKey(d);
}

function formatActivityTimestamp(date: Date = new Date()): string {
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

function parseDeviceLabel(userAgentHeader: string | undefined, customLabel?: string): string {
  if (customLabel && typeof customLabel === 'string' && customLabel.trim()) {
    return customLabel.trim().slice(0, 60);
  }
  const ua = (userAgentHeader || '').toLowerCase();
  const isMobile = /iphone|ipad|android|mobile/.test(ua);
  const platform = /iphone|ipad/.test(ua)
    ? 'iOS'
    : /android/.test(ua)
    ? 'Android'
    : /mac os/.test(ua)
    ? 'macOS'
    : /windows/.test(ua)
    ? 'Windows'
    : /linux/.test(ua)
    ? 'Linux'
    : isMobile
    ? 'Mobile'
    : 'Desktop';
  const browser = /edg\//.test(ua)
    ? 'Edge'
    : /chrome\//.test(ua)
    ? 'Chrome'
    : /firefox\//.test(ua)
    ? 'Firefox'
    : /safari\//.test(ua)
    ? 'Safari'
    : 'Browser';
  return `${platform} · ${browser}`;
}

function createInitialDatabase(): PersistedDatabase {
  const defaultDemoPass = 'password123';
  return {
    accounts: [
      {
        id: 'acc-1',
        emailOrPhone: 'owner@senjacafe.id',
        name: 'Pak Rafael (Owner)',
        role: 'Owner',
        passwordHash: hashPassword(defaultDemoPass),
      },
      {
        id: 'acc-2',
        emailOrPhone: 'kasir@senjacafe.id',
        name: 'Budi (Kasir)',
        role: 'Kasir',
        passwordHash: hashPassword(defaultDemoPass),
      },
      {
        id: 'acc-3',
        emailOrPhone: 'dapur@senjacafe.id',
        name: 'Chef Komang (Dapur)',
        role: 'Dapur',
        passwordHash: hashPassword(defaultDemoPass),
      },
      {
        id: 'acc-4',
        emailOrPhone: '081234567890',
        name: 'Staf Mobile',
        role: 'Kasir',
        passwordHash: hashPassword(defaultDemoPass),
      },
    ],
    menuItems: [
      { id: 'item-1', primaryKey: 'MN-001', nama: 'Es Kopi Susu', jenis: 'Minuman', harga: 25000, stok: 24 },
      { id: 'item-2', primaryKey: 'MN-002', nama: 'Teh Lemon', jenis: 'Minuman', harga: 18000, stok: 30 },
      { id: 'item-3', primaryKey: 'MN-003', nama: 'Caramel Macchiato', jenis: 'Minuman', harga: 28000, stok: 20 },
      { id: 'item-4', primaryKey: 'MR-014', nama: 'Kentang Goreng', jenis: 'Makanan Ringan', harga: 22000, stok: 18 },
      { id: 'item-5', primaryKey: 'MR-020', nama: 'Croissant', jenis: 'Makanan Ringan', harga: 24000, stok: 15 },
      { id: 'item-6', primaryKey: 'MB-031', nama: 'Nasi Ayam Bakar', jenis: 'Makanan Berat', harga: 38000, stok: 12 },
      { id: 'item-7', primaryKey: 'MB-032', nama: 'Mie Goreng Senja', jenis: 'Makanan Berat', harga: 32000, stok: 16 },
    ],
    stockHistory: [
      { id: 'sh-1', tanggal: '28 Okt', menuName: 'Es Kopi Susu', primaryKey: 'MN-001', jumlah: 24, oleh: 'Owner' },
      { id: 'sh-2', tanggal: '27 Okt', menuName: 'Nasi Ayam Bakar', primaryKey: 'MB-031', jumlah: 12, oleh: 'Kasir' },
      { id: 'sh-3', tanggal: '27 Okt', menuName: 'Kentang Goreng', primaryKey: 'MR-014', jumlah: 30, oleh: 'Owner' },
      { id: 'sh-4', tanggal: '26 Okt', menuName: 'Croissant', primaryKey: 'MR-020', jumlah: 20, oleh: 'Owner' },
      { id: 'sh-5', tanggal: '25 Okt', menuName: 'Teh Lemon', primaryKey: 'MN-002', jumlah: 40, oleh: 'Kasir' },
      { id: 'sh-6', tanggal: '24 Okt', menuName: 'Es Kopi Susu', primaryKey: 'MN-001', jumlah: 18, oleh: 'Owner' },
    ],
    kitchenOrders: [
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
        items: [{ nama: 'Nasi Ayam Bakar', qty: 1 }],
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
        items: [{ nama: 'Es Kopi Susu', qty: 1 }],
        status: 'Selesai',
        createdAt: Date.now() - 300000,
        timerRemaining: 0,
        timerActive: false,
        completedAt: '12:45',
      },
    ],
    transactions: [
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
        items: [{ primaryKey: 'MN-001', nama: 'Es Kopi Susu', harga: 25000, quantity: 1, subtotal: 25000 }],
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
        items: [{ primaryKey: 'MB-032', nama: 'Mie Goreng Senja', harga: 32000, quantity: 1, subtotal: 32000 }],
        total: 32000,
        paymentMethod: 'Kartu Debit',
        paymentStatus: 'Tidak Berhasil',
        timestamp: '11:40',
        dateKey: daysAgoDateKey(0),
        cashierRole: 'Kasir',
      },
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
    ],
    activityLogs: [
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
    ],
    lowStockThreshold: 15,
    warehouseAlerts: [],
    rememberTokens: [],
  };
}

// Persistent JSON file store confined strictly to workspace .data directory
const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.resolve(DATA_DIR, 'senja-pos-store.json');

if (!DATA_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid data storage path configuration');
}

function loadDatabase(): PersistedDatabase {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as PersistedDatabase;
      if (Array.isArray(parsed.accounts) && Array.isArray(parsed.menuItems)) {
        const now = Date.now();
        parsed.rememberTokens = Array.isArray(parsed.rememberTokens)
          ? parsed.rememberTokens.filter((rt) => rt && typeof rt.expiresAt === 'number' && rt.expiresAt > now)
          : [];
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Warning loading store, initializing fresh data:', err);
  }
  const initial = createInitialDatabase();
  saveDatabase(initial);
  return initial;
}

function saveDatabase(data: PersistedDatabase) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed persisting database:', err);
  }
}

const db: PersistedDatabase = loadDatabase();
const activeSessions = new Map<string, SessionRecord>();
const wsClients = new Map<WebSocket, { token: string; deviceId: string }>();
const passwordResetLinks = new Map<
  string,
  {
    accountId: string;
    role: UserRole;
    maskedIdentifier: string;
    channel: 'email' | 'sms';
    expiresAt: number;
  }
>();
const recoveryRateLimit = new Map<string, { count: number; resetAt: number }>();

function checkRecoveryRateLimit(ipKey: string): boolean {
  const now = Date.now();
  const entry = recoveryRateLimit.get(ipKey);
  if (!entry || entry.resetAt <= now) {
    recoveryRateLimit.set(ipKey, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 25) {
    return false;
  }
  entry.count += 1;
  return true;
}

function normalizePhoneDigits(val: string): string {
  const digits = val.replace(/\D/g, '');
  if (digits.startsWith('62') && digits.length >= 10) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

function findAccountByIdentifier(identifier: string): StoredAccount | undefined {
  const clean = identifier.trim().toLowerCase();
  if (!clean) return undefined;

  const exact = db.accounts.find((acc) => acc.emailOrPhone.trim().toLowerCase() === clean);
  if (exact) return exact;

  // If input looks like a phone number (no '@'), also match normalized Indonesian phone digits
  if (!clean.includes('@')) {
    const inputDigits = normalizePhoneDigits(clean);
    if (inputDigits.length >= 8) {
      return db.accounts.find((acc) => {
        if (acc.emailOrPhone.includes('@')) return false;
        return normalizePhoneDigits(acc.emailOrPhone) === inputDigits;
      });
    }
  }
  return undefined;
}

function sanitizeAccount(acc: StoredAccount): PublicAccount {
  return {
    id: acc.id,
    emailOrPhone: acc.emailOrPhone,
    name: acc.name,
    role: acc.role,
  };
}

function getConnectedDevicesList(): ConnectedDevice[] {
  const wsDeviceIds = new Set<string>();
  wsClients.forEach((meta) => {
    wsDeviceIds.add(meta.deviceId);
  });

  const list: ConnectedDevice[] = [];
  activeSessions.forEach((session) => {
    list.push({
      deviceId: session.deviceId,
      accountId: session.accountId,
      emailOrPhone: session.emailOrPhone,
      userName: session.userName,
      role: session.role,
      deviceLabel: session.deviceLabel,
      connectedAt: session.connectedAt,
      lastSeenAt: session.lastSeenAt,
      wsConnected: wsDeviceIds.has(session.deviceId),
    });
  });

  return list.sort((a, b) => b.lastSeenAt - a.lastSeenAt);
}

function getPublicWorkspaceState() {
  return {
    accounts: db.accounts.map(sanitizeAccount),
    menuItems: db.menuItems,
    stockHistory: db.stockHistory,
    kitchenOrders: db.kitchenOrders,
    transactions: db.transactions,
    activityLogs: db.activityLogs,
    lowStockThreshold: db.lowStockThreshold,
    warehouseAlerts: db.warehouseAlerts,
    connectedDevices: getConnectedDevicesList(),
  };
}

function appendLogs(
  entries: {
    actorName: string;
    actorIdentifier: string;
    role: UserRole;
    category: ActivityCategory;
    action: string;
    detail: string;
  }[]
) {
  if (entries.length === 0) return;
  const nowStr = formatActivityTimestamp(new Date());
  const newLogs: ActivityLog[] = entries.map((entry, idx) => ({
    id: `log-${Date.now()}-${idx}-${crypto.randomBytes(3).toString('hex')}`,
    timestamp: nowStr,
    actorName: entry.actorName,
    actorIdentifier: entry.actorIdentifier,
    role: entry.role,
    category: entry.category,
    action: entry.action,
    detail: entry.detail,
  }));
  db.activityLogs = [...newLogs, ...db.activityLogs];
}

function broadcastToAuthenticatedClients(event: {
  type: 'state:sync' | 'device:connected' | 'device:disconnected' | 'session:revoked';
  payload: unknown;
  targetToken?: string;
}) {
  const message = JSON.stringify({
    type: event.type,
    payload: event.payload,
  });

  wsClients.forEach((meta, socket) => {
    if (socket.readyState !== WebSocket.OPEN) return;
    if (event.targetToken && meta.token !== event.targetToken) return;
    socket.send(message);
  });
}

function broadcastFullState(noticeEvent?: {
  type: 'device:connected' | 'device:disconnected';
  payload: unknown;
}) {
  const state = getPublicWorkspaceState();
  broadcastToAuthenticatedClients({ type: 'state:sync', payload: state });
  if (noticeEvent) {
    broadcastToAuthenticatedClients(noticeEvent);
  }
}

interface AuthedRequest extends Request {
  session?: SessionRecord;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi autentikasi tidak ditemukan. Silakan masuk kembali.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const session = activeSessions.get(token);
  if (!session) {
    res.status(401).json({ error: 'Sesi telah berakhir atau perangkat diputuskan. Silakan login ulang.' });
    return;
  }
  session.lastSeenAt = Date.now();
  req.session = session;
  next();
}

function isValidRole(role: unknown): role is UserRole {
  return role === 'Owner' || role === 'Kasir' || role === 'Dapur';
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Auth: Login (matches email/phone + password; connects this device to the shared account session network)
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { emailOrPhone, password, role, deviceLabel, rememberMe } = req.body ?? {};
    if (typeof emailOrPhone !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email/nomor telepon dan sandi wajib diisi.' });
      return;
    }

    const normalizedId = emailOrPhone.trim().toLowerCase();
    const matchedAccount = db.accounts.find(
      (acc) => acc.emailOrPhone.toLowerCase() === normalizedId
    );

    if (!matchedAccount || !verifyPassword(password, matchedAccount.passwordHash)) {
      res.status(401).json({ error: 'Email/nomor atau sandi tidak cocok, ulangi.' });
      return;
    }

    if (role && (!isValidRole(role) || role !== matchedAccount.role)) {
      res.status(401).json({
        error: `Role tidak cocok. Akun ini terdaftar sebagai ${matchedAccount.role}, pilih Status "${matchedAccount.role}" saat login.`,
      });
      return;
    }

    const effectiveRole: UserRole = matchedAccount.role;

    const token = crypto.randomBytes(32).toString('hex');
    const deviceId = `dev-${crypto.randomBytes(6).toString('hex')}`;
    const resolvedLabel = parseDeviceLabel(req.headers['user-agent'], deviceLabel);
    const connectedAt = formatActivityTimestamp(new Date());

    const session: SessionRecord = {
      token,
      deviceId,
      accountId: matchedAccount.id,
      emailOrPhone: matchedAccount.emailOrPhone,
      userName: matchedAccount.name,
      role: effectiveRole,
      deviceLabel: resolvedLabel,
      connectedAt,
      lastSeenAt: Date.now(),
    };
    activeSessions.set(token, session);

    // Handle Remember Me HttpOnly persistent cookie
    const cookies = parseCookies(req.headers.cookie);
    const oldCookieRaw = cookies[REMEMBER_COOKIE_NAME];
    const nowMs = Date.now();
    db.rememberTokens = (db.rememberTokens || []).filter((rt) => rt.expiresAt > nowMs);
    if (oldCookieRaw) {
      const oldHash = hashRememberToken(oldCookieRaw);
      db.rememberTokens = db.rememberTokens.filter((rt) => rt.tokenHash !== oldHash);
    }

    const shouldRemember = rememberMe === true;
    if (shouldRemember) {
      const rawRememberToken = crypto.randomBytes(32).toString('hex');
      const rememberRecord: RememberTokenRecord = {
        id: `rem-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        tokenHash: hashRememberToken(rawRememberToken),
        accountId: matchedAccount.id,
        deviceId,
        deviceLabel: resolvedLabel,
        createdAt: nowMs,
        lastUsedAt: nowMs,
        expiresAt: nowMs + REMEMBER_TTL_MS,
      };
      db.rememberTokens = [rememberRecord, ...db.rememberTokens];
      setRememberCookie(req, res, rawRememberToken);
    } else {
      clearRememberCookie(req, res);
    }

    const sameAccountCount = Array.from(activeSessions.values()).filter(
      (s) => s.emailOrPhone.toLowerCase() === matchedAccount.emailOrPhone.toLowerCase()
    ).length;

    appendLogs([
      {
        actorName: matchedAccount.name,
        actorIdentifier: matchedAccount.emailOrPhone,
        role: effectiveRole,
        category: 'Autentikasi',
        action: 'Login',
        detail: `Masuk dari ${resolvedLabel} sebagai ${effectiveRole}${
          shouldRemember ? ' (Remember Me aktif)' : ''
        } (${sameAccountCount} perangkat aktif pada akun ini)`,
      },
    ]);
    saveDatabase(db);

    broadcastFullState({
      type: 'device:connected',
      payload: {
        deviceId,
        emailOrPhone: matchedAccount.emailOrPhone,
        userName: matchedAccount.name,
        deviceLabel: resolvedLabel,
        connectedAt,
        sameAccountCount,
      },
    });

    res.json({
      token,
      deviceId,
      user: sanitizeAccount(matchedAccount),
      state: getPublicWorkspaceState(),
    });
  });

  // Auth: Register new account
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const { emailOrPhone, password, role, deviceLabel, rememberMe } = req.body ?? {};
    if (
      typeof emailOrPhone !== 'string' ||
      typeof password !== 'string' ||
      !isValidRole(role)
    ) {
      res.status(400).json({ error: 'Semua kolom wajib diisi dengan benar.' });
      return;
    }

    const cleanId = emailOrPhone.trim();
    if (!cleanId || cleanId.length > 120 || !password || password.length > 128) {
      res.status(400).json({ error: 'Format email/nomor telepon atau sandi tidak valid.' });
      return;
    }

    const existing = db.accounts.find(
      (acc) => acc.emailOrPhone.toLowerCase() === cleanId.toLowerCase()
    );
    if (existing) {
      res.status(409).json({ error: 'Email / Nomor telepon sudah terdaftar dalam sistem.' });
      return;
    }

    const newAcc: StoredAccount = {
      id: `acc-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      emailOrPhone: cleanId,
      name: `${role} Baru (${cleanId})`,
      role,
      passwordHash: hashPassword(password),
    };
    db.accounts = [...db.accounts, newAcc];

    const token = crypto.randomBytes(32).toString('hex');
    const deviceId = `dev-${crypto.randomBytes(6).toString('hex')}`;
    const resolvedLabel = parseDeviceLabel(req.headers['user-agent'], deviceLabel);
    const connectedAt = formatActivityTimestamp(new Date());

    const session: SessionRecord = {
      token,
      deviceId,
      accountId: newAcc.id,
      emailOrPhone: newAcc.emailOrPhone,
      userName: newAcc.name,
      role: newAcc.role,
      deviceLabel: resolvedLabel,
      connectedAt,
      lastSeenAt: Date.now(),
    };
    activeSessions.set(token, session);

    const cookies = parseCookies(req.headers.cookie);
    const oldCookieRaw = cookies[REMEMBER_COOKIE_NAME];
    const nowMs = Date.now();
    db.rememberTokens = (db.rememberTokens || []).filter((rt) => rt.expiresAt > nowMs);
    if (oldCookieRaw) {
      const oldHash = hashRememberToken(oldCookieRaw);
      db.rememberTokens = db.rememberTokens.filter((rt) => rt.tokenHash !== oldHash);
    }

    const shouldRemember = rememberMe === true;
    if (shouldRemember) {
      const rawRememberToken = crypto.randomBytes(32).toString('hex');
      const rememberRecord: RememberTokenRecord = {
        id: `rem-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        tokenHash: hashRememberToken(rawRememberToken),
        accountId: newAcc.id,
        deviceId,
        deviceLabel: resolvedLabel,
        createdAt: nowMs,
        lastUsedAt: nowMs,
        expiresAt: nowMs + REMEMBER_TTL_MS,
      };
      db.rememberTokens = [rememberRecord, ...db.rememberTokens];
      setRememberCookie(req, res, rawRememberToken);
    } else {
      clearRememberCookie(req, res);
    }

    appendLogs([
      {
        actorName: newAcc.name,
        actorIdentifier: newAcc.emailOrPhone,
        role: newAcc.role,
        category: 'Autentikasi',
        action: 'Buat Akun & Login',
        detail: `Membuat akun baru (${newAcc.emailOrPhone}) dari ${resolvedLabel} sebagai ${newAcc.role}${
          shouldRemember ? ' (Remember Me aktif)' : ''
        }`,
      },
    ]);
    saveDatabase(db);

    broadcastFullState();

    res.status(201).json({
      token,
      deviceId,
      user: sanitizeAccount(newAcc),
      state: getPublicWorkspaceState(),
    });
  });

  // Auth: Restore persistent Remember Me session on the same device
  app.post('/api/auth/session-restore', (req: Request, res: Response) => {
    if (!verifySameOriginRequest(req)) {
      res.status(403).json({ error: 'Permintaan asal tidak valid.' });
      return;
    }

    const cookies = parseCookies(req.headers.cookie);
    const rawRememberToken = cookies[REMEMBER_COOKIE_NAME];
    if (!rawRememberToken) {
      res.json({ restored: false });
      return;
    }

    const nowMs = Date.now();
    const tokenHash = hashRememberToken(rawRememberToken);
    db.rememberTokens = (db.rememberTokens || []).filter((rt) => rt.expiresAt > nowMs);

    const record = db.rememberTokens.find((rt) => rt.tokenHash === tokenHash);
    if (!record) {
      clearRememberCookie(req, res);
      saveDatabase(db);
      res.json({ restored: false });
      return;
    }

    const matchedAccount = db.accounts.find((acc) => acc.id === record.accountId);
    if (!matchedAccount) {
      db.rememberTokens = db.rememberTokens.filter((rt) => rt.id !== record.id);
      clearRememberCookie(req, res);
      saveDatabase(db);
      res.json({ restored: false });
      return;
    }

    // Replace any stale in-memory session from an abruptly closed tab for the same deviceId
    for (const [existingTok, existingSession] of activeSessions.entries()) {
      if (existingSession.deviceId === record.deviceId) {
        activeSessions.delete(existingTok);
      }
    }

    const token = crypto.randomBytes(32).toString('hex');
    const resolvedLabel = parseDeviceLabel(req.headers['user-agent']) || record.deviceLabel;
    const connectedAt = formatActivityTimestamp(new Date());

    const session: SessionRecord = {
      token,
      deviceId: record.deviceId,
      accountId: matchedAccount.id,
      emailOrPhone: matchedAccount.emailOrPhone,
      userName: matchedAccount.name,
      role: matchedAccount.role,
      deviceLabel: resolvedLabel,
      connectedAt,
      lastSeenAt: nowMs,
    };
    activeSessions.set(token, session);

    // Rotate remember token & slide expiration by 30 days
    const nextRawRememberToken = crypto.randomBytes(32).toString('hex');
    record.tokenHash = hashRememberToken(nextRawRememberToken);
    record.lastUsedAt = nowMs;
    record.expiresAt = nowMs + REMEMBER_TTL_MS;
    record.deviceLabel = resolvedLabel;
    setRememberCookie(req, res, nextRawRememberToken);

    saveDatabase(db);

    const sameAccountCount = Array.from(activeSessions.values()).filter(
      (s) => s.emailOrPhone.toLowerCase() === matchedAccount.emailOrPhone.toLowerCase()
    ).length;

    broadcastFullState({
      type: 'device:connected',
      payload: {
        deviceId: record.deviceId,
        emailOrPhone: matchedAccount.emailOrPhone,
        userName: matchedAccount.name,
        deviceLabel: resolvedLabel,
        connectedAt,
        sameAccountCount,
      },
    });

    res.json({
      restored: true,
      token,
      deviceId: record.deviceId,
      user: sanitizeAccount(matchedAccount),
      state: getPublicWorkspaceState(),
    });
  });

  // Auth: Logout current device (always revokes Remember Me cookie on this device)
  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const session = token ? activeSessions.get(token) : undefined;

    const cookies = parseCookies(req.headers.cookie);
    const rawRememberToken = cookies[REMEMBER_COOKIE_NAME];

    if (!session) {
      if (rawRememberToken && verifySameOriginRequest(req)) {
        const cookieHash = hashRememberToken(rawRememberToken);
        db.rememberTokens = (db.rememberTokens || []).filter((rt) => rt.tokenHash !== cookieHash);
        saveDatabase(db);
        clearRememberCookie(req, res);
        res.json({ ok: true });
        return;
      }
      clearRememberCookie(req, res);
      res.status(401).json({ error: 'Sesi autentikasi tidak ditemukan. Silakan masuk kembali.' });
      return;
    }

    activeSessions.delete(session.token);

    // Revoke Remember Me token for this device; only clear browser cookie if it belongs to this deviceId
    const cookieHash = rawRememberToken ? hashRememberToken(rawRememberToken) : null;
    const cookieRecord = cookieHash
      ? (db.rememberTokens || []).find((rt) => rt.tokenHash === cookieHash)
      : undefined;
    const cookieBelongsToOtherDevice = Boolean(
      cookieRecord && cookieRecord.deviceId !== session.deviceId
    );

    db.rememberTokens = (db.rememberTokens || []).filter(
      (rt) => rt.deviceId !== session.deviceId
    );
    if (!cookieBelongsToOtherDevice) {
      clearRememberCookie(req, res);
    }

    wsClients.forEach((meta, socket) => {
      if (meta.token === session.token) {
        wsClients.delete(socket);
        if (socket.readyState === WebSocket.OPEN) {
          socket.close(1000, 'Logged out');
        }
      }
    });

    appendLogs([
      {
        actorName: session.userName,
        actorIdentifier: session.emailOrPhone,
        role: session.role,
        category: 'Autentikasi',
        action: 'Logout',
        detail: `Keluar dari ${session.deviceLabel} (${session.emailOrPhone})`,
      },
    ]);
    saveDatabase(db);

    broadcastFullState({
      type: 'device:disconnected',
      payload: {
        deviceId: session.deviceId,
        emailOrPhone: session.emailOrPhone,
        deviceLabel: session.deviceLabel,
      },
    });

    res.json({ ok: true });
  });

  // Auth: Disconnect a specific device logged in with the same email (or all other devices)
  app.post('/api/auth/disconnect-device', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.session!;
    const { targetDeviceId } = req.body ?? {};
    if (typeof targetDeviceId !== 'string') {
      res.status(400).json({ error: 'targetDeviceId wajib diisi.' });
      return;
    }

    let removed: SessionRecord | null = null;
    for (const [tok, rec] of activeSessions.entries()) {
      if (
        rec.deviceId === targetDeviceId &&
        rec.emailOrPhone.toLowerCase() === session.emailOrPhone.toLowerCase() &&
        rec.deviceId !== session.deviceId
      ) {
        removed = rec;
        activeSessions.delete(tok);
        break;
      }
    }

    if (!removed) {
      res.status(404).json({ error: 'Perangkat tidak ditemukan atau tidak berada di akun yang sama.' });
      return;
    }

    // Also revoke any Remember Me persistence for that disconnected device
    db.rememberTokens = (db.rememberTokens || []).filter(
      (rt) => rt.deviceId !== removed!.deviceId
    );

    wsClients.forEach((meta, socket) => {
      if (meta.deviceId === removed!.deviceId) {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(
            JSON.stringify({
              type: 'session:revoked',
              payload: { reason: 'Sesi perangkat ini diputuskan oleh perangkat lain pada akun yang sama.' },
            })
          );
          socket.close(4001, 'Session revoked');
        }
        wsClients.delete(socket);
      }
    });

    appendLogs([
      {
        actorName: session.userName,
        actorIdentifier: session.emailOrPhone,
        role: session.role,
        category: 'Autentikasi',
        action: 'Logout',
        detail: `Memutuskan koneksi ${removed.deviceLabel} pada akun ${session.emailOrPhone}`,
      },
    ]);
    saveDatabase(db);
    broadcastFullState();

    res.json({ ok: true, state: getPublicWorkspaceState() });
  });

  // Auth: Forgot Account (searches registered accounts by name, partial email/phone, or role and returns masked hints)
  app.post('/api/auth/forgot-account', (req: Request, res: Response) => {
    const ipKey = String(req.ip || 'unknown');
    if (!checkRecoveryRateLimit(ipKey)) {
      res.status(429).json({ error: 'Terlalu banyak percobaan. Silakan coba beberapa menit lagi.' });
      return;
    }

    const { query, role } = req.body ?? {};
    const cleanQuery = typeof query === 'string' ? query.trim().toLowerCase() : '';
    if (cleanQuery.length < 2 || cleanQuery.length > 80) {
      res.status(400).json({ error: 'Masukkan minimal 2 karakter nama, email, atau nomor telepon.' });
      return;
    }

    const filterRole = role && role !== 'Semua' && isValidRole(role) ? role : null;

    const matches = db.accounts
      .filter((acc) => {
        if (filterRole && acc.role !== filterRole) return false;
        return (
          acc.name.toLowerCase().includes(cleanQuery) ||
          acc.emailOrPhone.toLowerCase().includes(cleanQuery)
        );
      })
      .slice(0, 6)
      .map((acc) => ({
        id: acc.id,
        name: acc.name,
        role: acc.role,
        maskedIdentifier: maskEmailOrPhone(acc.emailOrPhone),
      }));

    res.json({ matches });
  });

  // Auth: Forgot Password Step 1 — submit email or phone number to generate & send a single-use reset link
  app.post('/api/auth/forgot-password/request', (req: Request, res: Response) => {
    const ipKey = String(req.ip || 'unknown');
    if (!checkRecoveryRateLimit(ipKey)) {
      res.status(429).json({ error: 'Terlalu banyak permintaan reset. Coba beberapa menit lagi.' });
      return;
    }

    const { emailOrPhone } = req.body ?? {};
    if (typeof emailOrPhone !== 'string' || !emailOrPhone.trim() || emailOrPhone.trim().length > 120) {
      res.status(400).json({ error: 'Masukkan alamat email atau nomor telepon yang valid.' });
      return;
    }

    const matchedAccount = findAccountByIdentifier(emailOrPhone);
    if (!matchedAccount) {
      res.status(404).json({
        error: 'Akun dengan email atau nomor telepon tersebut tidak terdaftar.',
      });
      return;
    }

    // Purge expired links and invalidate any prior pending links for this account
    const nowMs = Date.now();
    for (const [tokHash, entry] of passwordResetLinks.entries()) {
      if (entry.expiresAt <= nowMs || entry.accountId === matchedAccount.id) {
        passwordResetLinks.delete(tokHash);
      }
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashRememberToken(rawToken);
    const channel: 'email' | 'sms' = matchedAccount.emailOrPhone.includes('@') ? 'email' : 'sms';
    const maskedIdentifier = maskEmailOrPhone(matchedAccount.emailOrPhone);

    passwordResetLinks.set(tokenHash, {
      accountId: matchedAccount.id,
      role: matchedAccount.role,
      maskedIdentifier,
      channel,
      expiresAt: nowMs + 15 * 60 * 1000, // 15 minutes
    });

    appendLogs([
      {
        actorName: matchedAccount.name,
        actorIdentifier: matchedAccount.emailOrPhone,
        role: matchedAccount.role,
        category: 'Autentikasi',
        action: 'Reset Password',
        detail: `Mengirim link reset password ke ${channel === 'email' ? 'email' : 'nomor telepon'} ${matchedAccount.emailOrPhone}`,
      },
    ]);
    saveDatabase(db);
    broadcastFullState();

    res.json({
      ok: true,
      channel,
      maskedIdentifier,
      accountRole: matchedAccount.role,
      expiresInMinutes: 15,
      resetToken: rawToken,
      resetPath: `/login?resetToken=${rawToken}`,
    });
  });

  // Auth: Forgot Password Step 2 — verify reset link token before showing new-password form
  app.get('/api/auth/forgot-password/verify-link', (req: Request, res: Response) => {
    const ipKey = String(req.ip || 'unknown');
    if (!checkRecoveryRateLimit(ipKey)) {
      res.status(429).json({ error: 'Terlalu banyak percobaan. Coba beberapa menit lagi.' });
      return;
    }

    const rawToken = typeof req.query.token === 'string' ? req.query.token.trim() : '';
    if (!/^[a-f0-9]{64}$/i.test(rawToken)) {
      res.status(400).json({ valid: false, error: 'Link reset password tidak valid.' });
      return;
    }

    const tokenHash = hashRememberToken(rawToken);
    const entry = passwordResetLinks.get(tokenHash);
    const nowMs = Date.now();
    if (!entry || entry.expiresAt <= nowMs) {
      if (entry) passwordResetLinks.delete(tokenHash);
      res.status(400).json({
        valid: false,
        error: 'Link reset password sudah kedaluwarsa atau pernah digunakan. Silakan kirim ulang link baru.',
      });
      return;
    }

    res.json({
      valid: true,
      maskedIdentifier: entry.maskedIdentifier,
      role: entry.role,
      channel: entry.channel,
      expiresInMinutes: Math.max(1, Math.ceil((entry.expiresAt - nowMs) / 60000)),
    });
  });

  // Auth: Forgot Password Step 3 — consume single-use reset link token & set new hashed password
  app.post('/api/auth/forgot-password/reset', (req: Request, res: Response) => {
    const ipKey = String(req.ip || 'unknown');
    if (!checkRecoveryRateLimit(ipKey)) {
      res.status(429).json({ error: 'Terlalu banyak percobaan reset. Coba beberapa menit lagi.' });
      return;
    }

    const { token, newPassword } = req.body ?? {};
    if (typeof token !== 'string' || typeof newPassword !== 'string') {
      res.status(400).json({ error: 'Token reset dan password baru wajib diisi.' });
      return;
    }

    const cleanToken = token.trim();
    if (!/^[a-f0-9]{64}$/i.test(cleanToken)) {
      res.status(400).json({ error: 'Link reset password tidak valid.' });
      return;
    }

    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'Password baru minimal 6 karakter dan maksimal 128 karakter.' });
      return;
    }

    const tokenHash = hashRememberToken(cleanToken);
    const entry = passwordResetLinks.get(tokenHash);
    if (!entry || entry.expiresAt <= Date.now()) {
      if (entry) passwordResetLinks.delete(tokenHash);
      res.status(400).json({
        error: 'Link reset password sudah kedaluwarsa atau tidak berlaku lagi. Silakan kirim ulang permintaan link baru.',
      });
      return;
    }

    const targetAccount = db.accounts.find((acc) => acc.id === entry.accountId);
    if (!targetAccount) {
      passwordResetLinks.delete(tokenHash);
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }

    targetAccount.passwordHash = hashPassword(newPassword);
    passwordResetLinks.delete(tokenHash);

    // Security safeguard: revoke all active sessions & Remember Me tokens for this account
    const revokedDeviceIds = new Set<string>();
    for (const [tok, sess] of activeSessions.entries()) {
      if (sess.accountId === targetAccount.id) {
        revokedDeviceIds.add(sess.deviceId);
        activeSessions.delete(tok);
      }
    }
    db.rememberTokens = (db.rememberTokens || []).filter(
      (rt) => rt.accountId !== targetAccount.id
    );
    clearRememberCookie(req, res);

    wsClients.forEach((meta, socket) => {
      if (revokedDeviceIds.has(meta.deviceId)) {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(
            JSON.stringify({
              type: 'session:revoked',
              payload: { reason: 'Password akun telah direset melalui link pemulihan. Silakan masuk kembali dengan password baru.' },
            })
          );
          socket.close(4001, 'Password reset');
        }
        wsClients.delete(socket);
      }
    });

    appendLogs([
      {
        actorName: targetAccount.name,
        actorIdentifier: targetAccount.emailOrPhone,
        role: targetAccount.role,
        category: 'Autentikasi',
        action: 'Reset Password',
        detail: `Password akun ${targetAccount.emailOrPhone} (${targetAccount.role}) berhasil direset via link pemulihan dan seluruh sesi lama dicabut`,
      },
    ]);
    saveDatabase(db);
    broadcastFullState();

    res.json({
      ok: true,
      role: targetAccount.role,
      emailOrPhone: targetAccount.emailOrPhone,
      message: 'Password berhasil direset. Silakan masuk menggunakan password baru Anda.',
    });
  });

  // Sync: Get full authoritative workspace state
  app.get('/api/state', requireAuth, (_req: AuthedRequest, res: Response) => {
    res.json(getPublicWorkspaceState());
  });

  // Sync: Update Menu Items (Owner only)
  app.put('/api/sync/menu', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.session!;
    if (session.role !== 'Owner') {
      res.status(403).json({ error: 'Hanya Owner yang dapat mengubah menu & primary key.' });
      return;
    }

    const { menuItems } = req.body ?? {};
    if (!Array.isArray(menuItems)) {
      res.status(400).json({ error: 'Format menuItems tidak valid.' });
      return;
    }

    const logsToAdd: {
      actorName: string;
      actorIdentifier: string;
      role: UserRole;
      category: ActivityCategory;
      action: string;
      detail: string;
    }[] = [];

    (menuItems as MenuItem[]).forEach((newItem) => {
      const prevItem = db.menuItems.find((m) => m.id === newItem.id);
      if (!prevItem) {
        logsToAdd.push({
          actorName: session.userName,
          actorIdentifier: session.emailOrPhone,
          role: session.role,
          category: 'Perubahan Stok',
          action: 'Menu Baru (Stok Awal)',
          detail: `${newItem.nama} (${newItem.primaryKey}): stok awal ${newItem.stok}`,
        });
      } else if (prevItem.stok !== newItem.stok) {
        const diff = newItem.stok - prevItem.stok;
        const diffStr = diff >= 0 ? `+${diff}` : `${diff}`;
        logsToAdd.push({
          actorName: session.userName,
          actorIdentifier: session.emailOrPhone,
          role: session.role,
          category: 'Perubahan Stok',
          action: 'Edit Stok (Menu)',
          detail: `${newItem.nama} (${newItem.primaryKey}): ${prevItem.stok} -> ${newItem.stok} (${diffStr})`,
        });
      }
    });

    db.menuItems = menuItems;
    appendLogs(logsToAdd);
    saveDatabase(db);
    broadcastFullState();

    res.json(getPublicWorkspaceState());
  });

  // Sync: Stock Masuk
  app.post('/api/sync/stock-masuk', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.session!;
    if (session.role !== 'Owner' && session.role !== 'Kasir') {
      res.status(403).json({ error: 'Role tidak diizinkan menambah stock masuk.' });
      return;
    }

    const { itemId, qty } = req.body ?? {};
    const parsedQty = Math.floor(Number(qty));
    if (typeof itemId !== 'string' || !Number.isFinite(parsedQty) || parsedQty < 1) {
      res.status(400).json({ error: 'Data stock masuk tidak valid.' });
      return;
    }

    const targetItem = db.menuItems.find((m) => m.id === itemId);
    if (!targetItem) {
      res.status(404).json({ error: 'Menu tidak ditemukan.' });
      return;
    }

    const newStock = targetItem.stok + parsedQty;
    db.menuItems = db.menuItems.map((m) => (m.id === itemId ? { ...m, stok: newStock } : m));

    const now = new Date();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const dateStr = `${now.getDate()} ${months[now.getMonth()]}`;

    const newHistoryItem: StockHistoryItem = {
      id: `sh-${Date.now()}`,
      tanggal: dateStr,
      menuName: targetItem.nama,
      primaryKey: targetItem.primaryKey,
      jumlah: parsedQty,
      oleh: session.role,
    };
    db.stockHistory = [newHistoryItem, ...db.stockHistory];

    appendLogs([
      {
        actorName: session.userName,
        actorIdentifier: session.emailOrPhone,
        role: session.role,
        category: 'Perubahan Stok',
        action: 'Stock Masuk',
        detail: `${targetItem.nama} (${targetItem.primaryKey}): ${targetItem.stok} -> ${newStock} (+${parsedQty})`,
      },
    ]);

    db.warehouseAlerts = db.warehouseAlerts.map((a) =>
      a.menuItemId === itemId && a.status === 'Menunggu'
        ? { ...a, status: 'Diproses', currentStock: newStock }
        : a
    );

    saveDatabase(db);
    broadcastFullState();
    res.json(getPublicWorkspaceState());
  });

  // Sync: Complete Kasir Sale (deduct stock + save tx + queue kitchen order)
  app.post('/api/sync/sale', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.session!;
    if (session.role !== 'Owner' && session.role !== 'Kasir') {
      res.status(403).json({ error: 'Role tidak diizinkan memproses transaksi kasir.' });
      return;
    }

    const { transaction, kitchenOrder, orderedItems } = req.body ?? {};
    if (!transaction || !Array.isArray(orderedItems)) {
      res.status(400).json({ error: 'Payload transaksi tidak valid.' });
      return;
    }

    const logsToAdd: {
      actorName: string;
      actorIdentifier: string;
      role: UserRole;
      category: ActivityCategory;
      action: string;
      detail: string;
    }[] = [];

    db.menuItems = db.menuItems.map((item) => {
      const ordered = (orderedItems as { id: string; qty: number }[]).find((oi) => oi.id === item.id);
      if (ordered && ordered.qty > 0) {
        const nextStock = Math.max(0, item.stok - Math.floor(ordered.qty));
        logsToAdd.push({
          actorName: session.userName,
          actorIdentifier: session.emailOrPhone,
          role: session.role,
          category: 'Perubahan Stok',
          action: 'Pengurangan Stok (Kasir)',
          detail: `${item.nama} (${item.primaryKey}): ${item.stok} -> ${nextStock} (-${ordered.qty})`,
        });
        return { ...item, stok: nextStock };
      }
      return item;
    });

    if (kitchenOrder && !db.kitchenOrders.some((ko) => ko.id === kitchenOrder.id)) {
      db.kitchenOrders = [kitchenOrder, ...db.kitchenOrders];
    }

    if (!db.transactions.some((t) => t.id === transaction.id)) {
      db.transactions = [transaction, ...db.transactions];
    }

    appendLogs(logsToAdd);
    saveDatabase(db);
    broadcastFullState();
    res.json(getPublicWorkspaceState());
  });

  // Sync: Record failed transaction
  app.post('/api/sync/failed-tx', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.session!;
    if (session.role !== 'Owner' && session.role !== 'Kasir') {
      res.status(403).json({ error: 'Role tidak diizinkan mencatat transaksi kasir.' });
      return;
    }
    const { transaction } = req.body ?? {};
    if (!transaction) {
      res.status(400).json({ error: 'Transaksi tidak valid.' });
      return;
    }
    if (!db.transactions.some((t) => t.id === transaction.id)) {
      db.transactions = [transaction, ...db.transactions];
    }
    saveDatabase(db);
    broadcastFullState();
    res.json(getPublicWorkspaceState());
  });

  // Sync: Threshold update
  app.post('/api/sync/threshold', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.session!;
    if (session.role !== 'Owner' && session.role !== 'Kasir') {
      res.status(403).json({ error: 'Role tidak diizinkan mengubah ambang batas.' });
      return;
    }
    const { threshold } = req.body ?? {};
    const safeVal = Math.max(1, Math.min(999, Math.floor(Number(threshold)) || 1));
    db.lowStockThreshold = safeVal;
    saveDatabase(db);
    broadcastFullState();
    res.json(getPublicWorkspaceState());
  });

  // Sync: Send Warehouse Alert
  app.post('/api/sync/warehouse-alert', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.session!;
    if (session.role !== 'Owner' && session.role !== 'Kasir') {
      res.status(403).json({ error: 'Role tidak diizinkan mengirim peringatan gudang.' });
      return;
    }
    const { itemsToNotify } = req.body ?? {};
    if (!Array.isArray(itemsToNotify) || itemsToNotify.length === 0) {
      res.status(400).json({ error: 'Daftar item peringatan kosong.' });
      return;
    }

    const nowStr = formatActivityTimestamp(new Date());
    const newAlerts: WarehouseAlert[] = itemsToNotify.map(
      (entry: { item: MenuItem; requestedQty: number; note?: string }, idx: number) => ({
        id: `wa-${Date.now()}-${idx}`,
        menuItemId: entry.item.id,
        primaryKey: entry.item.primaryKey,
        menuName: entry.item.nama,
        category: entry.item.jenis,
        currentStock: entry.item.stok,
        threshold: db.lowStockThreshold,
        requestedQty: Math.max(1, Math.floor(Number(entry.requestedQty)) || 1),
        note: entry.note?.trim() || undefined,
        notifiedBy: session.userName,
        role: session.role,
        timestamp: nowStr,
        status: 'Menunggu',
      })
    );

    db.warehouseAlerts = [...newAlerts, ...db.warehouseAlerts];
    appendLogs(
      itemsToNotify.map((entry: { item: MenuItem; requestedQty: number; note?: string }) => ({
        actorName: session.userName,
        actorIdentifier: session.emailOrPhone,
        role: session.role,
        category: 'Perubahan Stok',
        action: 'Peringatan Gudang',
        detail: `Peringatan stok ${entry.item.nama} (${entry.item.primaryKey}) sisa ${entry.item.stok} (< ${db.lowStockThreshold}), minta restock +${entry.requestedQty}${
          entry.note?.trim() ? ` · "${entry.note.trim()}"` : ''
        }`,
      }))
    );

    saveDatabase(db);
    broadcastFullState();
    res.json(getPublicWorkspaceState());
  });

  // Sync: Resolve Warehouse Alert
  app.post('/api/sync/warehouse-resolve', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.session!;
    if (session.role !== 'Owner' && session.role !== 'Kasir') {
      res.status(403).json({ error: 'Role tidak diizinkan memproses peringatan gudang.' });
      return;
    }
    const { alertId } = req.body ?? {};
    db.warehouseAlerts = db.warehouseAlerts.map((a) =>
      a.id === alertId ? { ...a, status: 'Diproses' } : a
    );
    saveDatabase(db);
    broadcastFullState();
    res.json(getPublicWorkspaceState());
  });

  // Sync: Update Kitchen Orders
  app.put('/api/sync/kitchen-orders', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.session!;
    if (session.role !== 'Owner' && session.role !== 'Dapur') {
      res.status(403).json({ error: 'Hanya Dapur atau Owner yang dapat memperbarui antrian dapur.' });
      return;
    }
    const { orders } = req.body ?? {};
    if (!Array.isArray(orders)) {
      res.status(400).json({ error: 'Format orders tidak valid.' });
      return;
    }
    db.kitchenOrders = orders;
    saveDatabase(db);
    broadcastFullState();
    res.json(getPublicWorkspaceState());
  });

  // Sync: Add single Kitchen Order (simulate incoming)
  app.post('/api/sync/kitchen-orders', requireAuth, (req: AuthedRequest, res: Response) => {
    const session = req.session!;
    if (session.role !== 'Owner' && session.role !== 'Dapur' && session.role !== 'Kasir') {
      res.status(403).json({ error: 'Role tidak diizinkan menambah antrian dapur.' });
      return;
    }
    const { order } = req.body ?? {};
    if (!order) {
      res.status(400).json({ error: 'Data order tidak valid.' });
      return;
    }
    if (!db.kitchenOrders.some((o) => o.id === order.id)) {
      db.kitchenOrders = [order, ...db.kitchenOrders];
    }
    saveDatabase(db);
    broadcastFullState();
    res.json(getPublicWorkspaceState());
  });

  // Mount Vite middleware in development or static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (socket, req) => {
    try {
      const host = req.headers.host || 'localhost:3000';
      const parsedUrl = new URL(req.url || '/ws', `http://${host}`);
      const token = parsedUrl.searchParams.get('token') || '';
      const session = activeSessions.get(token);

      if (!session) {
        socket.close(4001, 'Unauthorized');
        return;
      }

      session.lastSeenAt = Date.now();
      wsClients.set(socket, { token, deviceId: session.deviceId });

      // Send initial authoritative state snapshot + updated device presence
      socket.send(
        JSON.stringify({
          type: 'state:sync',
          payload: getPublicWorkspaceState(),
        })
      );
      broadcastFullState();

      socket.on('message', (raw) => {
        try {
          const msg = JSON.parse(String(raw));
          if (msg?.type === 'ping') {
            session.lastSeenAt = Date.now();
            socket.send(JSON.stringify({ type: 'pong' }));
          }
        } catch {
          // Ignore malformed ping frames
        }
      });

      socket.on('close', () => {
        wsClients.delete(socket);
        broadcastFullState();
      });
    } catch {
      socket.close(1011, 'Unexpected connection error');
    }
  });

  const PORT = 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Senja Cafe POS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
