import {
  AccountStatus,
  AdminUsersResponse,
  AdminUsersStats,
  AuthUser,
  PaymentStatus,
  PlanType,
} from '../types/auth';

const USERS_STORAGE_KEY = 'certiflow_v2_local_users';
const SESSION_STORAGE_KEY = 'certiflow_v2_local_session';

interface LocalUserRecord extends AuthUser {
  password: string;
}

let memoryUsers: LocalUserRecord[] | null = null;
let memorySessionUserId: string | null = null;

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `cf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function toAuthUser(record: LocalUserRecord): AuthUser {
  const { password: _password, ...publicUser } = record;
  return publicUser;
}

function isOverdue(user: LocalUserRecord): boolean {
  if (!user.subscription_expires_at) return false;
  return new Date(user.subscription_expires_at).getTime() < Date.now();
}

function computeStats(all: LocalUserRecord[]): AdminUsersStats {
  return {
    total: all.length,
    active: all.filter((u) => u.account_status === 'active').length,
    blocked: all.filter((u) => u.account_status === 'blocked').length,
    paid: all.filter((u) => u.payment_status === 'paid').length,
    trial: all.filter((u) => u.payment_status === 'trial').length,
    unpaid: all.filter((u) => u.payment_status === 'unpaid').length,
    overdue: all.filter((u) => isOverdue(u)).length,
  };
}

function buildSeedUsers(): LocalUserRecord[] {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  return [
    {
      id: generateId(),
      full_name: 'Platform Administrator',
      org_name: 'CertiFlow HQ',
      email: 'admin@certiflow.local',
      phone: '+92 300 0000001',
      password: 'Admin@1234',
      role: 'admin',
      account_status: 'active',
      payment_status: 'paid',
      plan_type: 'annual',
      subscription_expires_at: new Date(now + 365 * day).toISOString(),
      block_reason: null,
      created_at: new Date(now - 90 * day).toISOString(),
      last_login_at: new Date(now).toISOString(),
    },
    {
      id: generateId(),
      full_name: 'Amina Rahman',
      org_name: 'Alderbrook Grammar School',
      email: 'amina@alderbrook.edu.pk',
      phone: '+92 321 4455667',
      password: 'Demo@1234',
      role: 'user',
      account_status: 'active',
      payment_status: 'paid',
      plan_type: 'monthly',
      subscription_expires_at: new Date(now + 24 * day).toISOString(),
      block_reason: null,
      created_at: new Date(now - 40 * day).toISOString(),
      last_login_at: new Date(now - 1 * day).toISOString(),
    },
    {
      id: generateId(),
      full_name: 'Bilal Tariq',
      org_name: 'Lahore Tech Society',
      email: 'bilal@lahoretech.org',
      phone: '+92 333 8899001',
      password: 'Demo@1234',
      role: 'user',
      account_status: 'active',
      payment_status: 'trial',
      plan_type: 'free',
      subscription_expires_at: new Date(now + 10 * day).toISOString(),
      block_reason: null,
      created_at: new Date(now - 4 * day).toISOString(),
      last_login_at: new Date(now - 2 * day).toISOString(),
    },
    {
      id: generateId(),
      full_name: 'Sana Mir',
      org_name: 'Beacon Vocational Institute',
      email: 'sana@beaconvocational.edu.pk',
      phone: '+92 345 1122334',
      password: 'Demo@1234',
      role: 'user',
      account_status: 'active',
      payment_status: 'unpaid',
      plan_type: 'monthly',
      subscription_expires_at: new Date(now - 5 * day).toISOString(),
      block_reason: null,
      created_at: new Date(now - 36 * day).toISOString(),
      last_login_at: new Date(now - 6 * day).toISOString(),
    },
    {
      id: generateId(),
      full_name: 'Kamran Siddiqui',
      org_name: 'Horizon Skills Academy',
      email: 'blocked@horizon.edu.pk',
      phone: '+92 301 7788990',
      password: 'Demo@1234',
      role: 'user',
      account_status: 'blocked',
      payment_status: 'unpaid',
      plan_type: 'monthly',
      subscription_expires_at: new Date(now - 12 * day).toISOString(),
      block_reason: 'Unpaid monthly renewal — please share bank transfer receipt on WhatsApp.',
      created_at: new Date(now - 62 * day).toISOString(),
      last_login_at: new Date(now - 14 * day).toISOString(),
    },
  ];
}

function loadUsers(): LocalUserRecord[] {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalUserRecord[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        memoryUsers = parsed;
        return parsed;
      }
    }
  } catch {
    // Ignore localStorage read errors (e.g. private browsing)
  }

  if (memoryUsers && memoryUsers.length > 0) {
    return memoryUsers;
  }

  const seeded = buildSeedUsers();
  persistUsers(seeded);
  return seeded;
}

function persistUsers(users: LocalUserRecord[]): void {
  memoryUsers = users;
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  } catch {
    // Ignore quota or storage restriction errors
  }
}

function getSessionUserId(): string | null {
  try {
    const val = localStorage.getItem(SESSION_STORAGE_KEY);
    if (val) {
      memorySessionUserId = val;
      return val;
    }
  } catch {
    // Ignore localStorage read errors
  }
  return memorySessionUserId;
}

function setSessionUserId(userId: string | null): void {
  memorySessionUserId = userId;
  try {
    if (userId === null) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      localStorage.setItem(SESSION_STORAGE_KEY, userId);
    }
  } catch {
    // Ignore localStorage write errors
  }
}

function requireLocalAdmin(): LocalUserRecord {
  const sessionId = getSessionUserId();
  if (!sessionId) {
    throw new Error('Authentication required.');
  }
  const users = loadUsers();
  const current = users.find((u) => u.id === sessionId);
  if (!current) {
    setSessionUserId(null);
    throw new Error('Session invalid. Please sign in again.');
  }
  if (current.account_status === 'blocked') {
    throw new Error('Account suspended.');
  }
  if (current.role !== 'admin') {
    throw new Error('Administrator privileges required.');
  }
  return current;
}

export async function localRegister(payload: {
  full_name: string;
  org_name: string;
  email: string;
  phone: string;
  password: string;
}): Promise<AuthUser> {
  const fullName = String(payload.full_name ?? '').trim();
  const orgName = String(payload.org_name ?? '').trim();
  const email = String(payload.email ?? '').trim().toLowerCase();
  const phone = String(payload.phone ?? '').trim();
  const password = String(payload.password ?? '');

  if (!fullName || !orgName || !email || !phone || !password) {
    throw new Error('Please fill in all required registration fields.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  const users = loadUsers();
  const existing = users.find((u) => u.email.toLowerCase() === email);
  if (existing) {
    throw new Error('An account with this email address already exists.');
  }

  const now = new Date().toISOString();
  const record: LocalUserRecord = {
    id: generateId(),
    full_name: fullName,
    org_name: orgName,
    email,
    phone,
    password,
    role: 'user',
    account_status: 'active',
    payment_status: 'trial',
    plan_type: 'free',
    subscription_expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    block_reason: null,
    created_at: now,
    last_login_at: now,
  };

  const nextUsers = [record, ...users];
  persistUsers(nextUsers);
  setSessionUserId(record.id);
  return toAuthUser(record);
}

export async function localLogin(payload: {
  email: string;
  password: string;
}): Promise<AuthUser> {
  const email = String(payload.email ?? '').trim().toLowerCase();
  const password = String(payload.password ?? '');

  if (!email || !password) {
    throw new Error('Please enter your email address and password.');
  }

  const users = loadUsers();
  const user = users.find((u) => u.email.toLowerCase() === email);
  if (!user || user.password !== password) {
    throw new Error('Invalid email address or password.');
  }

  user.last_login_at = new Date().toISOString();
  persistUsers(users);
  setSessionUserId(user.id);
  return toAuthUser(user);
}

export async function localLogout(): Promise<void> {
  setSessionUserId(null);
}

export async function localResetPassword(payload: {
  email: string;
  phone: string;
  new_password: string;
}): Promise<{ ok: boolean; message: string }> {
  const email = String(payload.email ?? '').trim().toLowerCase();
  const phone = String(payload.phone ?? '').trim();
  const newPassword = String(payload.new_password ?? '');

  if (!email || !phone || !newPassword) {
    throw new Error(
      'Please enter your email, registered phone/WhatsApp number, and new password.'
    );
  }
  if (newPassword.length < 6) {
    throw new Error('New password must be at least 6 characters long.');
  }

  const users = loadUsers();
  const user = users.find((u) => u.email.toLowerCase() === email);
  const cleanInputPhone = phone.replace(/\D/g, '');
  const cleanStoredPhone = (user?.phone ?? '').replace(/\D/g, '');

  if (!user || !cleanInputPhone || cleanInputPhone !== cleanStoredPhone) {
    throw new Error('Email and registered Phone/WhatsApp number did not match our records.');
  }

  user.password = newPassword;
  persistUsers(users);
  return { ok: true, message: 'Password updated successfully. You can now sign in.' };
}

export async function localGetMe(): Promise<AuthUser | null> {
  const sessionId = getSessionUserId();
  if (!sessionId) return null;

  const users = loadUsers();
  const user = users.find((u) => u.id === sessionId);
  if (!user) {
    setSessionUserId(null);
    return null;
  }

  return toAuthUser(user);
}

export async function localAdminListUsers(params: {
  search?: string;
  account_status?: 'all' | AccountStatus;
  payment_status?: 'all' | PaymentStatus;
  page?: number;
  limit?: number;
}): Promise<AdminUsersResponse> {
  requireLocalAdmin();

  const allUsers = loadUsers();
  const search = (params.search ?? '').trim().toLowerCase();
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.max(1, Math.min(100, params.limit ?? 25));

  const filtered = allUsers.filter((u) => {
    if (params.account_status && params.account_status !== 'all') {
      if (u.account_status !== params.account_status) return false;
    }
    if (params.payment_status && params.payment_status !== 'all') {
      if (u.payment_status !== params.payment_status) return false;
    }
    if (search) {
      const hay = `${u.full_name} ${u.org_name} ${u.email} ${u.phone}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  const start = (page - 1) * limit;
  const slice = filtered.slice(start, start + limit).map(toAuthUser);

  return {
    users: slice,
    total: filtered.length,
    page,
    limit,
    stats: computeStats(allUsers),
  };
}

