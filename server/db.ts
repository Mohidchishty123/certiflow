import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Pool } from 'pg';
import {
  AccountStatus,
  ListUsersQuery,
  ListUsersResult,
  PaymentStatus,
  PlanType,
  toPublicUser,
  UserRecord,
  UserRole,
} from './types.js';

export interface CreateUserInput {
  full_name: string;
  org_name: string;
  email: string;
  phone: string;
  password_hash: string;
  role?: UserRole;
  account_status?: AccountStatus;
  payment_status?: PaymentStatus;
  plan_type?: PlanType;
  subscription_expires_at?: string | null;
  block_reason?: string | null;
}

export interface UserStore {
  mode: 'postgres' | 'local-file';
  init(): Promise<void>;
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  createUser(input: CreateUserInput): Promise<UserRecord>;
  updateLastLogin(id: string): Promise<void>;
  updatePassword(id: string, passwordHash: string): Promise<void>;
  updateStatus(id: string, status: AccountStatus, blockReason: string | null): Promise<UserRecord | null>;
  updatePayment(
    id: string,
    paymentStatus: PaymentStatus,
    planType: PlanType,
    expiresAt: string | null
  ): Promise<UserRecord | null>;
  listUsers(query: ListUsersQuery): Promise<ListUsersResult>;
}

function isOverdue(u: UserRecord): boolean {
  if (!u.subscription_expires_at) return false;
  return new Date(u.subscription_expires_at).getTime() < Date.now();
}

