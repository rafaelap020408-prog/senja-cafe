import {
  Account,
  KitchenOrder,
  MenuItem,
  Transaction,
  UserRole,
  WorkspaceSyncState,
} from '../types/index.ts';

export interface AuthResponse {
  token: string;
  deviceId: string;
  user: Account;
  state: WorkspaceSyncState;
}

async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function loginRequest(params: {
  emailOrPhone: string;
  password: string;
  role?: UserRole;
  rememberMe?: boolean;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function registerRequest(params: {
  emailOrPhone: string;
  password: string;
  role: UserRole;
  rememberMe?: boolean;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function restoreSessionRequest(): Promise<AuthResponse | null> {
  const res = await apiRequest<{ restored: boolean } & Partial<AuthResponse>>(
    '/api/auth/session-restore',
    {
      method: 'POST',
      body: JSON.stringify({}),
    }
  );
  if (res.restored && res.token && res.deviceId && res.user && res.state) {
    return {
      token: res.token,
      deviceId: res.deviceId,
      user: res.user,
      state: res.state,
    };
  }
  return null;
}

export async function logoutRequest(token?: string | null): Promise<void> {
  await apiRequest('/api/auth/logout', { method: 'POST' }, token);
}

export interface ForgotAccountMatch {
  id: string;
  name: string;
  role: UserRole;
  maskedIdentifier: string;
}

export async function forgotAccountRequest(params: {
  query: string;
  role?: UserRole | 'Semua';
}): Promise<ForgotAccountMatch[]> {
  const res = await apiRequest<{ matches: ForgotAccountMatch[] }>(
    '/api/auth/forgot-account',
    {
      method: 'POST',
      body: JSON.stringify(params),
    }
  );
  return res.matches;
}

export async function requestPasswordReset(params: {
  emailOrPhone: string;
}): Promise<{
  ok: boolean;
  channel: 'email' | 'sms';
  maskedIdentifier: string;
  accountRole: UserRole;
  expiresInMinutes: number;
  resetToken: string;
  resetPath: string;
}> {
  return apiRequest('/api/auth/forgot-password/request', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function verifyPasswordResetLink(token: string): Promise<{
  valid: boolean;
  maskedIdentifier: string;
  role: UserRole;
  channel: 'email' | 'sms';
  expiresInMinutes: number;
}> {
  return apiRequest(
    `/api/auth/forgot-password/verify-link?token=${encodeURIComponent(token)}`,
    { method: 'GET' }
  );
}

export async function confirmPasswordReset(params: {
  token: string;
  newPassword: string;
}): Promise<{ ok: boolean; role: UserRole; emailOrPhone: string; message: string }> {
  return apiRequest('/api/auth/forgot-password/reset', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function disconnectDeviceRequest(
  token: string,
  targetDeviceId: string
): Promise<WorkspaceSyncState> {
  const res = await apiRequest<{ ok: boolean; state: WorkspaceSyncState }>(
    '/api/auth/disconnect-device',
    {
      method: 'POST',
      body: JSON.stringify({ targetDeviceId }),
    },
    token
  );
  return res.state;
}


export async function syncMenuRequest(
  token: string,
  menuItems: MenuItem[]
): Promise<WorkspaceSyncState> {
  return apiRequest<WorkspaceSyncState>(
    '/api/sync/menu',
    {
      method: 'PUT',
      body: JSON.stringify({ menuItems }),
    },
    token
  );
}

export async function syncStockMasukRequest(
  token: string,
  itemId: string,
  qty: number
): Promise<WorkspaceSyncState> {
  return apiRequest<WorkspaceSyncState>(
    '/api/sync/stock-masuk',
    {
      method: 'POST',
      body: JSON.stringify({ itemId, qty }),
    },
    token
  );
}

export async function syncSaleRequest(
  token: string,
  payload: {
    transaction: Transaction;
    kitchenOrder: KitchenOrder;
    orderedItems: { id: string; qty: number }[];
  }
): Promise<WorkspaceSyncState> {
  return apiRequest<WorkspaceSyncState>(
    '/api/sync/sale',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
}

export async function syncFailedTxRequest(
  token: string,
  transaction: Transaction
): Promise<WorkspaceSyncState> {
  return apiRequest<WorkspaceSyncState>(
    '/api/sync/failed-tx',
    {
      method: 'POST',
      body: JSON.stringify({ transaction }),
    },
    token
  );
}

export async function syncThresholdRequest(
  token: string,
  threshold: number
): Promise<WorkspaceSyncState> {
  return apiRequest<WorkspaceSyncState>(
    '/api/sync/threshold',
    {
      method: 'POST',
      body: JSON.stringify({ threshold }),
    },
    token
  );
}

export async function syncWarehouseAlertRequest(
  token: string,
  itemsToNotify: { item: MenuItem; requestedQty: number; note?: string }[]
): Promise<WorkspaceSyncState> {
  return apiRequest<WorkspaceSyncState>(
    '/api/sync/warehouse-alert',
    {
      method: 'POST',
      body: JSON.stringify({ itemsToNotify }),
    },
    token
  );
}

export async function syncResolveWarehouseAlertRequest(
  token: string,
  alertId: string
): Promise<WorkspaceSyncState> {
  return apiRequest<WorkspaceSyncState>(
    '/api/sync/warehouse-resolve',
    {
      method: 'POST',
      body: JSON.stringify({ alertId }),
    },
    token
  );
}

export async function syncKitchenOrdersRequest(
  token: string,
  orders: KitchenOrder[]
): Promise<WorkspaceSyncState> {
  return apiRequest<WorkspaceSyncState>(
    '/api/sync/kitchen-orders',
    {
      method: 'PUT',
      body: JSON.stringify({ orders }),
    },
    token
  );
}

export async function addKitchenOrderRequest(
  token: string,
  order: KitchenOrder
): Promise<WorkspaceSyncState> {
  return apiRequest<WorkspaceSyncState>(
    '/api/sync/kitchen-orders',
    {
      method: 'POST',
      body: JSON.stringify({ order }),
    },
    token
  );
}

export function buildWebSocketUrl(token: string): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws?token=${encodeURIComponent(token)}`;
}
