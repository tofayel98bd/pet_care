import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { eq, or } from 'drizzle-orm';
import { adminAuth } from './firebase-admin.ts';
import {
  db,
  ensureSeeded,
  hashPasswordScrypt,
  upsertFirebaseUser,
  users,
  verifyPasswordScrypt,
} from '../db/repository.ts';

export type UserRole = 'ADMIN' | 'DOCTOR' | 'RESCUE' | 'EMPLOYEE' | 'CUSTOMER';

export interface AuthUser {
  id: number;
  uid?: string | null;
  username: string;
  role: UserRole;
  fullName: string;
  specialty?: string;
  phone?: string;
  email?: string;
}

interface RefreshTokenRecord {
  userId: number;
  user: AuthUser;
  expiresAt: number;
}

const JWT_SECRET = process.env.JWT_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET?.trim()) {
  console.warn(
    '[SECURITY] JWT_SECRET is not set in production. Ephemeral secret generated; sessions will reset on restart.',
  );
}
const ACCESS_TTL_MS = Number(process.env.JWT_ACCESS_EXPIRATION_MS || 15 * 60 * 1000);
const REFRESH_TTL_MS = Number(process.env.JWT_REFRESH_EXPIRATION_MS || 7 * 24 * 60 * 60 * 1000);
const REFRESH_COOKIE_NAME = 'petscare_refresh';

const refreshTokens = new Map<string, RefreshTokenRecord>();

function pruneExpiredRefreshTokens(): void {
  const now = Date.now();
  for (const [key, record] of refreshTokens.entries()) {
    if (record.expiresAt < now) {
      refreshTokens.delete(key);
    }
  }
}

setInterval(pruneExpiredRefreshTokens, 15 * 60 * 1000).unref();

export function revokeUserRefreshTokens(userId: number): void {
  for (const [key, record] of refreshTokens.entries()) {
    if (record.userId === userId) {
      refreshTokens.delete(key);
    }
  }
}

export function toAuthUser(row: typeof users.$inferSelect): AuthUser {
  return {
    id: row.id,
    uid: row.uid,
    username: row.username,
    role: row.role as UserRole,
    fullName: row.fullName,
    specialty: row.specialty || undefined,
    phone: row.phone || undefined,
    email: row.email || undefined,
  };
}

export async function isAdminClaimed(): Promise<boolean> {
  const envAdminPw = process.env.ADMIN_PASSWORD?.trim();
  if (envAdminPw && envAdminPw.length >= 6) {
    return true;
  }
  try {
    await ensureSeeded();
    const [adminRow] = await db
      .select({ passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.username, 'admin'))
      .limit(1);
    return Boolean(adminRow?.passwordHash);
  } catch (error) {
    console.error('Admin status check failed:', error);
    throw new Error('Could not check admin configuration.', { cause: error });
  }
}

export async function claimAdminPassword(
  newPassword: string,
): Promise<{ ok: boolean; user?: AuthUser; error?: string }> {
  const envAdminPw = process.env.ADMIN_PASSWORD?.trim();
  if (envAdminPw && envAdminPw.length >= 6) {
    return { ok: false, error: 'Admin password is already managed by server configuration.' };
  }
  if (!newPassword || newPassword.length < 8) {
    return { ok: false, error: 'Admin password must be at least 8 characters long.' };
  }
  await ensureSeeded();
  const [adminRow] = await db
    .select()
    .from(users)
    .where(eq(users.username, 'admin'))
    .limit(1);

  if (!adminRow) {
    return { ok: false, error: 'Admin record not found.' };
  }
  if (adminRow.passwordHash) {
    return { ok: false, error: 'Admin account has already been configured.' };
  }

  const [updated] = await db
    .update(users)
    .set({ passwordHash: hashPasswordScrypt(newPassword) })
    .where(eq(users.id, adminRow.id))
    .returning();

  return { ok: true, user: toAuthUser(updated) };
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export function signAccessToken(user: AuthUser): { token: string; expiresInSeconds: number } {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + Math.floor(ACCESS_TTL_MS / 1000);
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: `${user.role}:${user.id}`,
      iat: nowSec,
      exp: expSec,
      user,
    }),
  );
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');

  return {
    token: `${header}.${payload}.${signature}`,
    expiresInSeconds: Math.floor(ACCESS_TTL_MS / 1000),
  };
}