export async function localAdminUpdateStatus(
  userId: string,
  payload: { account_status: AccountStatus; block_reason?: string | null }
): Promise<AuthUser> {
  const admin = requireLocalAdmin();

  if (payload.account_status !== 'active' && payload.account_status !== 'blocked') {
    throw new Error('account_status must be "active" or "blocked".');
  }
  if (userId === admin.id && payload.account_status === 'blocked') {
    throw new Error('Safeguard: You cannot block your own administrator account.');
  }

  const users = loadUsers();
  const target = users.find((u) => u.id === userId);
  if (!target) {
    throw new Error('User account not found.');
  }

  target.account_status = payload.account_status;
  target.block_reason =
    payload.account_status === 'blocked' ? payload.block_reason?.trim() || null : null;

  persistUsers(users);
  return toAuthUser(target);
}

export async function localAdminUpdatePayment(
  userId: string,
  payload: {
    payment_status: PaymentStatus;
    plan_type: PlanType;
    subscription_expires_at: string | null;
  }
): Promise<AuthUser> {
  requireLocalAdmin();

  if (!['trial', 'paid', 'unpaid'].includes(payload.payment_status)) {
    throw new Error('payment_status must be trial, paid, or unpaid.');
  }
  if (!['free', 'monthly', 'annual'].includes(payload.plan_type)) {
    throw new Error('plan_type must be free, monthly, or annual.');
  }

  const users = loadUsers();
  const target = users.find((u) => u.id === userId);
  if (!target) {
    throw new Error('User account not found.');
  }

  const expiresIso =
    payload.subscription_expires_at && String(payload.subscription_expires_at).trim()
      ? new Date(String(payload.subscription_expires_at)).toISOString()
      : null;

  target.payment_status = payload.payment_status;
  target.plan_type = payload.plan_type;
  target.subscription_expires_at = expiresIso;

  persistUsers(users);
  return toAuthUser(target);
}
