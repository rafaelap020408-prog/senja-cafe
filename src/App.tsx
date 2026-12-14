import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  UserRole,
  PageRoute,
  Account,
  MenuItem,
  StockHistoryItem,
  KitchenOrder,
  Transaction,
  ActivityLog,
  WarehouseAlert,
  ConnectedDevice,
  WorkspaceSyncState
} from './types/index.ts';
import {
  INITIAL_ACCOUNTS,
  INITIAL_MENU,
  INITIAL_STOCK_HISTORY,
  INITIAL_KITCHEN_ORDERS,
  INITIAL_TRANSACTIONS,
  INITIAL_ACTIVITY_LOGS,
  DEFAULT_LOW_STOCK_THRESHOLD,
} from './utils/storage.ts';
import {
  AuthResponse,
  buildWebSocketUrl,
  restoreSessionRequest,
  logoutRequest,
  disconnectDeviceRequest,
  syncMenuRequest,
  syncStockMasukRequest,
  syncSaleRequest,
  syncFailedTxRequest,
  syncThresholdRequest,
  syncWarehouseAlertRequest,
  syncResolveWarehouseAlertRequest,
  syncKitchenOrdersRequest,
  addKitchenOrderRequest,
} from './utils/api.ts';

import { Header } from './components/Header.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { Footer } from './components/Footer.tsx';
import { ThermalReceipt } from './components/ThermalReceipt.tsx';

import { BerandaPage } from './pages/BerandaPage.tsx';
import { MenuPage } from './pages/MenuPage.tsx';
import { KasirPage } from './pages/KasirPage.tsx';
import { StockMasukPage } from './pages/StockMasukPage.tsx';
import { AkunPage } from './pages/AkunPage.tsx';
import { DapurPage } from './pages/DapurPage.tsx';

import { ShieldAlert, ArrowLeft, MonitorSmartphone } from 'lucide-react';

