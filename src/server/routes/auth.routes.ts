import { Router } from 'express';
import type { Request, Response } from 'express';
import { eq, or } from 'drizzle-orm';
import {
  appointments,
  db,
  emergencyApplications,
  ensureSeeded,
  hashPasswordScrypt,
  orders,
  pets,
  pushSubscriptions,
  users,
} from '../../db/repository.ts';
import {
  authenticateCredentials,
  claimAdminPassword,
  clearRefreshCookie,
  isAdminClaimed,
  issueRefreshCookie,
  requireAuth,
  revokeUserRefreshTokens,
  rotateRefreshToken,
  signAccessToken,
  toAuthUser,
} from '../auth.ts';
import type { AuthenticatedRequest } from '../auth.ts';
import { authLimiter, handleRouteError, isOriginAllowed } from '../middleware/security.ts';
import { adminClaimSchema, loginSchema, parseBody, registerSchema } from '../validation.ts';

export const authRouter = Router();

authRouter.get('/api/v1/auth/admin-status', async (_req: Request, res: Response) => {
  try {
    const claimed = await isAdminClaimed();
    res.json({ adminClaimed: claimed });
  } catch (err) {
    handleRouteError(res, err, 'Unable to check admin status');
  }
});

authRouter.post('/api/v1/auth/admin-claim', authLimiter, async (req: Request, res: Response) => {
  try {
    const body = parseBody(adminClaimSchema, req, res);
    if (!body) return;
    const result = await claimAdminPassword(body.password);
    if (!result.ok || !result.user) {
      res.status(400).json({ error: result.error });
      return;
    }
    const { token, expiresInSeconds } = signAccessToken(result.user);
    issueRefreshCookie(req, res, result.user);
    res.json({ accessToken: token, expiresIn: expiresInSeconds, user: result.user });
  } catch (err) {
    handleRouteError(res, err, 'Unable to claim admin account');
  }
});

authRouter.post('/api/v1/auth/login', authLimiter, async (req: Request, res: Response) => {
  try {
    const body = parseBody(loginSchema, req, res);
    if (!body) return;

    const authResult = await authenticateCredentials(body.username, body.password, body.role);
    if (authResult.adminUnclaimed) {
      res.status(409).json({
        error: 'Admin password has not been set yet. Complete the one-time Admin setup first.',
        code: 'ADMIN_SETUP_REQUIRED',
      });
      return;
    }

    if (!authResult.user) {
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }

    const { token, expiresInSeconds } = signAccessToken(authResult.user);
    issueRefreshCookie(req, res, authResult.user);
    res.json({ accessToken: token, expiresIn: expiresInSeconds, user: authResult.user });
  } catch (err) {
    handleRouteError(res, err, 'Login failed');
  }
});

authRouter.post('/api/v1/auth/register', authLimiter, async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const body = parseBody(registerSchema, req, res);
    if (!body) return;

    const fullName = `${body.firstName} ${body.lastName}`.trim();

    const existing = await db
      .select({ id: users.id, username: users.username, email: users.email })
      .from(users)
      .where(or(eq(users.username, body.username), eq(users.email, body.email)))
      .limit(1);

    if (existing.length > 0) {
      const conflictMsg =
        existing[0].username === body.username
          ? 'That username is already registered.'
          : 'That email address is already registered.';
      res.status(409).json({ error: conflictMsg });
      return;
    }

    const [created] = await db
      .insert(users)
      .values({
        username: body.username,
        email: body.email,
        passwordHash: hashPasswordScrypt(body.password),
        role: 'CUSTOMER',
        fullName,
        phone: body.phone,
        specialty: '',
        location: 'Dhaka',
        status: 'Active',
      })
      .returning();

    const user = toAuthUser(created);
    const { token, expiresInSeconds } = signAccessToken(user);
    issueRefreshCookie(req, res, user);
    res.status(201).json({ accessToken: token, expiresIn: expiresInSeconds, user });
  } catch (err) {
    handleRouteError(res, err, 'Registration failed');
  }
});

authRouter.post('/api/v1/auth/refresh', (req: Request, res: Response) => {
  const origin = req.headers.origin;
  const hasCustomHeader = req.headers['x-requested-with'] === 'XMLHttpRequest';
  if (origin && !isOriginAllowed(origin, req)) {
    res.status(403).json({ error: 'Origin not allowed.' });
    return;
  }
  if (!origin && !hasCustomHeader) {
    res.status(403).json({ error: 'Missing required CSRF verification header.' });
    return;
  }

  const user = rotateRefreshToken(req, res);
  if (!user) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  const { token, expiresInSeconds } = signAccessToken(user);
  res.json({ accessToken: token, expiresIn: expiresInSeconds, user });
});

authRouter.post('/api/v1/auth/session', (req: Request, res: Response) => {
  const origin = req.headers.origin;
  const hasCustomHeader = req.headers['x-requested-with'] === 'XMLHttpRequest';
  if (origin && !isOriginAllowed(origin, req)) {
    res.status(403).json({ error: 'Origin not allowed.' });
    return;
  }
  if (!origin && !hasCustomHeader) {
    res.status(403).json({ error: 'Missing required CSRF verification header.' });
    return;
  }

  const user = rotateRefreshToken(req, res);
  if (!user) {
    res.json({ authenticated: false, accessToken: null, expiresIn: 0, user: null });
    return;
  }
  const { token, expiresInSeconds } = signAccessToken(user);
  res.json({ authenticated: true, accessToken: token, expiresIn: expiresInSeconds, user });
});

authRouter.post('/api/v1/auth/logout', (req: Request, res: Response) => {
  clearRefreshCookie(req, res);
  res.json({ success: true });
});

authRouter.get('/api/v1/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.authUser });
});

authRouter.delete('/api/v1/auth/account', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const authUser = req.authUser!;
    if (authUser.role === 'ADMIN') {
      res.status(403).json({ error: 'Administrator accounts cannot be self-deleted from the portal.' });
      return;
    }

    const userKey = `${authUser.role}:${authUser.id}`;

    await db.transaction(async (tx) => {
      await tx.delete(appointments).where(eq(appointments.customerUserId, authUser.id));
      await tx.delete(pets).where(eq(pets.ownerUserId, authUser.id));
      await tx
        .update(orders)
        .set({ customerId: null, customerName: 'Deleted User', phone: '', location: 'Removed' })
        .where(eq(orders.customerId, authUser.id));
      await tx
        .update(emergencyApplications)
        .set({ customerId: null })
        .where(eq(emergencyApplications.customerId, authUser.id));
      await tx.delete(pushSubscriptions).where(eq(pushSubscriptions.userKey, userKey));
      await tx.delete(users).where(eq(users.id, authUser.id));
    });

    revokeUserRefreshTokens(authUser.id);
    clearRefreshCookie(req, res);
    res.json({ success: true, message: 'Account and associated personal data have been deleted.' });
  } catch (err) {
    handleRouteError(res, err, 'Unable to delete account');
  }
});
