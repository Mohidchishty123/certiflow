import {
  AccountStatus,
  AdminUsersResponse,
  AuthUser,
  PaymentStatus,
  PlanType,
} from '../types/auth';
import {
  localAdminListUsers,
  localAdminUpdatePayment,
  localAdminUpdateStatus,
  localGetMe,
  localLogin,
  localLogout,
  localRegister,
  localResetPassword,
} from './localAuthStore';

let useLocalAuthPromise: Promise<boolean> | null = null;

async function detectAuthMode(): Promise<boolean> {
  const configuredMode = import.meta.env.VITE_AUTH_MODE;
  if (configuredMode === 'local') {
    return true;
  }
  if (import.meta.env.PROD && configuredMode !== 'api') {
    return true;
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 1500);
  try {
    const res = await fetch('/api/health', {
      credentials: 'include',
      signal: controller.signal,
    });
    if (!res.ok) return true;
    const data = (await res.json().catch(() => null)) as { ok?: boolean } | null;
    return !(data && data.ok === true);
  } catch {
    return true;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function shouldUseLocalAuth(): Promise<boolean> {
  if (!useLocalAuthPromise) {
    useLocalAuthPromise = detectAuthMode();
  }
  return useLocalAuthPromise;
}

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      ...init,
    });
  } catch {
    throw new Error(
      'Cannot reach the CertiFlow API server. Please make sure the backend is running (npm run dev).'
    );
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof data?.error === 'string' ? data.error : `Request failed (${response.status})`
    );
  }
  return data as T;
}

export async function apiRegister(payload: {
  full_name: string;
  org_name: string;
  email: string;
  phone: string;
  password: string;
}): Promise<AuthUser> {
  if (await shouldUseLocalAuth()) {
    return localRegister(payload);
  }
  const res = await apiRequest<{ user: AuthUser }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.user;
}

export async function apiLogin(payload: {
  email: string;
  password: string;
}): Promise<AuthUser> {
  if (await shouldUseLocalAuth()) {
    return localLogin(payload);
  }
  const res = await apiRequest<{ user: AuthUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.user;
}

export async function apiLogout(): Promise<void> {
  if (await shouldUseLocalAuth()) {
    await localLogout();
    return;
  }
  await apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
}

export async function apiResetPassword(payload: {
  email: string;
  phone: string;
  new_password: string;
}): Promise<{ ok: boolean; message: string }> {
  if (await shouldUseLocalAuth()) {
    return localResetPassword(payload);
  }
  return apiRequest<{ ok: boolean; message: string }>('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiGetMe(): Promise<AuthUser | null> {
  if (await shouldUseLocalAuth()) {
    return localGetMe();
  }
  try {
    const res = await fetch('/api/auth/me', { credentials: 'include' });
    if (res.status === 401) return null;
    if (!res.ok) return null;
    const data = (await res.json()) as { user: AuthUser };
    return data.user ?? null;
  } catch {
    return null;
  }
}

export async function apiAdminListUsers(params: {
  search?: string;
  account_status?: 'all' | AccountStatus;
  payment_status?: 'all' | PaymentStatus;
  page?: number;
  limit?: number;
}): Promise<AdminUsersResponse> {
  if (await shouldUseLocalAuth()) {
    return localAdminListUsers(params);
  }
  const qs = new URLSearchParams();
  if (params.search) qs.set('search', params.search);
  if (params.account_status && params.account_status !== 'all') {
    qs.set('account_status', params.account_status);
  }
  if (params.payment_status && params.payment_status !== 'all') {
    qs.set('payment_status', params.payment_status);
  }
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));

  return apiRequest<AdminUsersResponse>(`/api/admin/users?${qs.toString()}`);
}

export async function apiAdminUpdateStatus(
  userId: string,
  payload: { account_status: AccountStatus; block_reason?: string | null }
): Promise<AuthUser> {
  if (await shouldUseLocalAuth()) {
    return localAdminUpdateStatus(userId, payload);
  }
  const res = await apiRequest<{ user: AuthUser }>(`/api/admin/users/${userId}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return res.user;
}

export async function apiAdminUpdatePayment(
  userId: string,
  payload: {
    payment_status: PaymentStatus;
    plan_type: PlanType;
    subscription_expires_at: string | null;
  }
): Promise<AuthUser> {
  if (await shouldUseLocalAuth()) {
    return localAdminUpdatePayment(userId, payload);
  }
  const res = await apiRequest<{ user: AuthUser }>(`/api/admin/users/${userId}/payment`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return res.user;
}
