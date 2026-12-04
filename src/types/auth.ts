export type UserRole = 'user' | 'admin';
export type AccountStatus = 'active' | 'blocked';
export type PaymentStatus = 'trial' | 'paid' | 'unpaid';
export type PlanType = 'free' | 'monthly' | 'annual';

export interface AuthUser {
  id: string;
  full_name: string;
  org_name: string;
  email: string;
  phone: string;
  role: UserRole;
  account_status: AccountStatus;
  payment_status: PaymentStatus;
  plan_type: PlanType;
  subscription_expires_at: string | null;
  block_reason: string | null;
  created_at: string;
  last_login_at: string;
}

export interface AdminUsersStats {
  total: number;
  active: number;
  blocked: number;
  paid: number;
  trial: number;
  unpaid: number;
  overdue: number;
}

export interface AdminUsersResponse {
  users: AuthUser[];
  total: number;
  page: number;
  limit: number;
  stats: AdminUsersStats;
}
