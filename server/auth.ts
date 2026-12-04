import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { UserStore } from './db.js';
import { UserRecord } from './types.js';

export const SESSION_COOKIE_NAME = 'certiflow_session';

const JWT_SECRET =
  process.env.JWT_SECRET || 'certiflow_dev_secret_change_in_production_2026';

export interface SessionPayload {
  sub: string;
}

export interface AuthenticatedRequest extends Request {
  authUser?: UserRecord;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function issueSessionCookie(res: Response, userId: string): void {
  const token = jwt.sign({ sub: userId } satisfies SessionPayload, JWT_SECRET, {
    expiresIn: '7d',
  });
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
}

/**
 * Simple in-memory rate limiter for auth endpoints to prevent brute-force attacks (PRD §7).
 */
export function createAuthRateLimiter(maxAttempts = 20, windowMs = 15 * 60 * 1000) {
  const hits = new Map<string, number[]>();

  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'local'}:${req.path}`;
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= maxAttempts) {
      res.status(429).json({
        error: 'Too many authentication attempts. Please wait a few minutes and try again.',
      });
      return;
    }
    recent.push(now);
    hits.set(key, recent);
    next();
  };
}

/**
 * Strict Server-Side Auth Middleware (PRD §2 FR-2.2 & §7):
 * Always queries the LIVE database record so blocked accounts are revoked immediately.
 */
export function createRequireAuth(store: UserStore) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const token = req.cookies?.[SESSION_COOKIE_NAME];
    if (!token) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    try {
      const payload = jwt.verify(token, JWT_SECRET) as SessionPayload;
      const user = await store.findById(payload.sub);
      if (!user) {
        clearSessionCookie(res);
        res.status(401).json({ error: 'Session invalid. Please sign in again.' });
        return;
      }
      req.authUser = user;
      next();
    } catch {
      clearSessionCookie(res);
      res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }
  };
}

/**
 * Strict Server-Side Admin Enforcement (PRD §7):
 * Verifies BOTH an active live session AND role === 'admin'.
 */
export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (user.account_status === 'blocked') {
    res.status(403).json({
      error: 'Account suspended.',
      account_status: 'blocked',
      block_reason: user.block_reason,
    });
    return;
  }
  if (user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  next();
}