export function verifyAccessToken(token: string): AuthUser | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(base64UrlDecode(payload)) as { exp?: number; user?: AuthUser };
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded.user || null;
  } catch {
    return null;
  }
}

export function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}

function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function isSecureContext(req: Request): boolean {
  return (
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production'
  );
}

export function issueRefreshCookie(req: Request, res: Response, user: AuthUser): void {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashed = hashToken(rawToken);
  refreshTokens.set(hashed, {
    userId: user.id,
    user,
    expiresAt: Date.now() + REFRESH_TTL_MS,
  });

  const maxAgeSec = Math.floor(REFRESH_TTL_MS / 1000);
  const secure = isSecureContext(req);
  const parts = [
    `${REFRESH_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/api/v1/auth',
    `Max-Age=${maxAgeSec}`,
    'HttpOnly',
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearRefreshCookie(req: Request, res: Response): void {
  const cookies = parseCookies(req);
  const raw = cookies[REFRESH_COOKIE_NAME];
  if (raw) {
    refreshTokens.delete(hashToken(raw));
  }
  const secure = isSecureContext(req);
  const parts = [
    `${REFRESH_COOKIE_NAME}=`,
    'Path=/api/v1/auth',
    'Max-Age=0',
    'HttpOnly',
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function rotateRefreshToken(req: Request, res: Response): AuthUser | null {
  const cookies = parseCookies(req);
  const raw = cookies[REFRESH_COOKIE_NAME];
  if (!raw) return null;

  const hashed = hashToken(raw);
  const record = refreshTokens.get(hashed);
  refreshTokens.delete(hashed);

  if (!record || record.expiresAt < Date.now()) {
    return null;
  }

  issueRefreshCookie(req, res, record.user);
  return record.user;
}

export async function authenticateCredentials(
  username: string,
  password: string,
  roleHint?: string,
): Promise<{ user: AuthUser | null; adminUnclaimed?: boolean }> {
  await ensureSeeded();
  const normalized = username.trim().toLowerCase();
  const normalizedRole = (roleHint || '').trim().toUpperCase();

  const matches = await db
    .select()
    .from(users)
    .where(or(eq(users.username, normalized), eq(users.email, normalized)))
    .limit(5);

  const row = matches.find((u) => !normalizedRole || u.role.toUpperCase() === normalizedRole);
  if (!row) return { user: null };

  if (row.role === 'ADMIN') {
    const envAdminPw = process.env.ADMIN_PASSWORD?.trim();
    if (envAdminPw && envAdminPw.length >= 6) {
      const a = crypto.createHash('sha256').update(password).digest();
      const b = crypto.createHash('sha256').update(envAdminPw).digest();
      if (crypto.timingSafeEqual(a, b)) {
        return { user: toAuthUser(row) };
      }
      return { user: null };
    }
    if (!row.passwordHash) {
      return { user: null, adminUnclaimed: true };
    }
  }

  if (!row.passwordHash || !verifyPasswordScrypt(password, row.passwordHash)) {
    return { user: null };
  }

  return { user: toAuthUser(row) };
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthUser;
}

export async function attachAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    // 1. Try app HMAC token first (fast path for role accounts)
    const localUser = verifyAccessToken(token);
    if (localUser) {
      req.authUser = localUser;
      next();
      return;
    }

    // 2. Fallback to Firebase Auth ID Token verification (Google Sign-In)
    try {
      const decoded = await adminAuth.verifyIdToken(token);
      const dbUser = await upsertFirebaseUser(
        decoded.uid,
        decoded.email || `${decoded.uid}@google.user`,
        decoded.name || decoded.email?.split('@')[0] || 'Google User',
      );
      req.authUser = toAuthUser(dbUser);
    } catch {
      // Invalid token — leave req.authUser undefined
    }
  }
  next();
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (!roles.includes(req.authUser.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this resource' });
      return;
    }
    next();
  };
}