export default function App() {
  // In-memory authenticated session state (Bearer token kept strictly in React state)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentDeviceId, setCurrentDeviceId] = useState<string | null>(null);
  const [currentRole, setCurrentRole] = useState<UserRole>('Owner');
  const [currentUser, setCurrentUser] = useState<Account | null>(null);
  const [wsStatus, setWsStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');
  const initialResetParam = new URLSearchParams(window.location.search).get('resetToken') || '';
  const hasInitialResetTokenRef = useRef<boolean>(Boolean(initialResetParam));
  const [pendingResetToken, setPendingResetToken] = useState<string>(initialResetParam);

  const [isRestoringSession, setIsRestoringSession] = useState<boolean>(!initialResetParam);

  const initialPathRef = useRef<PageRoute>(window.location.pathname as PageRoute);

  // Navigation state: start at Beranda ('/') when not logged in (or '/login' when opening a reset link)
  const [currentRoute, setCurrentRoute] = useState<PageRoute>(() => {
    if (initialResetParam) {
      return '/login';
    }
    const path = window.location.pathname as PageRoute;
    if (path === '/login' || path === '/buat-akun' || path === '/akun') {
      return path;
    }
    return '/';
  });

  const [authFocusMode, setAuthFocusMode] = useState<'login' | 'register'>(() =>
    window.location.pathname === '/buat-akun' ? 'register' : 'login'
  );
  const [openAuthFormNonce, setOpenAuthFormNonce] = useState(0);
  const [preselectedAuthRole, setPreselectedAuthRole] = useState<UserRole | undefined>(undefined);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accessWarning, setAccessWarning] = useState<string | null>(null);
  const [deviceSyncToast, setDeviceSyncToast] = useState<string | null>(null);

  useEffect(() => {
    if (hasInitialResetTokenRef.current) {
      window.history.replaceState({}, '', '/login');
    }
  }, []);

  // Authoritative Server-Synced Data Store
  const [accounts, setAccounts] = useState<Account[]>(() => INITIAL_ACCOUNTS);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(() => INITIAL_MENU);
  const [stockHistory, setStockHistory] = useState<StockHistoryItem[]>(() => INITIAL_STOCK_HISTORY);
  const [kitchenOrders, setKitchenOrders] = useState<KitchenOrder[]>(() => INITIAL_KITCHEN_ORDERS);
  const [transactions, setTransactions] = useState<Transaction[]>(() => INITIAL_TRANSACTIONS);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(() => INITIAL_ACTIVITY_LOGS);
  const [lowStockThreshold, setLowStockThreshold] = useState<number>(DEFAULT_LOW_STOCK_THRESHOLD);
  const [warehouseAlerts, setWarehouseAlerts] = useState<WarehouseAlert[]>([]);
  const [connectedDevices, setConnectedDevices] = useState<ConnectedDevice[]>([]);

  // Active transaction for thermal receipt preview
  const [receiptTransaction, setReceiptTransaction] = useState<Transaction | null>(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);

  const currentUserRef = useRef<Account | null>(null);
  currentUserRef.current = currentUser;
  const currentDeviceIdRef = useRef<string | null>(null);
  currentDeviceIdRef.current = currentDeviceId;

  const applyWorkspaceState = useCallback((state: WorkspaceSyncState) => {
    if (Array.isArray(state.accounts)) setAccounts(state.accounts);
    if (Array.isArray(state.menuItems)) setMenuItems(state.menuItems);
    if (Array.isArray(state.stockHistory)) setStockHistory(state.stockHistory);
    if (Array.isArray(state.kitchenOrders)) setKitchenOrders(state.kitchenOrders);
    if (Array.isArray(state.transactions)) setTransactions(state.transactions);
    if (Array.isArray(state.activityLogs)) setActivityLogs(state.activityLogs);
    if (typeof state.lowStockThreshold === 'number') setLowStockThreshold(state.lowStockThreshold);
    if (Array.isArray(state.warehouseAlerts)) setWarehouseAlerts(state.warehouseAlerts);
    if (Array.isArray(state.connectedDevices)) setConnectedDevices(state.connectedDevices);
  }, []);

  // Automatically restore Remember Me session on the same device when reopening the app
  useEffect(() => {
    if (hasInitialResetTokenRef.current) {
      setIsRestoringSession(false);
      return;
    }
    let cancelled = false;

    const restore = async () => {
      try {
        const auth = await restoreSessionRequest();
        if (cancelled) return;
        if (auth) {
          setAuthToken(auth.token);
          setCurrentDeviceId(auth.deviceId);
          setCurrentUser(auth.user);
          setCurrentRole(auth.user.role);
          applyWorkspaceState(auth.state);

          const roleRoutes: Record<UserRole, PageRoute[]> = {
            Owner: ['/menu', '/kasir', '/stock-masuk', '/akun', '/dapur'],
            Kasir: ['/kasir', '/stock-masuk', '/akun'],
            Dapur: ['/dapur', '/akun'],
          };
          const allowed = roleRoutes[auth.user.role] || ['/akun'];
          const fallback: PageRoute =
            auth.user.role === 'Owner'
              ? '/menu'
              : auth.user.role === 'Kasir'
              ? '/kasir'
              : '/dapur';

          const requested = initialPathRef.current;
          const targetRoute = allowed.includes(requested) ? requested : fallback;
          setCurrentRoute(targetRoute);
          window.history.replaceState({}, '', targetRoute);
        }
      } catch {
        // No valid remembered session; stay on landing/auth
      } finally {
        if (!cancelled) {
          setIsRestoringSession(false);
        }
      }
    };

    restore();
    return () => {
      cancelled = true;
    };
  }, [applyWorkspaceState]);

  // Real-time WebSocket synchronization when authenticated
  useEffect(() => {
    if (!authToken) {
      setWsStatus('disconnected');
      return;
    }

    let isCancelled = false;
    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;

    const connect = () => {
      if (isCancelled) return;
      setWsStatus('connecting');
      socket = new WebSocket(buildWebSocketUrl(authToken));

      socket.onopen = () => {
        if (isCancelled) return;
        setWsStatus('connected');
        pingTimer = setInterval(() => {
          if (socket && socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: 'ping' }));
          }
        }, 25000);
      };

      socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'state:sync' && msg.payload) {
            applyWorkspaceState(msg.payload as WorkspaceSyncState);
          } else if (msg.type === 'device:connected' && msg.payload) {
            const info = msg.payload as {
              deviceId: string;
              emailOrPhone: string;
              userName: string;
              deviceLabel: string;
              sameAccountCount: number;
            };
            const activeUser = currentUserRef.current;
            if (
              activeUser &&
              info.deviceId !== currentDeviceIdRef.current &&
              info.emailOrPhone.toLowerCase() === activeUser.emailOrPhone.toLowerCase()
            ) {
              setDeviceSyncToast(
                `Perangkat baru (${info.deviceLabel}) terhubung dengan akun ${info.emailOrPhone}. Kini ${info.sameAccountCount} perangkat saling tersinkronisasi.`
              );
              setTimeout(() => setDeviceSyncToast(null), 6000);
            }
          } else if (msg.type === 'session:revoked') {
            isCancelled = true;
            setAuthToken(null);
            setCurrentDeviceId(null);
            setCurrentUser(null);
            setConnectedDevices([]);
            setCurrentRoute('/');
            window.history.replaceState({}, '', '/');
            setAccessWarning(
              msg.payload?.reason || 'Sesi perangkat ini telah diputuskan dari perangkat lain.'
            );
          }
        } catch {
          // Ignore malformed frame
        }
      };

      socket.onclose = (ev) => {
        if (pingTimer) clearInterval(pingTimer);
        if (isCancelled) return;
        setWsStatus('disconnected');
        if (ev.code === 4001) {
          // Token expired / revoked
          setAuthToken(null);
          setCurrentDeviceId(null);
          setCurrentUser(null);
          setCurrentRoute('/');
          return;
        }
        reconnectTimer = setTimeout(connect, 2000);
      };

      socket.onerror = () => {
        // Error will trigger onclose reconnect
      };
    };

    connect();

    return () => {
      isCancelled = true;
      if (pingTimer) clearInterval(pingTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (socket) {
        socket.close();
      }
    };
  }, [authToken, applyWorkspaceState]);

  // Role permissions matrix as specified in Section 3.1
  const rolePermissions: Record<UserRole, PageRoute[]> = {
    Owner: ['/menu', '/kasir', '/stock-masuk', '/akun', '/dapur'],
    Kasir: ['/kasir', '/stock-masuk', '/akun'],
    Dapur: ['/dapur', '/akun'],
  };

  const getFirstAllowedRoute = (role: UserRole): PageRoute => {
    switch (role) {
      case 'Owner':
        return '/menu';
      case 'Kasir':
        return '/kasir';
      case 'Dapur':
        return '/dapur';
      default:
        return '/akun';
    }
  };

  // Guard: Require login before opening main menu routes; enforce role permissions once logged in
  useEffect(() => {
    if (isRestoringSession) return;
    if (!currentUser || !authToken) {
      if (
        currentRoute !== '/' &&
        currentRoute !== '/login' &&
        currentRoute !== '/buat-akun' &&
        currentRoute !== '/akun'
      ) {
        setCurrentRoute('/');
        window.history.replaceState({}, '', '/');
      }
      return;
    }

    if (currentRoute === '/') return;

    if (currentRoute === '/login' || currentRoute === '/buat-akun') {
      setAuthFocusMode(currentRoute === '/buat-akun' ? 'register' : 'login');
      setCurrentRoute('/akun');
      window.history.replaceState({}, '', '/akun');
      return;
    }

    const allowedRoutes = rolePermissions[currentRole] || [];
    if (!allowedRoutes.includes(currentRoute)) {
      const fallback = getFirstAllowedRoute(currentRole);
      setAccessWarning(
        `Role "${currentRole}" tidak memiliki akses ke rute "${currentRoute}". Anda dialihkan ke "${fallback}".`
      );
      setCurrentRoute(fallback);
      window.history.replaceState({}, '', fallback);
      const timer = setTimeout(() => setAccessWarning(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [isRestoringSession, currentRole, currentRoute, currentUser, authToken]);

  // Browser back/forward button handler
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname as PageRoute;
      const validPaths: PageRoute[] = [
        '/',
        '/login',
        '/buat-akun',
        '/menu',
        '/kasir',
        '/stock-masuk',
        '/akun',
        '/dapur',
      ];
      if (validPaths.includes(path)) {
        if (path === '/buat-akun') setAuthFocusMode('register');
        if (path === '/login') setAuthFocusMode('login');
        setCurrentRoute(path);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Safe navigation handler
  const handleNavigate = (route: PageRoute) => {
    if (
      (!currentUser || !authToken) &&
      route !== '/' &&
      route !== '/login' &&
      route !== '/buat-akun' &&
      route !== '/akun'
    ) {
      setAuthFocusMode('login');
      setCurrentRoute('/login');
      window.history.pushState({}, '', '/login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (route !== '/' && route !== '/login' && route !== '/buat-akun') {
      const allowedRoutes = rolePermissions[currentRole] || [];
      if (!allowedRoutes.includes(route)) {
        setAccessWarning(`Akses ditolak: Role "${currentRole}" tidak diizinkan membuka ${route}.`);
        setTimeout(() => setAccessWarning(null), 4000);
        return;
      }
    }
    setCurrentRoute(route);
    window.history.pushState({}, '', route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Navigate from Beranda (or auth switcher) to dedicated Login or Buat Akun page
  const handleGoToAuth = (mode: 'login' | 'register', preselectedRole?: UserRole) => {
    setAuthFocusMode(mode);
    setPreselectedAuthRole(preselectedRole);
    if (currentUser && authToken) {
      setOpenAuthFormNonce((n) => n + 1);
      setCurrentRoute('/akun');
      window.history.pushState({}, '', '/akun');
    } else {
      const targetRoute: PageRoute = mode === 'register' ? '/buat-akun' : '/login';
      setCurrentRoute(targetRoute);
      window.history.pushState({}, '', targetRoute);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Enter main menu directly (if already authenticated)
  const handleEnterMainMenu = (route?: PageRoute) => {
    if (!currentUser || !authToken) {
      handleGoToAuth('login');
      return;
    }
    handleNavigate(route || getFirstAllowedRoute(currentRole));
  };

  // Auth: Login handler (receives token, deviceId, user, and authoritative state from server)
  const handleLogin = (auth: AuthResponse, redirectTo: PageRoute) => {
    const previousToken = authToken;
    if (previousToken && previousToken !== auth.token) {
      logoutRequest(previousToken).catch(() => {});
    }
    setAuthToken(auth.token);
    setCurrentDeviceId(auth.deviceId);
    setCurrentUser(auth.user);
    setCurrentRole(auth.user.role);
    applyWorkspaceState(auth.state);

    const sameAccountDevices = auth.state.connectedDevices.filter(
      (d) => d.emailOrPhone.toLowerCase() === auth.user.emailOrPhone.toLowerCase()
    );
    if (sameAccountDevices.length > 1) {
      setDeviceSyncToast(
        `Terhubung dengan ${sameAccountDevices.length} perangkat aktif pada akun ${auth.user.emailOrPhone}.`
      );
      setTimeout(() => setDeviceSyncToast(null), 6000);
    }

    setCurrentRoute(redirectTo);
    window.history.pushState({}, '', redirectTo);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Auth: Register handler
  const handleRegister = (auth: AuthResponse, redirectTo: PageRoute) => {
    const previousToken = authToken;
    if (previousToken && previousToken !== auth.token) {
      logoutRequest(previousToken).catch(() => {});
    }
    setAuthToken(auth.token);
    setCurrentDeviceId(auth.deviceId);
    setCurrentUser(auth.user);
    setCurrentRole(auth.user.role);
    applyWorkspaceState(auth.state);

    setCurrentRoute(redirectTo);
    window.history.pushState({}, '', redirectTo);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Auth: Logout handler — ends session on server and returns user to Beranda
  const handleLogout = async () => {
    const tokenToClose = authToken;
    setAuthToken(null);
    setCurrentDeviceId(null);
    setCurrentUser(null);
    setConnectedDevices([]);
    setCurrentRole('Owner');
    setCurrentRoute('/');
    window.history.pushState({}, '', '/');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (tokenToClose) {
      try {
        await logoutRequest(tokenToClose);
      } catch {
        // Ignore network errors on logout cleanup
      }
    }
  };

  // Disconnect another connected device sharing the same email
  const handleDisconnectDevice = async (targetDeviceId: string) => {
    if (!authToken) return;
    try {
      const nextState = await disconnectDeviceRequest(authToken, targetDeviceId);
      applyWorkspaceState(nextState);
    } catch {
      // Ignore transient errors
    }
  };

  // Menu Updates
  const handleUpdateMenu = async (newItems: MenuItem[]) => {
    setMenuItems(newItems);
    if (!authToken) return;
    try {
      const nextState = await syncMenuRequest(authToken, newItems);
      applyWorkspaceState(nextState);
    } catch {
      // Broadcast sync handles reconciliation
    }
  };

  // Stock Masuk Handler
  const handleAddStock = async (itemId: string, qty: number) => {
    if (!authToken) return;
    try {
      const nextState = await syncStockMasukRequest(authToken, itemId, qty);
      applyWorkspaceState(nextState);
    } catch {
      // Broadcast sync handles reconciliation
    }
  };

  // Update Low Stock Threshold
  const handleUpdateLowStockThreshold = async (newThreshold: number) => {
    const safeVal = Math.max(1, Math.min(999, Math.floor(newThreshold) || 1));
    setLowStockThreshold(safeVal);
    if (!authToken) return;
    try {
      const nextState = await syncThresholdRequest(authToken, safeVal);
      applyWorkspaceState(nextState);
    } catch {
      // Ignore transient error
    }
  };

  // Send Warehouse Alert from Kasir
  const handleSendWarehouseAlert = async (
    itemsToNotify: { item: MenuItem; requestedQty: number; note?: string }[]
  ) => {
    if (itemsToNotify.length === 0 || !authToken) return;
    try {
      const nextState = await syncWarehouseAlertRequest(authToken, itemsToNotify);
      applyWorkspaceState(nextState);
    } catch {
      // Ignore transient error
    }
  };

  // Resolve Warehouse Alert on Stock Masuk page
  const handleResolveWarehouseAlert = async (alertId: string) => {
    if (!authToken) return;
    try {
      const nextState = await syncResolveWarehouseAlertRequest(authToken, alertId);
      applyWorkspaceState(nextState);
    } catch {
      // Ignore transient error
    }
  };

  // Atomic Kasir Sale Completion (stock deduction + tx save + kitchen queue)
  const handleCompleteSale = async (payload: {
    transaction: Transaction;
    kitchenOrder: KitchenOrder;
    orderedItems: { id: string; qty: number }[];
  }) => {
    // Optimistic update
    setTransactions((prev) => [payload.transaction, ...prev]);
    setKitchenOrders((prev) => [payload.kitchenOrder, ...prev]);
    setMenuItems((prev) =>
      prev.map((item) => {
        const ordered = payload.orderedItems.find((oi) => oi.id === item.id);
        return ordered ? { ...item, stok: Math.max(0, item.stok - ordered.qty) } : item;
      })
    );

    if (!authToken) return;
    try {
      const nextState = await syncSaleRequest(authToken, payload);
      applyWorkspaceState(nextState);
    } catch {
      // Broadcast sync handles reconciliation
    }
  };

  // Fallback / Failed transaction save
  const handleSaveTransaction = async (tx: Transaction) => {
    setTransactions((prev) => [tx, ...prev]);
    if (!authToken) return;
    try {
      const nextState = await syncFailedTxRequest(authToken, tx);
      applyWorkspaceState(nextState);
    } catch {
      // Ignore transient error
    }
  };

  // Deduct / Send helpers kept for compatibility
  const handleDeductStock = (orderedItems: { id: string; qty: number }[]) => {
    setMenuItems((prev) =>
      prev.map((item) => {
        const ordered = orderedItems.find((oi) => oi.id === item.id);
        return ordered ? { ...item, stok: Math.max(0, item.stok - ordered.qty) } : item;
      })
    );
  };

  const handleSendToKitchen = async (kitchenOrder: KitchenOrder) => {
    setKitchenOrders((prev) => [kitchenOrder, ...prev]);
    if (!authToken) return;
    try {
      const nextState = await addKitchenOrderRequest(authToken, kitchenOrder);
      applyWorkspaceState(nextState);
    } catch {
      // Ignore transient error
    }
  };

  // Print Receipt trigger
  const handleOpenReceiptModal = (tx: Transaction) => {
    setReceiptTransaction(tx);
    setReceiptModalOpen(true);
  };

  // Dapur: Update kitchen orders
  const handleUpdateKitchenOrders = async (orders: KitchenOrder[]) => {
    setKitchenOrders(orders);
    if (!authToken) return;
    try {
      const nextState = await syncKitchenOrdersRequest(authToken, orders);
      applyWorkspaceState(nextState);
    } catch {
      // Ignore transient error
    }
  };

  // Dapur: Simulate incoming order
  const handleSimulateIncomingOrder = () => {
    const randomOrderNum = `#0${Math.floor(10 + Math.random() * 89)}`;
    const randomNames = ['Dewi', 'Bagas', 'Citra', 'Fajar', 'Sari', 'Indra'];
    const randomCust = randomNames[Math.floor(Math.random() * randomNames.length)];

    const sampleItems = [
      { nama: 'Es Kopi Susu', qty: 2 },
      { nama: 'Croissant', qty: 1 },
    ];

    const simulatedOrder: KitchenOrder = {
      id: `ko-${Date.now()}`,
      orderNumber: randomOrderNum,
      customerName: randomCust,
      items: sampleItems,
      status: 'Konfirmasi Pesanan',
      createdAt: Date.now(),
      timerRemaining: 5,
      timerActive: true,
    };

    handleSendToKitchen(simulatedOrder);
  };

  const sameAccountDeviceCount = currentUser
    ? Math.max(
        1,
        connectedDevices.filter(
          (d) =>
            d.emailOrPhone.toLowerCase() === currentUser.emailOrPhone.toLowerCase()
        ).length
      )
    : 0;

  if (isRestoringSession) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF6F1] text-[#2B1D14] p-6">
        <div className="w-12 h-12 rounded-full overflow-hidden bg-[#2B1D14] ring-1 ring-[#D8CFC4] relative mb-3">
          <img
            src="/assets/aistudio/logo-senja-cafe_d421ecb6.png"
            alt="Logo Senja Cafe"
            referrerPolicy="no-referrer"
            className="w-[150px] max-w-none h-auto absolute left-1/2 -translate-x-1/2 -top-[7px] pointer-events-none select-none"
          />
        </div>
        <p className="font-heading font-semibold text-sm text-[#2B1D14]">Senja Café POS</p>
        <p className="text-xs text-stone-500 mt-1">Memeriksa sesi perangkat...</p>
      </div>
    );
  }

  // 1. Beranda Landing Page (shown before login/signup or when on '/')
  if (currentRoute === '/') {
    return (
      <BerandaPage
        currentUser={currentUser}
        currentRole={currentRole}
        onGoToAuth={handleGoToAuth}
        onEnterMainMenu={handleEnterMainMenu}
      />
    );
  }

  // 2. Pre-Authentication Login / Signup Screen (before opening Main Menu)
  if (!currentUser || !authToken) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAF6F1] text-[#2B1D14] overflow-x-hidden">
        <header className="sticky top-0 z-40 w-full bg-[#2B1D14] text-[#FAF6F1] border-b border-[#3E2B1F]">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => handleNavigate('/')}
              className="flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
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
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('/')}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-medium text-stone-200 bg-white/10 hover:bg-white/20 hover:text-white border border-white/10 transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Kembali ke Beranda</span>
              <span className="sm:hidden">Beranda</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-3xl mx-auto p-3 sm:p-6 lg:p-8 min-w-0">
          <AkunPage
            accounts={accounts}
            activityLogs={activityLogs}
            transactions={transactions}
            connectedDevices={connectedDevices}
            currentDeviceId={currentDeviceId}
            wsStatus={wsStatus}
            currentRole={currentRole}
            currentUser={null}
            authFocusMode={
              currentRoute === '/buat-akun'
                ? 'register'
                : currentRoute === '/login'
                ? 'login'
                : authFocusMode
            }
            preselectedRole={preselectedAuthRole}
            initialResetToken={pendingResetToken}
            onConsumeResetToken={() => setPendingResetToken('')}
            onChangeAuthMode={(mode) => handleGoToAuth(mode)}
            onBackToBeranda={() => handleNavigate('/')}
            onLogin={handleLogin}
            onRegister={handleRegister}
          />
        </main>

        <Footer />
      </div>
    );
  }

  // 3. Authenticated Main POS Workspace (Header + Sidebar + Main Menu)
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F1] text-[#2B1D14] overflow-x-hidden">
      {/* Sticky Header */}
      <Header
        currentRole={currentRole}
        currentUser={currentUser}
        onLogout={handleLogout}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        sameAccountDeviceCount={sameAccountDeviceCount}
        onOpenConnectedDevices={() => handleNavigate('/akun')}
      />

      {/* Main Layout Area: Aside Sidebar + Content Area */}
      <div className="flex-1 flex w-full max-w-7xl mx-auto min-w-0">
        <Sidebar
          currentRoute={currentRoute}
          currentRole={currentRole}
          onNavigate={handleNavigate}
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
        />

        {/* Page Content Viewport */}
        <main className="flex-1 min-w-0 p-3 sm:p-5 lg:p-8">
          {/* Real-time Same-Account Device Sync Notification */}
          {deviceSyncToast && (
            <div className="mb-4 sm:mb-6 p-3.5 sm:p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs flex flex-col sm:flex-row sm:items-center justify-between shadow-xs gap-2.5 sm:gap-3">
              <div className="flex items-start sm:items-center gap-2.5">
                <MonitorSmartphone className="w-5 h-5 text-[#2E7D32] shrink-0" />
                <span className="font-medium leading-relaxed">{deviceSyncToast}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => handleNavigate('/akun')}
                  className="text-[#2E7D32] hover:underline font-semibold cursor-pointer"
                >
                  Lihat Perangkat
                </button>
                <button
                  type="button"
                  onClick={() => setDeviceSyncToast(null)}
                  className="text-stone-600 hover:text-stone-900 font-semibold underline cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          )}

          {/* Access Warning Notification if user attempts unauthorized route */}
          {accessWarning && (
            <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-center justify-between shadow-xs">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0" />
                <span>{accessWarning}</span>
              </div>
              <button
                type="button"
                onClick={() => setAccessWarning(null)}
                className="text-amber-800 hover:text-amber-950 font-bold ml-3 text-xs underline"
              >
                Tutup
              </button>
            </div>
          )}

          {/* Render Active Page */}
          {currentRoute === '/menu' && currentRole === 'Owner' && (
            <MenuPage menuItems={menuItems} onUpdateMenu={handleUpdateMenu} />
          )}

          {currentRoute === '/kasir' && (currentRole === 'Owner' || currentRole === 'Kasir') && (
            <KasirPage
              menuItems={menuItems}
              transactions={transactions}
              lowStockThreshold={lowStockThreshold}
              warehouseAlerts={warehouseAlerts}
              onUpdateLowStockThreshold={handleUpdateLowStockThreshold}
              onSendWarehouseAlert={handleSendWarehouseAlert}
              onDeductStock={handleDeductStock}
              onSendToKitchen={handleSendToKitchen}
              onSaveTransaction={handleSaveTransaction}
              onCompleteSale={handleCompleteSale}
              onPrintReceipt={handleOpenReceiptModal}
              currentRole={currentRole}
            />
          )}

          {currentRoute === '/stock-masuk' && (currentRole === 'Owner' || currentRole === 'Kasir') && (
            <StockMasukPage
              menuItems={menuItems}
              stockHistory={stockHistory}
              warehouseAlerts={warehouseAlerts}
              onAddStock={handleAddStock}
              onResolveWarehouseAlert={handleResolveWarehouseAlert}
              currentRole={currentRole}
            />
          )}

          {currentRoute === '/akun' && (
            <AkunPage
              accounts={accounts}
              activityLogs={activityLogs}
              transactions={transactions}
              connectedDevices={connectedDevices}
              currentDeviceId={currentDeviceId}
              wsStatus={wsStatus}
              currentRole={currentRole}
              currentUser={currentUser}
              authFocusMode={authFocusMode}
              openAuthFormNonce={openAuthFormNonce}
              onChangeAuthMode={(mode) => setAuthFocusMode(mode)}
              onDisconnectDevice={handleDisconnectDevice}
              onLogin={handleLogin}
              onRegister={handleRegister}
            />
          )}

          {currentRoute === '/dapur' && (currentRole === 'Owner' || currentRole === 'Dapur') && (
            <DapurPage
              orders={kitchenOrders}
              onUpdateOrders={handleUpdateKitchenOrders}
              currentRole={currentRole}
              onSimulateIncomingOrder={handleSimulateIncomingOrder}
            />
          )}
        </main>
      </div>

      {/* Footer */}
      <Footer />

      {/* Thermal Receipt Print Modal */}
      <ThermalReceipt
        transaction={receiptTransaction}
        isOpen={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
      />
    </div>
  );
}
