import type { Request, Response } from 'express';
import rateLimit from 'express-rate-limit';

const IS_PROD = process.env.NODE_ENV === 'production';

const configuredOrigins = (process.env.APP_CORS_ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

export function isOriginAllowed(origin: string | undefined, req: Request): boolean {
  if (!origin) return true;
  const cleanOrigin = origin.replace(/\/$/, '');
  const host = req.headers.host;
  if (host && (cleanOrigin === `https://${host}` || cleanOrigin === `http://${host}`)) {
    return true;
  }
  if (!IS_PROD && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(cleanOrigin)) {
    return true;
  }
  return configuredOrigins.includes(cleanOrigin);
}

export function handleRouteError(res: Response, err: unknown, fallback = 'Operation failed'): void {
  console.error(fallback, err);
  const status = (err as Error & { statusCode?: number }).statusCode || 500;
  const message = err instanceof Error ? err.message : fallback;
  res.status(status).json({ error: message, message });
}

export const authLimiter = rateLimit({
  windowMs: 60_000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please wait a moment and try again.' },
});

export const triageLimiter = rateLimit({
  windowMs: 60_000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many triage requests. Please wait a moment and try again.' },
});

export const bookingLimiter = rateLimit({
  windowMs: 60_000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a moment and try again.' },
});
