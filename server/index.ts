import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { createUserStore } from './db.js';
import {
  AuthenticatedRequest,
  clearSessionCookie,
  createAuthRateLimiter,
  createRequireAuth,
  hashPassword,
  issueSessionCookie,
  requireAdmin,
  verifyPassword,
} from './auth.js';
import { AccountStatus, PaymentStatus, PlanType, toPublicUser } from './types.js';

const PORT = Number(process.env.API_PORT || 4000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

async function startServer() {
  const store = createUserStore();
  await store.init();

  const app = express();
  app.use(
    cors({
      origin: [CLIENT_ORIGIN, 'http://localhost:5174', 'http://127.0.0.1:5173'],
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  const authRateLimiter = createAuthRateLimiter(30, 15 * 60 * 1000);
  const requireAuth = createRequireAuth(store);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, storage: store.mode });
  });

  /**
   * POST /api/auth/register (PRD §5)
   * Creates a new account with default account_status='active', payment_status='trial', plan_type='free'.
   */
  app.post('/api/auth/register', authRateLimiter, async (req, res) => {
    try {
      const { full_name, org_name, email, phone, password } = req.body ?? {};
      if (
        !full_name?.trim() ||
        !org_name?.trim() ||
        !email?.trim() ||
        !phone?.trim() ||
        !password
      ) {
        res.status(400).json({ error: 'Please fill in all required registration fields.' });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (String(password).length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters long.' });
        return;
      }

      const existing = await store.findByEmail(String(email));
      if (existing) {
        res.status(409).json({ error: 'An account with this email address already exists.' });
        return;
      }

      const password_hash = await hashPassword(String(password));
      const user = await store.createUser({
        full_name: String(full_name),
        org_name: String(org_name),
        email: String(email),
        phone: String(phone),
        password_hash,
        role: 'user',
        account_status: 'active',
        payment_status: 'trial',
        plan_type: 'free',
        subscription_expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      });

      issueSessionCookie(res, user.id);
      res.status(201).json({ user: toPublicUser(user) });
    } catch (err: unknown) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Registration failed.',
      });
    }
  });

  /**
   * POST /api/auth/login (PRD §5)
   * Verifies email + password, updates last_login_at, and returns live user state.
   */
  app.post('/api/auth/login', authRateLimiter, async (req, res) => {
    try {
      const { email, password } = req.body ?? {};
      if (!email?.trim() || !password) {
        res.status(400).json({ error: 'Please enter your email address and password.' });
        return;
      }

      const user = await store.findByEmail(String(email));
      if (!user) {
        res.status(401).json({ error: 'Invalid email address or password.' });
        return;
      }

      const valid = await verifyPassword(String(password), user.password_hash);
      if (!valid) {
        res.status(401).json({ error: 'Invalid email address or password.' });
        return;
      }

      await store.updateLastLogin(user.id);
      const updated = (await store.findById(user.id)) ?? user;
      issueSessionCookie(res, updated.id);
      res.json({ user: toPublicUser(updated) });
    } catch (err: unknown) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Sign in failed.',
      });
    }
  });

  /**
   * POST /api/auth/logout
   */
  app.post('/api/auth/logout', (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  /**
   * POST /api/auth/reset-password (PRD FR-2.1)
   * Verifies account email + registered phone number to allow secure password reset without SMTP.
   */
  app.post('/api/auth/reset-password', authRateLimiter, async (req, res) => {
    try {
      const { email, phone, new_password } = req.body ?? {};
      if (!email?.trim() || !phone?.trim() || !new_password) {
        res.status(400).json({
          error: 'Please enter your email, registered phone/WhatsApp number, and new password.',
        });
        return;
      }
      if (String(new_password).length < 6) {
        res.status(400).json({ error: 'New password must be at least 6 characters long.' });
        return;
      }

      const user = await store.findByEmail(String(email));
      const cleanInputPhone = String(phone).replace(/\D/g, '');
      const cleanStoredPhone = (user?.phone ?? '').replace(/\D/g, '');

      if (!user || !cleanInputPhone || cleanInputPhone !== cleanStoredPhone) {
        res.status(400).json({
          error: 'Email and registered Phone/WhatsApp number did not match our records.',
        });
        return;
      }

      const nextHash = await hashPassword(String(new_password));
      await store.updatePassword(user.id, nextHash);
      res.json({ ok: true, message: 'Password updated successfully. You can now sign in.' });
    } catch (err: unknown) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Password reset failed.',
      });
    }
  });

  /**
   * GET /api/auth/me (PRD §5)
   * Always returns live database state so blocked users are cut off immediately.
   */
  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: toPublicUser(req.authUser!) });
  });

  /**
   * GET /api/admin/users (PRD §5 — Admin Only)
   */
  app.get('/api/admin/users', requireAuth, requireAdmin, async (req, res) => {
    try {
      const search = typeof req.query.search === 'string' ? req.query.search : '';
      const account_status =
        req.query.account_status === 'active' || req.query.account_status === 'blocked'
          ? req.query.account_status
          : 'all';
      const payment_status =
        req.query.payment_status === 'trial' ||
        req.query.payment_status === 'paid' ||
        req.query.payment_status === 'unpaid'
          ? req.query.payment_status
          : 'all';
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 25;

      const result = await store.listUsers({
        search,
        account_status,
        payment_status,
        page,
        limit,
      });
      res.json(result);
    } catch (err: unknown) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Could not load users.',
      });
    }
  });

  /**
   * PATCH /api/admin/users/:id/status (PRD §5 — Admin Only)
   * Updates account_status ('active' | 'blocked') + optional block_reason.
   * Safeguard: Prevents admin from blocking their own account (PRD §7).
   */
  app.patch(
    '/api/admin/users/:id/status',
    requireAuth,
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      try {
        const targetId = String(req.params.id);
        const { account_status, block_reason } = req.body ?? {};

        if (account_status !== 'active' && account_status !== 'blocked') {
          res.status(400).json({ error: 'account_status must be "active" or "blocked".' });
          return;
        }

        // PRD §7 Admin Safeguard
        if (targetId === req.authUser!.id && account_status === 'blocked') {
          res.status(400).json({
            error: 'Safeguard: You cannot block your own administrator account.',
          });
          return;
        }

        const updated = await store.updateStatus(
          targetId,
          account_status as AccountStatus,
          typeof block_reason === 'string' ? block_reason : null
        );
        if (!updated) {
          res.status(404).json({ error: 'User account not found.' });
          return;
        }

        res.json({ user: toPublicUser(updated) });
      } catch (err: unknown) {
        res.status(500).json({
          error: err instanceof Error ? err.message : 'Failed to update account status.',
        });
      }
    }
  );

  /**
   * PATCH /api/admin/users/:id/payment (PRD §5 — Admin Only)
   * Updates payment_status, plan_type, and subscription_expires_at.
   */
  app.patch(
    '/api/admin/users/:id/payment',
    requireAuth,
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      try {
        const targetId = String(req.params.id);
        const { payment_status, plan_type, subscription_expires_at } = req.body ?? {};

        if (!['trial', 'paid', 'unpaid'].includes(payment_status)) {
          res.status(400).json({ error: 'payment_status must be trial, paid, or unpaid.' });
          return;
        }
        if (!['free', 'monthly', 'annual'].includes(plan_type)) {
          res.status(400).json({ error: 'plan_type must be free, monthly, or annual.' });
          return;
        }

        const expiresIso =
          subscription_expires_at && String(subscription_expires_at).trim()
            ? new Date(String(subscription_expires_at)).toISOString()
            : null;

        const updated = await store.updatePayment(
          targetId,
          payment_status as PaymentStatus,
          plan_type as PlanType,
          expiresIso
        );
        if (!updated) {
          res.status(404).json({ error: 'User account not found.' });
          return;
        }

        res.json({ user: toPublicUser(updated) });
      } catch (err: unknown) {
        res.status(500).json({
          error: err instanceof Error ? err.message : 'Failed to update payment status.',
        });
      }
    }
  );

  app.listen(PORT, () => {
    console.log(
      `[CertiFlow API v2] Running on http://localhost:${PORT} (storage: ${store.mode})`
    );
  });
}

startServer().catch((err) => {
  console.error('[CertiFlow API v2] Startup error:', err);
  process.exit(1);
});
