export type UserRole = 'user' | 'admin';
export type AccountStatus = 'active' | 'blocked';
export type PaymentStatus = 'trial' | 'paid' | 'unpaid';
export type PlanType = 'free' | 'monthly' | 'annual';

export interface UserRecord {
  id: string;
  full_name: string;
  org_name: string;
  email: string;
  phone: string;
  password_hash: string;
  role: UserRole;
  account_status: AccountStatus;
  payment_status: PaymentStatus;
  plan_type: PlanType;
  subscription_expires_at: string | null;
  block_reason: string | null;
  created_at: string;
  last_login_at: string;
}

/** Sanitized user object — NEVER includes password_hash (PRD §7) */
export type PublicUser = Omit<UserRecord, 'password_hash'>;

export function toPublicUser(user: UserRecord): PublicUser {
  const { password_hash: _removed, ...rest } = user;
  return rest;
}

export interface ListUsersQuery {
  search?: string;
  account_status?: 'all' | AccountStatus;
  payment_status?: 'all' | PaymentStatus;
  page?: number;
  limit?: number;
}

export interface ListUsersResult {
  users: PublicUser[];
  total: number;
  page: number;
  limit: number;
  stats: {
    total: number;
    active: number;
    blocked: number;
    paid: number;
    trial: number;
    unpaid: number;
    overdue: number;
  };
}