function computeStats(all: UserRecord[]): ListUsersResult['stats'] {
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

function buildSeedUsers(): UserRecord[] {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const adminHash = bcrypt.hashSync('Admin@1234', 10);
  const demoHash = bcrypt.hashSync('Demo@1234', 10);

  return [
    {
      id: crypto.randomUUID(),
      full_name: 'Platform Administrator',
      org_name: 'CertiFlow HQ',
      email: 'admin@certiflow.local',
      phone: '+92 300 0000001',
      password_hash: adminHash,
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
      id: crypto.randomUUID(),
      full_name: 'Amina Rahman',
      org_name: 'Alderbrook Grammar School',
      email: 'amina@alderbrook.edu.pk',
      phone: '+92 321 4455667',
      password_hash: demoHash,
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
      id: crypto.randomUUID(),
      full_name: 'Bilal Tariq',
      org_name: 'Lahore Tech Society',
      email: 'bilal@lahoretech.org',
      phone: '+92 333 8899001',
      password_hash: demoHash,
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
      id: crypto.randomUUID(),
      full_name: 'Sana Mir',
      org_name: 'Beacon Vocational Institute',
      email: 'sana@beaconvocational.edu.pk',
      phone: '+92 345 1122334',
      password_hash: demoHash,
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
      id: crypto.randomUUID(),
      full_name: 'Kamran Siddiqui',
      org_name: 'Horizon Skills Academy',
      email: 'blocked@horizon.edu.pk',
      phone: '+92 301 7788990',
      password_hash: demoHash,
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

/**
 * Local file-backed UserStore (zero-config dev fallback when DATABASE_URL is unset)
 */
class LocalFileUserStore implements UserStore {
  mode: 'local-file' = 'local-file';
  private filePath: string;
  private users: UserRecord[] = [];

  constructor() {
    this.filePath = path.resolve(process.cwd(), 'server', 'data', 'users.json');
  }

  private persist() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(this.filePath, JSON.stringify(this.users, null, 2), 'utf-8');
  }

  async init(): Promise<void> {
    if (fs.existsSync(this.filePath)) {
      try {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(raw) as UserRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.users = parsed;
          return;
        }
      } catch {
        // Re-seed if corrupted
      }
    }
    this.users = buildSeedUsers();
    this.persist();
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    const norm = email.trim().toLowerCase();
    return this.users.find((u) => u.email.toLowerCase() === norm) ?? null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async createUser(input: CreateUserInput): Promise<UserRecord> {
    const now = new Date().toISOString();
    const record: UserRecord = {
      id: crypto.randomUUID(),
      full_name: input.full_name.trim(),
      org_name: input.org_name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      password_hash: input.password_hash,
      role: input.role ?? 'user',
      account_status: input.account_status ?? 'active',
      payment_status: input.payment_status ?? 'trial',
      plan_type: input.plan_type ?? 'free',
      subscription_expires_at: input.subscription_expires_at ?? null,
      block_reason: input.block_reason ?? null,
      created_at: now,
      last_login_at: now,
    };
    this.users.unshift(record);
    this.persist();
    return record;
  }

  async updateLastLogin(id: string): Promise<void> {
    const u = this.users.find((x) => x.id === id);
    if (u) {
      u.last_login_at = new Date().toISOString();
      this.persist();
    }
  }

  async updatePassword(id: string, passwordHash: string): Promise<void> {
    const u = this.users.find((x) => x.id === id);
    if (u) {
      u.password_hash = passwordHash;
      this.persist();
    }
  }

  async updateStatus(
    id: string,
    status: AccountStatus,
    blockReason: string | null
  ): Promise<UserRecord | null> {
    const u = this.users.find((x) => x.id === id);
    if (!u) return null;
    u.account_status = status;
    u.block_reason = status === 'blocked' ? blockReason?.trim() || null : null;
    this.persist();
    return u;
  }

  async updatePayment(
    id: string,
    paymentStatus: PaymentStatus,
    planType: PlanType,
    expiresAt: string | null
  ): Promise<UserRecord | null> {
    const u = this.users.find((x) => x.id === id);
    if (!u) return null;
    u.payment_status = paymentStatus;
    u.plan_type = planType;
    u.subscription_expires_at = expiresAt;
    this.persist();
    return u;
  }

  async listUsers(query: ListUsersQuery): Promise<ListUsersResult> {
    const search = (query.search ?? '').trim().toLowerCase();
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.max(1, Math.min(100, query.limit ?? 25));

    const filtered = this.users.filter((u) => {
      if (query.account_status && query.account_status !== 'all') {
        if (u.account_status !== query.account_status) return false;
      }
      if (query.payment_status && query.payment_status !== 'all') {
        if (u.payment_status !== query.payment_status) return false;
      }
      if (search) {
        const hay = `${u.full_name} ${u.org_name} ${u.email} ${u.phone}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const start = (page - 1) * limit;
    const slice = filtered.slice(start, start + limit).map(toPublicUser);

    return {
      users: slice,
      total: filtered.length,
      page,
      limit,
      stats: computeStats(this.users),
    };
  }
}

/**
 * Production PostgreSQL UserStore (Supabase / Neon / Local PostgreSQL)
 */
class PostgresUserStore implements UserStore {
  mode: 'postgres' = 'postgres';
  private pool: Pool;

  constructor(databaseUrl: string) {
    this.pool = new Pool({
      connectionString: databaseUrl,
      ssl: databaseUrl.includes('localhost') ? undefined : { rejectUnauthorized: false },
    });
  }

  async init(): Promise<void> {
    const migrationPath = path.resolve(
      process.cwd(),
      'server',
      'migrations',
      '001_create_users.sql'
    );
    const sql = fs.readFileSync(migrationPath, 'utf-8');
    await this.pool.query(sql);

    // Ensure at least one admin exists if table is empty
    const { rows } = await this.pool.query<{ count: string }>('SELECT COUNT(*) FROM users');
    if (Number(rows[0]?.count ?? 0) === 0) {
      for (const u of buildSeedUsers()) {
        await this.pool.query(
          `INSERT INTO users (
            id, full_name, org_name, email, phone, password_hash, role,
            account_status, payment_status, plan_type, subscription_expires_at,
            block_reason, created_at, last_login_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
          ON CONFLICT (email) DO NOTHING`,
          [
            u.id,
            u.full_name,
            u.org_name,
            u.email,
            u.phone,
            u.password_hash,
            u.role,
            u.account_status,
            u.payment_status,
            u.plan_type,
            u.subscription_expires_at,
            u.block_reason,
            u.created_at,
            u.last_login_at,
          ]
        );
      }
    }
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    const { rows } = await this.pool.query<UserRecord>(
      'SELECT * FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1',
      [email.trim()]
    );
    return rows[0] ?? null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    const { rows } = await this.pool.query<UserRecord>(
      'SELECT * FROM users WHERE id = $1 LIMIT 1',
      [id]
    );
    return rows[0] ?? null;
  }

  async createUser(input: CreateUserInput): Promise<UserRecord> {
    const { rows } = await this.pool.query<UserRecord>(
      `INSERT INTO users (
        full_name, org_name, email, phone, password_hash, role,
        account_status, payment_status, plan_type, subscription_expires_at, block_reason
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      RETURNING *`,
      [
        input.full_name.trim(),
        input.org_name.trim(),
        input.email.trim().toLowerCase(),
        input.phone.trim(),
        input.password_hash,
        input.role ?? 'user',
        input.account_status ?? 'active',
        input.payment_status ?? 'trial',
        input.plan_type ?? 'free',
        input.subscription_expires_at ?? null,
        input.block_reason ?? null,
      ]
    );
    return rows[0];
  }

  async updateLastLogin(id: string): Promise<void> {
    await this.pool.query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [id]);
  }

  async updatePassword(id: string, passwordHash: string): Promise<void> {
    await this.pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, id]);
  }

  async updateStatus(
    id: string,
    status: AccountStatus,
    blockReason: string | null
  ): Promise<UserRecord | null> {
    const { rows } = await this.pool.query<UserRecord>(
      'UPDATE users SET account_status = $1, block_reason = $2 WHERE id = $3 RETURNING *',
      [status, status === 'blocked' ? blockReason?.trim() || null : null, id]
    );
    return rows[0] ?? null;
  }

  async updatePayment(
    id: string,
    paymentStatus: PaymentStatus,
    planType: PlanType,
    expiresAt: string | null
  ): Promise<UserRecord | null> {
    const { rows } = await this.pool.query<UserRecord>(
      `UPDATE users
       SET payment_status = $1, plan_type = $2, subscription_expires_at = $3
       WHERE id = $4
       RETURNING *`,
      [paymentStatus, planType, expiresAt, id]
    );
    return rows[0] ?? null;
  }

  async listUsers(query: ListUsersQuery): Promise<ListUsersResult> {
    const { rows: allRows } = await this.pool.query<UserRecord>(
      'SELECT * FROM users ORDER BY created_at DESC'
    );
    const search = (query.search ?? '').trim().toLowerCase();
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.max(1, Math.min(100, query.limit ?? 25));

    const filtered = allRows.filter((u) => {
      if (query.account_status && query.account_status !== 'all') {
        if (u.account_status !== query.account_status) return false;
      }
      if (query.payment_status && query.payment_status !== 'all') {
        if (u.payment_status !== query.payment_status) return false;
      }
      if (search) {
        const hay = `${u.full_name} ${u.org_name} ${u.email} ${u.phone}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const start = (page - 1) * limit;
    return {
      users: filtered.slice(start, start + limit).map(toPublicUser),
      total: filtered.length,
      page,
      limit,
      stats: computeStats(allRows),
    };
  }
}

export function createUserStore(): UserStore {
  const dbUrl = process.env.DATABASE_URL?.trim();
  if (dbUrl) {
    return new PostgresUserStore(dbUrl);
  }
  return new LocalFileUserStore();
}
