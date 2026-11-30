import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { and, desc, eq, inArray, isNull, or } from 'drizzle-orm';
import {
  adoptionPets,
  adoptionRequests,
  appointments,
  db,
  donations,
  emergencyApplications,
  ensureSeeded,
  getAllDoctors,
  hashPasswordScrypt,
  medicines,
  orders,
  paymentConfig,
  pets,
  products,
  pushSubscriptions,
  treatments,
  users,
} from './src/db/repository.ts';
import {
  attachAuth,
  authenticateCredentials,
  claimAdminPassword,
  clearRefreshCookie,
  isAdminClaimed,
  issueRefreshCookie,
  requireAuth,
  requireRole,
  rotateRefreshToken,
  signAccessToken,
  toAuthUser,
} from './src/server/auth.ts';
import type { AuthenticatedRequest } from './src/server/auth.ts';
import { runVeterinaryTriage } from './src/server/triage.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || process.env.SERVER_PORT || 3000);
const HOST = '0.0.0.0';
const IS_PROD = process.env.NODE_ENV === 'production';

app.set('trust proxy', 1);

const configuredOrigins = (process.env.APP_CORS_ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

function isOriginAllowed(origin: string | undefined, req: Request): boolean {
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

app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');

  const origin = req.headers.origin;
  if (origin && isOriginAllowed(origin, req)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use((req: Request, res: Response, next: NextFunction) => {
  attachAuth(req as AuthenticatedRequest, res, next).catch(next);
});

const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt < now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    bucket.count += 1;
    next();
  };
}

function handleRouteError(res: Response, err: unknown, fallback = 'Operation failed'): void {
  console.error(fallback, err);
  const status = (err as Error & { statusCode?: number }).statusCode || 500;
  const message = err instanceof Error ? err.message : fallback;
  res.status(status).json({ error: message, message });
}

// ---------------------------------------------------------------------------
// Health
// ---------------------------------------------------------------------------
app.get('/api/v1/health', (_req: Request, res: Response) => {
  res.json({
    status: 'UP',
    service: 'pets-care-system',
    version: '4.0.0',
    aiTriageConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    timestamp: new Date().toISOString(),
  });
});

// ---------------------------------------------------------------------------
// Auth v1 (PostgreSQL + Firebase Google Sign-In + Role Accounts)
// ---------------------------------------------------------------------------
app.get('/api/v1/auth/admin-status', async (_req: Request, res: Response) => {
  try {
    const claimed = await isAdminClaimed();
    res.json({ adminClaimed: claimed });
  } catch (err) {
    handleRouteError(res, err, 'Unable to check admin status');
  }
});

app.post('/api/v1/auth/admin-claim', rateLimit(10, 60_000), async (req: Request, res: Response) => {
  try {
    const { password } = req.body as { password?: string };
    const result = await claimAdminPassword(String(password || ''));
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

app.post('/api/v1/auth/login', rateLimit(25, 60_000), async (req: Request, res: Response) => {
  try {
    const { username = '', password = '', role } = req.body as Record<string, string>;
    const trimmedUsername = String(username).trim();
    const rawPassword = String(password);

    if (!trimmedUsername || !rawPassword) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    const authResult = await authenticateCredentials(trimmedUsername, rawPassword, role);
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

app.post('/api/v1/auth/register', rateLimit(15, 60_000), async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const {
      firstName = '',
      lastName = '',
      username = '',
      email = '',
      phone = '',
      password = '',
    } = req.body as Record<string, string>;

    const cleanUsername = String(username).trim().toLowerCase();
    const cleanEmail = String(email).trim().toLowerCase();
    const fullName = `${String(firstName).trim()} ${String(lastName).trim()}`.trim();

    if (!fullName || !cleanUsername || !cleanEmail || String(password).length < 6) {
      res.status(400).json({
        error: 'Name, username, email, and a password of at least 6 characters are required.',
      });
      return;
    }

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, cleanUsername))
      .limit(1);

    if (existing.length > 0) {
      res.status(409).json({ error: 'That username is already registered.' });
      return;
    }

    const [created] = await db
      .insert(users)
      .values({
        username: cleanUsername,
        email: cleanEmail,
        passwordHash: hashPasswordScrypt(String(password)),
        role: 'CUSTOMER',
        fullName,
        phone: String(phone).trim(),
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

app.post('/api/v1/auth/refresh', (req: Request, res: Response) => {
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

app.post('/api/v1/auth/session', (req: Request, res: Response) => {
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

app.post('/api/v1/auth/logout', (req: Request, res: Response) => {
  clearRefreshCookie(req, res);
  res.json({ success: true });
});

app.get('/api/v1/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.authUser });
});

// ---------------------------------------------------------------------------
// AI Veterinary Triage
// ---------------------------------------------------------------------------
app.post('/api/v1/triage', rateLimit(15, 60_000), async (req: Request, res: Response) => {
  const { species, age, symptoms, duration, locationArea, imageBase64 } = req.body as Record<
    string,
    string
  >;
  const cleanSpecies = String(species || '').trim();
  const cleanSymptoms = String(symptoms || '').trim();
  if (!cleanSpecies || cleanSymptoms.length < 8) {
    res.status(400).json({
      error: 'Please provide the animal species and a brief description of symptoms (at least 8 characters).',
    });
    return;
  }

  try {
    const assessment = await runVeterinaryTriage({
      species: cleanSpecies,
      age: age ? String(age).trim() : undefined,
      symptoms: cleanSymptoms,
      duration: duration ? String(duration).trim() : undefined,
      locationArea: locationArea ? String(locationArea).trim() : undefined,
      imageBase64: imageBase64 ? String(imageBase64) : undefined,
    });
    res.json({ assessment });
  } catch (err) {
    handleRouteError(res, err, 'Unable to complete AI veterinary triage.');
  }
});

// ---------------------------------------------------------------------------
// Push Subscriptions (PostgreSQL)
// ---------------------------------------------------------------------------
app.get('/api/v1/realtime/push/status', async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const key = req.authUser ? `${req.authUser.role}:${req.authUser.id}` : 'guest';
    const subs = await db
      .select()
      .from(pushSubscriptions)
      .where(eq(pushSubscriptions.userKey, key))
      .orderBy(desc(pushSubscriptions.id))
      .limit(1);
    res.json({
      subscribed: subs.length > 0,
      topics: subs[0] ? JSON.parse(subs[0].topicsJson) : [],
    });
  } catch (err) {
    handleRouteError(res, err, 'Unable to check notification status');
  }
});

app.post('/api/v1/realtime/push/subscribe', async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const { endpoint, topics } = req.body as { endpoint?: string; topics?: string[] };
    const key = req.authUser ? `${req.authUser.role}:${req.authUser.id}` : 'guest';
    const safeTopics = Array.isArray(topics)
      ? topics.map((t) => String(t).slice(0, 40)).slice(0, 8)
      : ['emergency-updates', 'order-status'];

    const [created] = await db
      .insert(pushSubscriptions)
      .values({
        userKey: key,
        endpoint: String(endpoint || `browser://${key}`).slice(0, 500),
        topicsJson: JSON.stringify(safeTopics),
      })
      .returning();

    res.status(201).json({ subscribed: true, id: created.id, topics: safeTopics });
  } catch (err) {
    handleRouteError(res, err, 'Unable to save alert subscription');
  }
});

// ---------------------------------------------------------------------------
// Vet Appointments & Public Doctors Directory
// ---------------------------------------------------------------------------
app.get('/api/doctors/public', async (_req: Request, res: Response) => {
  try {
    const docs = await getAllDoctors();
    res.json(docs);
  } catch (err) {
    handleRouteError(res, err, 'Unable to load doctors');
  }
});

app.get('/api/appointments', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const allDocs = await db.select().from(users).where(eq(users.role, 'DOCTOR'));
    const docMap = new Map(allDocs.map((d) => [d.id, d.fullName]));

    let rows;
    if (req.authUser!.role === 'ADMIN') {
      rows = await db.select().from(appointments).orderBy(desc(appointments.id));
    } else if (req.authUser!.role === 'DOCTOR') {
      rows = await db
        .select()
        .from(appointments)
        .where(or(eq(appointments.doctorId, req.authUser!.id), isNull(appointments.doctorId)))
        .orderBy(desc(appointments.id));
    } else {
      rows = await db
        .select()
        .from(appointments)
        .where(eq(appointments.customerUserId, req.authUser!.id))
        .orderBy(desc(appointments.id));
    }

    res.json(
      rows.map((a) => ({
        ...a,
        doctorName: a.doctorId ? docMap.get(a.doctorId) || 'Assigned Veterinarian' : 'Any Available Vet',
      })),
    );
  } catch (err) {
    handleRouteError(res, err, 'Unable to load appointments');
  }
});

app.post('/api/appointments', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const payload = req.body as Record<string, string>;
    const petName = String(payload.petName || '').trim();
    const species = String(payload.species || 'Dog').trim();
    const appointmentDate = String(payload.appointmentDate || '').trim();
    const timeSlot = String(payload.timeSlot || '').trim();
    const visitType = String(payload.visitType || 'Checkup').trim();
    const notes = String(payload.notes || '').trim();
    const doctorId = payload.doctorId ? Number.parseInt(String(payload.doctorId), 10) : null;
    const petId = payload.petId ? Number.parseInt(String(payload.petId), 10) : null;

    if (!petName || !appointmentDate || !timeSlot) {
      res.status(400).json({ error: 'Pet name, date, and time slot are required.' });
      return;
    }

    const [created] = await db
      .insert(appointments)
      .values({
        customerUserId: req.authUser!.id,
        petId: petId && !Number.isNaN(petId) ? petId : null,
        petName,
        species,
        doctorId: doctorId && !Number.isNaN(doctorId) ? doctorId : null,
        appointmentDate,
        timeSlot,
        visitType,
        notes,
        status: 'Scheduled',
      })
      .returning();

    res.status(201).json(created);
  } catch (err) {
    handleRouteError(res, err, 'Unable to book appointment');
  }
});

app.patch(
  '/api/appointments/:id/status',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      await ensureSeeded();
      const id = Number.parseInt(req.params.id, 10);
      const status = String((req.body as { status?: string }).status || '').trim();
      if (Number.isNaN(id) || !status) {
        res.status(400).json({ error: 'Valid appointment id and status are required.' });
        return;
      }

      const [existing] = await db
        .select()
        .from(appointments)
        .where(eq(appointments.id, id))
        .limit(1);
      if (!existing) {
        res.status(404).json({ error: 'Appointment not found.' });
        return;
      }

      const canModify =
        req.authUser!.role === 'ADMIN' ||
        (req.authUser!.role === 'DOCTOR' &&
          (existing.doctorId === req.authUser!.id || existing.doctorId === null)) ||
        (existing.customerUserId === req.authUser!.id && status === 'Cancelled');

      if (!canModify) {
        res.status(403).json({ error: 'Not authorized to update this appointment.' });
        return;
      }

      const [updated] = await db
        .update(appointments)
        .set({
          status,
          doctorId:
            req.authUser!.role === 'DOCTOR' && existing.doctorId === null
              ? req.authUser!.id
              : existing.doctorId,
        })
        .where(eq(appointments.id, id))
        .returning();
      res.json(updated);
    } catch (err) {
      handleRouteError(res, err, 'Unable to update appointment');
    }
  },
);

// ---------------------------------------------------------------------------
// Emergency & Tracking (PostgreSQL)
// ---------------------------------------------------------------------------
app.post('/api/emergency/submit', async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const payload = req.body as Record<string, string>;
    const applicantName = String(payload.applicantName || '').trim();
    const phone = String(payload.phone || '').trim();
    const area = String(payload.area || 'Dhaka').trim();
    const category = String(payload.animalCategory || 'Other').trim();
    const description = String(payload.description || '').trim();
    const location = String(payload.location || '').trim();

    if (!applicantName || !phone || !location || !description) {
      res.status(400).json({
        success: false,
        message: 'Name, phone, location, and emergency description are required.',
      });
      return;
    }

    const rescueUsers = await db.select().from(users).where(eq(users.role, 'RESCUE'));
    let matchedRescues = rescueUsers.filter(
      (r) => r.location.toLowerCase().includes(area.toLowerCase()) && r.status.toLowerCase() === 'active',
    );
    if (matchedRescues.length === 0) {
      matchedRescues = rescueUsers.filter((r) => r.location.toLowerCase().includes(area.toLowerCase()));
    }
    if (matchedRescues.length === 0) {
      matchedRescues = rescueUsers;
    }
    const assignedRescue = matchedRescues[0] || null;

    const [appRecord] = await db
      .insert(emergencyApplications)
      .values({
        applicantName,
        phone,
        animalCategory: category,
        description,
        location,
        area,
        imageBase64: String(payload.image || '').slice(0, 6_000_000),
        assignedRescueId: assignedRescue ? assignedRescue.id : null,
        customerId: req.authUser?.role === 'CUSTOMER' ? req.authUser.id : null,
      })
      .returning();

    await db.insert(treatments).values({
      emergencyAppId: appRecord.id,
      rescueId: assignedRescue ? assignedRescue.id : null,
      doctorId: null,
      status: assignedRescue ? 'Rescue Assigned' : 'Emergency Submitted',
      medicineAssigned: '',
      notes: '',
    });

    const doctorUsers = await db.select().from(users).where(eq(users.role, 'DOCTOR'));
    const matchedDoctors = doctorUsers.filter(
      (d) => d.specialty.toLowerCase() === category.toLowerCase(),
    );
    const assignedDoctor = matchedDoctors[0] || doctorUsers[0] || null;

    res.json({
      success: true,
      message: `Emergency application submitted successfully. App ID: #${appRecord.id}`,
      id: appRecord.id,
      category,
      assignedRescueName: assignedRescue ? assignedRescue.fullName : 'No rescue available',
      assignedRescuePhone: assignedRescue ? assignedRescue.phone : '-',
      assignedRescueLocation: assignedRescue ? assignedRescue.location : '-',
      assignedRescueStatus: assignedRescue ? assignedRescue.status : '-',
      assignedDoctorName: assignedDoctor ? assignedDoctor.fullName : 'No doctor available',
      assignedDoctorSpecialty: assignedDoctor ? assignedDoctor.specialty : '-',
      assignedDoctorPhone: assignedDoctor ? assignedDoctor.phone : '-',
    });
  } catch (err) {
    handleRouteError(res, err, 'Submission failed');
  }
});

app.post('/api/track', async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const { id, name, phone } = req.body as Record<string, string>;
    let appRecord: typeof emergencyApplications.$inferSelect | undefined;

    if (id && String(id).trim() !== '') {
      const parsedId = Number.parseInt(String(id).replace('#', '').trim(), 10);
      if (!Number.isNaN(parsedId)) {
        const rows = await db
          .select()
          .from(emergencyApplications)
          .where(eq(emergencyApplications.id, parsedId))
          .limit(1);
        appRecord = rows[0];
      }
    }

    if (!appRecord && name && phone) {
      const rows = await db
        .select()
        .from(emergencyApplications)
        .where(eq(emergencyApplications.phone, String(phone).trim()))
        .orderBy(desc(emergencyApplications.id));
      appRecord = rows.find(
        (a) => a.applicantName.toLowerCase() === String(name).trim().toLowerCase(),
      );
    }

    if (!appRecord) {
      res.json({ success: false, message: 'No application found with these details.' });
      return;
    }

    const [treatment] = await db
      .select()
      .from(treatments)
      .where(eq(treatments.emergencyAppId, appRecord.id))
      .limit(1);

    const rescue = treatment?.rescueId
      ? (await db.select().from(users).where(eq(users.id, treatment.rescueId)).limit(1))[0]
      : null;
    const doctor = treatment?.doctorId
      ? (await db.select().from(users).where(eq(users.id, treatment.doctorId)).limit(1))[0]
      : null;

    res.json({
      success: true,
      id: appRecord.id,
      applicantName: appRecord.applicantName,
      category: appRecord.animalCategory,
      area: appRecord.area,
      location: appRecord.location,
      image: appRecord.imageBase64 || '',
      status: treatment?.status || 'Emergency Submitted',
      medicine: treatment?.medicineAssigned || '',
      notes: treatment?.notes || '',
      rescueName: rescue ? rescue.fullName : null,
      doctorName: doctor ? doctor.fullName : null,
      updated: (treatment?.lastUpdated || appRecord.applicationDate).toISOString(),
    });
  } catch (err) {
    handleRouteError(res, err, 'Tracking lookup failed');
  }
});

// ---------------------------------------------------------------------------
// Shop & Checkout (Server-Side Price Recalculation + Stock Validation & Decrement)
// ---------------------------------------------------------------------------
app.get('/api/shop/products', async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const list = await db.select().from(products).orderBy(desc(products.id));
    res.json(list);
  } catch (err) {
    handleRouteError(res, err, 'Unable to load products');
  }
});

app.post('/api/shop/checkout', async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const payload = req.body as {
      name?: string;
      phone?: string;
      location?: string;
      paymentMethod?: string;
      items?: Array<{ id?: number; name?: string; quantity?: number }>;
    };
    const customerName = String(payload.name || '').trim();
    const phone = String(payload.phone || '').trim();
    const location = String(payload.location || '').trim();
    const paymentMethod = String(payload.paymentMethod || 'COD');
    const rawItems = Array.isArray(payload.items) ? payload.items : [];

    if (!customerName || !phone || !location) {
      res.status(400).json({ success: false, message: 'Name, phone, and delivery address are required.' });
      return;
    }
    if (rawItems.length === 0) {
      res.status(400).json({ success: false, message: 'Your cart is empty.' });
      return;
    }

    const itemIds = rawItems
      .map((i) => Number(i.id))
      .filter((id) => Number.isInteger(id) && id > 0);
    if (itemIds.length !== rawItems.length) {
      res.status(400).json({ success: false, message: 'Invalid product selection in cart.' });
      return;
    }

    const dbProducts = await db.select().from(products).where(inArray(products.id, itemIds));
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    let verifiedTotal = 0;
    const verifiedLineItems: Array<{ id: number; name: string; price: number; quantity: number }> = [];

    for (const item of rawItems) {
      const prodId = Number(item.id);
      const qty = Number(item.quantity);
      const prod = productMap.get(prodId);
      if (!prod) {
        res.status(400).json({ success: false, message: `Product #${prodId} is no longer available.` });
        return;
      }
      if (!Number.isInteger(qty) || qty <= 0) {
        res.status(400).json({ success: false, message: `Invalid quantity for ${prod.name}.` });
        return;
      }
      if (prod.quantity < qty) {
        res.status(409).json({
          success: false,
          message: `Only ${prod.quantity} units of ${prod.name} remain in stock.`,
        });
        return;
      }
      verifiedTotal += prod.price * qty;
      verifiedLineItems.push({ id: prod.id, name: prod.name, price: prod.price, quantity: qty });
    }

    // Decrement product inventory in PostgreSQL
    for (const line of verifiedLineItems) {
      const prod = productMap.get(line.id)!;
      await db
        .update(products)
        .set({ quantity: prod.quantity - line.quantity })
        .where(eq(products.id, line.id));
    }

    const txnId = `TXN_${Date.now()}`;
    const [order] = await db
      .insert(orders)
      .values({
        customerName,
        phone,
        location,
        itemsJson: JSON.stringify(verifiedLineItems),
        totalAmount: verifiedTotal,
        status: paymentMethod === 'SSLCommerz' ? 'Paid' : 'Pending',
        transactionId: txnId,
        paymentMethod,
        paymentStatus: paymentMethod === 'SSLCommerz' ? 'Paid' : 'Pending (COD)',
        customerId: req.authUser?.role === 'CUSTOMER' ? req.authUser.id : null,
      })
      .returning();

    res.json({
      success: true,
      orderId: order.id,
      transactionId: txnId,
      paymentMethod,
      totalAmount: verifiedTotal,
      status: order.status,
    });
  } catch (err) {
    handleRouteError(res, err, 'Checkout failed');
  }
});

app.get('/api/payment/settings', requireRole('ADMIN'), async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const [cfg] = await db.select().from(paymentConfig).limit(1);
    res.json({
      id: cfg?.id || 1,
      storeId: cfg?.storeId || 'petscare_sandbox',
      hasStorePassword: Boolean(cfg?.storePassword),
      live: Boolean(cfg?.isLive),
      isLive: Boolean(cfg?.isLive),
    });
  } catch (err) {
    handleRouteError(res, err, 'Unable to load payment settings');
  }
});

app.post('/api/payment/settings', requireRole('ADMIN'), async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const body = req.body as Record<string, unknown>;
    const live = Boolean(body.isLive ?? body.live ?? false);
    const [cfg] = await db.select().from(paymentConfig).limit(1);
    if (cfg) {
      await db
        .update(paymentConfig)
        .set({
          storeId: String(body.storeId || cfg.storeId),
          storePassword: body.storePassword ? String(body.storePassword) : cfg.storePassword,
          isLive: live,
        })
        .where(eq(paymentConfig.id, cfg.id));
    } else {
      await db.insert(paymentConfig).values({
        storeId: String(body.storeId || 'petscare_sandbox'),
        storePassword: String(body.storePassword || ''),
        isLive: live,
      });
    }
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to update payment settings');
  }
});

// ---------------------------------------------------------------------------
// Adoption & Donation (PostgreSQL)
// ---------------------------------------------------------------------------
app.get('/api/adoption/list', async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const list = await db
      .select()
      .from(adoptionPets)
      .where(eq(adoptionPets.status, 'Available'))
      .orderBy(desc(adoptionPets.id));

    res.json(
      list.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        desc: p.description,
        status: p.status,
        image: p.imageBase64,
      })),
    );
  } catch (err) {
    handleRouteError(res, err, 'Unable to load adoption list');
  }
});

app.post('/api/adoption/request', async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const payload = req.body as Record<string, string>;
    const petId = Number.parseInt(String(payload.petId), 10);
    if (Number.isNaN(petId) || !payload.name?.trim() || !payload.phone?.trim()) {
      res.status(400).json({ success: false, message: 'Pet selection, name, and phone are required.' });
      return;
    }
    const [created] = await db
      .insert(adoptionRequests)
      .values({
        petId,
        applicantName: payload.name.trim(),
        phone: payload.phone.trim(),
        email: (payload.email || '').trim(),
        reason: (payload.reason || '').trim(),
        status: 'Pending',
      })
      .returning();
    res.json({ success: true, id: created.id });
  } catch (err) {
    handleRouteError(res, err, 'Adoption request failed');
  }
});

app.post('/api/donation/init', async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const payload = req.body as Record<string, string>;
    const amount = Math.round(Number.parseFloat(String(payload.amount || '0')));
    if (Number.isNaN(amount) || amount < 50) {
      res.status(400).json({ success: false, message: 'Minimum donation amount is 50 BDT.' });
      return;
    }
    const tranId = `DON_${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const [donation] = await db
      .insert(donations)
      .values({
        donorName: (payload.name || '').trim() || 'Anonymous Donor',
        phone: (payload.phone || '').trim(),
        amount,
        purpose: (payload.purpose || '').trim() || 'General Pet Welfare',
        transactionId: tranId,
        status: 'Successful',
      })
      .returning();

    res.json({
      success: true,
      donation,
      url: `/thank-you?type=donation&ref=${encodeURIComponent(tranId)}`,
    });
  } catch (err) {
    handleRouteError(res, err, 'Donation failed');
  }
});

app.get('/api/donation/list', async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const list = await db.select().from(donations).orderBy(desc(donations.id));
    res.json(
      list.map((d) => ({
        id: d.id,
        donorName: d.donorName,
        amount: d.amount,
        purpose: d.purpose,
        status: d.status,
        date: d.date.toISOString(),
        transactionId: d.transactionId,
      })),
    );
  } catch (err) {
    handleRouteError(res, err, 'Unable to load donations');
  }
});

// ---------------------------------------------------------------------------
// Doctor & Treatment APIs (Ownership Enforced + PostgreSQL)
// ---------------------------------------------------------------------------
app.get('/api/doctor/cases', requireRole('DOCTOR', 'ADMIN'), async (_req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const allApps = await db
      .select()
      .from(emergencyApplications)
      .orderBy(desc(emergencyApplications.id));
    const allTreatments = await db.select().from(treatments);
    const treatmentByApp = new Map(allTreatments.map((t) => [t.emergencyAppId, t]));

    const result = [];
    for (const appRecord of allApps) {
      const t = treatmentByApp.get(appRecord.id);
      if (t && ['Completed', 'Rejected', 'Moved to Adoption'].includes(t.status)) continue;
      if (t && t.doctorId) continue;
      result.push({
        id: appRecord.id,
        applicant: appRecord.applicantName,
        phone: appRecord.phone,
        category: appRecord.animalCategory,
        desc: appRecord.description,
        location: appRecord.location,
        area: appRecord.area,
        image: appRecord.imageBase64,
        status: t?.status || 'New',
      });
    }
    res.json(result);
  } catch (err) {
    handleRouteError(res, err, 'Unable to load open emergency cases');
  }
});

app.get('/api/doctor/my_patients', requireRole('DOCTOR', 'ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const doctorId =
      req.authUser!.role === 'DOCTOR'
        ? req.authUser!.id
        : Number.parseInt(String(req.query.doctorId || '0'), 10);

    const allTreatments = doctorId
      ? await db
          .select()
          .from(treatments)
          .where(eq(treatments.doctorId, doctorId))
          .orderBy(desc(treatments.id))
      : await db.select().from(treatments).orderBy(desc(treatments.id));

    const allApps = await db.select().from(emergencyApplications);
    const appMap = new Map(allApps.map((a) => [a.id, a]));

    const result = allTreatments
      .filter((t) => t.doctorId !== null)
      .map((t) => {
        const appRecord = appMap.get(t.emergencyAppId);
        if (!appRecord) return null;
        return {
          id: appRecord.id,
          treatmentId: t.id,
          applicant: appRecord.applicantName,
          phone: appRecord.phone,
          category: appRecord.animalCategory,
          desc: appRecord.description,
          location: appRecord.location,
          area: appRecord.area,
          image: appRecord.imageBase64,
          status: t.status,
          medicine: t.medicineAssigned,
          notes: t.notes,
          updated: t.lastUpdated.toISOString(),
        };
      })
      .filter(Boolean);

    res.json(result);
  } catch (err) {
    handleRouteError(res, err, 'Unable to load assigned patients');
  }
});

app.post('/api/doctor/assign_to_me', requireRole('DOCTOR', 'ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const payload = req.body as Record<string, string>;
    const doctorId =
      req.authUser!.role === 'DOCTOR' ? req.authUser!.id : Number.parseInt(payload.doctorId, 10);
    const caseId = Number.parseInt(payload.caseId, 10);
    if (Number.isNaN(caseId) || Number.isNaN(doctorId)) {
      res.status(400).json({ success: false, message: 'Valid caseId is required.' });
      return;
    }

    const [existing] = await db
      .select()
      .from(treatments)
      .where(eq(treatments.emergencyAppId, caseId))
      .limit(1);

    if (existing) {
      await db
        .update(treatments)
        .set({ doctorId, status: 'Under Treatment', lastUpdated: new Date() })
        .where(eq(treatments.id, existing.id));
    } else {
      await db.insert(treatments).values({
        emergencyAppId: caseId,
        doctorId,
        status: 'Under Treatment',
      });
    }
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to assign case');
  }
});

app.post('/api/doctor/save_notes', requireRole('DOCTOR', 'ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const payload = req.body as Record<string, string>;
    const treatmentId = Number.parseInt(payload.treatmentId, 10);
    const [treatment] = await db
      .select()
      .from(treatments)
      .where(eq(treatments.id, treatmentId))
      .limit(1);
    if (!treatment) {
      res.status(404).json({ success: false, message: 'Treatment not found.' });
      return;
    }
    if (req.authUser!.role === 'DOCTOR' && treatment.doctorId && treatment.doctorId !== req.authUser!.id) {
      res.status(403).json({ success: false, message: 'Assigned to another veterinarian.' });
      return;
    }
    await db
      .update(treatments)
      .set({ notes: String(payload.notes || ''), lastUpdated: new Date() })
      .where(eq(treatments.id, treatment.id));
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to save notes');
  }
});

app.post('/api/doctor/request_rescue', requireRole('DOCTOR', 'ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const payload = req.body as Record<string, string>;
    const id = Number.parseInt(payload.id, 10);
    const [appRecord] = await db
      .select()
      .from(emergencyApplications)
      .where(eq(emergencyApplications.id, id))
      .limit(1);
    if (!appRecord) {
      res.status(404).json({ success: false, message: 'Emergency application not found.' });
      return;
    }

    const rescueUsers = await db.select().from(users).where(eq(users.role, 'RESCUE'));
    const appLoc = (appRecord.area || appRecord.location || '').toLowerCase();
    const matched = rescueUsers.find((r) => appLoc && r.location.toLowerCase().includes(appLoc));
    const rescueMember = matched || rescueUsers[0];
    if (!rescueMember) {
      res.status(400).json({ success: false, message: 'No rescue team available.' });
      return;
    }

    await db
      .update(emergencyApplications)
      .set({ assignedRescueId: rescueMember.id })
      .where(eq(emergencyApplications.id, appRecord.id));

    const [treatment] = await db
      .select()
      .from(treatments)
      .where(eq(treatments.emergencyAppId, appRecord.id))
      .limit(1);

    if (treatment) {
      await db
        .update(treatments)
        .set({
          rescueId: rescueMember.id,
          status: 'RescueRequested',
          doctorId: req.authUser!.role === 'DOCTOR' ? req.authUser!.id : treatment.doctorId,
          lastUpdated: new Date(),
        })
        .where(eq(treatments.id, treatment.id));
    } else {
      await db.insert(treatments).values({
        emergencyAppId: appRecord.id,
        rescueId: rescueMember.id,
        doctorId: req.authUser!.role === 'DOCTOR' ? req.authUser!.id : null,
        status: 'RescueRequested',
      });
    }

    res.json({ success: true, message: `Rescue unit (${rescueMember.fullName}) notified.` });
  } catch (err) {
    handleRouteError(res, err, 'Rescue request failed');
  }
});

app.post('/api/treatment/update_status', requireRole('DOCTOR', 'ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const payload = req.body as Record<string, string>;
    const id = Number.parseInt(payload.treatmentId, 10);
    const [treatment] = await db.select().from(treatments).where(eq(treatments.id, id)).limit(1);
    if (!treatment) {
      res.status(404).json({ success: false, message: 'Treatment not found.' });
      return;
    }
    if (req.authUser!.role === 'DOCTOR' && treatment.doctorId && treatment.doctorId !== req.authUser!.id) {
      res.status(403).json({ success: false, message: 'Assigned to another veterinarian.' });
      return;
    }
    await db
      .update(treatments)
      .set({
        status: payload.status || treatment.status,
        notes: payload.notes !== undefined ? String(payload.notes) : treatment.notes,
        lastUpdated: new Date(),
      })
      .where(eq(treatments.id, id));
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to update treatment status');
  }
});

app.post('/api/treatment/assign_medicine', requireRole('DOCTOR', 'ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const payload = req.body as Record<string, string>;
    const id = Number.parseInt(payload.treatmentId, 10);
    const [treatment] = await db.select().from(treatments).where(eq(treatments.id, id)).limit(1);
    if (!treatment) {
      res.status(404).json({ success: false, message: 'Treatment not found.' });
      return;
    }
    if (req.authUser!.role === 'DOCTOR' && treatment.doctorId && treatment.doctorId !== req.authUser!.id) {
      res.status(403).json({ success: false, message: 'Assigned to another veterinarian.' });
      return;
    }
    await db
      .update(treatments)
      .set({
        medicineAssigned: String(payload.medicine || ''),
        notes: payload.notes !== undefined ? String(payload.notes) : treatment.notes,
        doctorId: req.authUser!.role === 'DOCTOR' ? req.authUser!.id : treatment.doctorId,
        status: 'Under Treatment',
        lastUpdated: new Date(),
      })
      .where(eq(treatments.id, id));
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to assign medicine');
  }
});

app.get('/api/medicines/list', async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const list = await db.select().from(medicines);
    res.json(list);
  } catch (err) {
    handleRouteError(res, err, 'Unable to load medicines');
  }
});

// ---------------------------------------------------------------------------
// Rescue Team APIs
// ---------------------------------------------------------------------------
app.get('/api/rescue/:id/missions', requireRole('RESCUE', 'ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const requestedId = Number.parseInt(req.params.id, 10);
    const rescueId = req.authUser!.role === 'RESCUE' ? req.authUser!.id : requestedId;

    const assignedTreatments = await db
      .select()
      .from(treatments)
      .where(eq(treatments.rescueId, rescueId))
      .orderBy(desc(treatments.id));

    const allApps = await db.select().from(emergencyApplications);
    const appMap = new Map(allApps.map((a) => [a.id, a]));

    const missions = assignedTreatments
      .map((t) => {
        const appRecord = appMap.get(t.emergencyAppId);
        if (!appRecord) return null;
        return {
          id: appRecord.id,
          applicant: appRecord.applicantName,
          category: appRecord.animalCategory,
          desc: appRecord.description,
          location: appRecord.location,
          area: appRecord.area,
          phone: appRecord.phone,
          image: appRecord.imageBase64,
          status: t.status,
          updated: t.lastUpdated.toISOString(),
        };
      })
      .filter(Boolean);

    res.json(missions);
  } catch (err) {
    handleRouteError(res, err, 'Unable to load rescue missions');
  }
});

app.post('/api/rescue/complete/:id', requireRole('RESCUE', 'ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const emergencyId = Number.parseInt(req.params.id, 10);
    const [treatment] = await db
      .select()
      .from(treatments)
      .where(eq(treatments.emergencyAppId, emergencyId))
      .limit(1);
    if (!treatment) {
      res.status(404).json({ success: false, message: 'Mission not found.' });
      return;
    }
    if (req.authUser!.role === 'RESCUE' && treatment.rescueId !== req.authUser!.id) {
      res.status(403).json({ success: false, message: 'Mission is assigned to another rescue unit.' });
      return;
    }

    const [appRecord] = await db
      .select()
      .from(emergencyApplications)
      .where(eq(emergencyApplications.id, emergencyId))
      .limit(1);

    const doctorUsers = await db.select().from(users).where(eq(users.role, 'DOCTOR'));
    const assignedDoctor =
      (appRecord &&
        doctorUsers.find(
          (d) => d.specialty.toLowerCase() === appRecord.animalCategory.toLowerCase(),
        )) ||
      doctorUsers[0] ||
      null;

    await db
      .update(treatments)
      .set({
        doctorId: assignedDoctor ? assignedDoctor.id : treatment.doctorId,
        status: 'Awaiting Doctor',
        lastUpdated: new Date(),
      })
      .where(eq(treatments.id, treatment.id));

    res.json({
      success: true,
      message: assignedDoctor
        ? `Mission completed. ${assignedDoctor.fullName} has been notified.`
        : 'Mission completed. Doctor will be assigned shortly.',
    });
  } catch (err) {
    handleRouteError(res, err, 'Unable to complete mission');
  }
});

// ---------------------------------------------------------------------------
// Admin APIs (PostgreSQL + Product Edit + Incident Photos)
// ---------------------------------------------------------------------------
app.get('/api/admin/stats', requireRole('ADMIN'), async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const [allUsers, allTreatments, allDonations, allOrders] = await Promise.all([
      db.select({ role: users.role }).from(users),
      db.select({ status: treatments.status }).from(treatments),
      db.select({ amount: donations.amount, status: donations.status }).from(donations),
      db.select({ id: orders.id }).from(orders),
    ]);

    const totalDonation = allDonations
      .filter((d) => d.status.toLowerCase() === 'successful')
      .reduce((sum, d) => sum + d.amount, 0);

    res.json({
      users: allUsers.filter((u) => u.role === 'CUSTOMER').length,
      doctors: allUsers.filter((u) => u.role === 'DOCTOR').length,
      rescuers: allUsers.filter((u) => u.role === 'RESCUE').length,
      recovered: allTreatments.filter((t) =>
        ['completed', 'moved to adoption'].includes(t.status.toLowerCase()),
      ).length,
      donations: totalDonation,
      orders: allOrders.length,
      activeEmergencies: allTreatments.filter(
        (t) => !['completed', 'moved to adoption', 'rejected'].includes(t.status.toLowerCase()),
      ).length,
    });
  } catch (err) {
    handleRouteError(res, err, 'Unable to load stats');
  }
});

app.get('/api/admin/orders', requireRole('ADMIN'), async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const list = await db.select().from(orders).orderBy(desc(orders.id));
    res.json(list);
  } catch (err) {
    handleRouteError(res, err, 'Unable to load orders');
  }
});

app.post('/api/admin/update_order', requireRole('ADMIN', 'EMPLOYEE'), async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const payload = req.body as Record<string, string>;
    const id = Number.parseInt(payload.orderId, 10);
    const updated = await db
      .update(orders)
      .set({ status: payload.status || 'Pending' })
      .where(eq(orders.id, id))
      .returning();
    if (updated.length === 0) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to update order');
  }
});

app.post('/api/admin/orders/:id/approve', requireRole('ADMIN', 'EMPLOYEE'), async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const id = Number.parseInt(req.params.id, 10);
    const updated = await db
      .update(orders)
      .set({ status: 'Out for Delivery' })
      .where(eq(orders.id, id))
      .returning();
    if (updated.length === 0) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to approve order');
  }
});

app.post('/api/admin/orders/:id/reject', requireRole('ADMIN', 'EMPLOYEE'), async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const id = Number.parseInt(req.params.id, 10);
    const updated = await db
      .update(orders)
      .set({ status: 'Rejected' })
      .where(eq(orders.id, id))
      .returning();
    if (updated.length === 0) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to reject order');
  }
});

app.get('/api/admin/applications', requireRole('ADMIN'), async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const list = await db
      .select()
      .from(emergencyApplications)
      .orderBy(desc(emergencyApplications.id));
    res.json(list);
  } catch (err) {
    handleRouteError(res, err, 'Unable to load emergency applications');
  }
});

app.get('/api/admin/doctor', requireRole('ADMIN'), async (_req: Request, res: Response) => {
  try {
    const docs = await getAllDoctors();
    res.json(docs);
  } catch (err) {
    handleRouteError(res, err, 'Unable to load doctors');
  }
});

app.post('/api/admin/doctor', requireRole('ADMIN'), async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const payload = req.body as Record<string, string>;
    const name = String(payload.name || '').trim();
    const username = String(payload.username || '').trim().toLowerCase();
    const password = String(payload.password || '');
    if (!name || !username || password.length < 4) {
      res.status(400).json({ success: false, message: 'Name, username, and password are required.' });
      return;
    }
    await db.insert(users).values({
      username,
      email: `${username}@petscare.local`,
      passwordHash: hashPasswordScrypt(password),
      role: 'DOCTOR',
      fullName: name.startsWith('Dr.') ? name : `Dr. ${name}`,
      specialty: payload.specialty || 'General Vet',
      phone: payload.phone || '',
      location: payload.location || 'Dhaka',
      status: 'Active',
    });
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to add doctor (username may already exist)');
  }
});

app.post('/api/admin/delete_doctor', requireRole('ADMIN'), async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const id = Number.parseInt(String((req.body as Record<string, string>).id), 10);
    await db.update(treatments).set({ doctorId: null }).where(eq(treatments.doctorId, id));
    await db.update(appointments).set({ doctorId: null }).where(eq(appointments.doctorId, id));
    await db.delete(users).where(and(eq(users.id, id), eq(users.role, 'DOCTOR')));
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to delete doctor');
  }
});

app.get('/api/admin/rescue_list', requireRole('ADMIN'), async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const list = await db
      .select({
        id: users.id,
        username: users.username,
        fullName: users.fullName,
        phone: users.phone,
        location: users.location,
        status: users.status,
      })
      .from(users)
      .where(eq(users.role, 'RESCUE'))
      .orderBy(desc(users.id));
    res.json(list);
  } catch (err) {
    handleRouteError(res, err, 'Unable to load rescue list');
  }
});

app.post('/api/admin/add_rescue', requireRole('ADMIN'), async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const payload = req.body as Record<string, string>;
    const name = String(payload.name || '').trim();
    const username = String(payload.username || '').trim().toLowerCase();
    const password = String(payload.password || '');
    if (!name || !username || password.length < 4) {
      res.status(400).json({ success: false, message: 'Name, username, and password are required.' });
      return;
    }
    await db.insert(users).values({
      username,
      email: `${username}@petscare.local`,
      passwordHash: hashPasswordScrypt(password),
      role: 'RESCUE',
      fullName: name,
      specialty: 'Field Rescue',
      phone: payload.phone || '',
      location: payload.location || 'Dhaka',
      status: 'Active',
    });
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to add rescue unit');
  }
});

app.post('/api/admin/delete_rescue', requireRole('ADMIN'), async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const id = Number.parseInt(String((req.body as Record<string, string>).id), 10);
    await db
      .update(emergencyApplications)
      .set({ assignedRescueId: null })
      .where(eq(emergencyApplications.assignedRescueId, id));
    await db.update(treatments).set({ rescueId: null }).where(eq(treatments.rescueId, id));
    await db.delete(users).where(and(eq(users.id, id), eq(users.role, 'RESCUE')));
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to delete rescue unit');
  }
});

app.post('/api/admin/add_product', requireRole('ADMIN'), async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const payload = req.body as Record<string, unknown>;
    const name = String(payload.name || '').trim();
    const price = Math.round(Number.parseFloat(String(payload.price || '0')));
    const quantity = Number.parseInt(String(payload.quantity || '0'), 10);
    if (!name || Number.isNaN(price) || price <= 0) {
      res.status(400).json({ success: false, message: 'Valid product name and positive price are required.' });
      return;
    }
    await db.insert(products).values({
      name,
      category: String(payload.category || 'Food'),
      description: String(payload.description || ''),
      price,
      quantity: Number.isNaN(quantity) || quantity < 0 ? 0 : quantity,
      imageBase64: String(payload.image || ''),
    });
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to add product');
  }
});

app.patch('/api/admin/products/:id', requireRole('ADMIN'), async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const id = Number.parseInt(req.params.id, 10);
    const payload = req.body as Record<string, unknown>;
    const price = Math.round(Number.parseFloat(String(payload.price || '0')));
    const quantity = Number.parseInt(String(payload.quantity || '0'), 10);
    if (Number.isNaN(id) || Number.isNaN(price) || price <= 0 || Number.isNaN(quantity) || quantity < 0) {
      res.status(400).json({ error: 'Valid price (>0) and stock quantity (>=0) are required.' });
      return;
    }
    const [updated] = await db
      .update(products)
      .set({
        name: payload.name ? String(payload.name).trim() : undefined,
        category: payload.category ? String(payload.category) : undefined,
        description: payload.description !== undefined ? String(payload.description) : undefined,
        price,
        quantity,
      })
      .where(eq(products.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ success: true, product: updated });
  } catch (err) {
    handleRouteError(res, err, 'Unable to update product');
  }
});

app.post('/api/admin/delete_product', requireRole('ADMIN'), async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const id = Number.parseInt(String((req.body as Record<string, string>).id), 10);
    await db.delete(products).where(eq(products.id, id));
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to delete product');
  }
});

app.get('/api/admin/treatments/list', requireRole('ADMIN'), async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const [allTreatments, allApps, allDocs] = await Promise.all([
      db.select().from(treatments).orderBy(desc(treatments.id)),
      db.select().from(emergencyApplications),
      db.select().from(users).where(eq(users.role, 'DOCTOR')),
    ]);
    const appMap = new Map(allApps.map((a) => [a.id, a]));
    const docMap = new Map(allDocs.map((d) => [d.id, d.fullName]));

    res.json(
      allTreatments.map((t) => {
        const appRecord = appMap.get(t.emergencyAppId);
        return {
          id: t.id,
          appId: t.emergencyAppId,
          applicant: appRecord?.applicantName || 'Unknown',
          animal: appRecord?.animalCategory || 'Unknown',
          description: appRecord?.description || '',
          location: appRecord ? `${appRecord.area} · ${appRecord.location}` : '',
          image: appRecord?.imageBase64 || '',
          doctor: t.doctorId ? docMap.get(t.doctorId) || 'Assigned' : 'Unassigned',
          status: t.status,
          updated: t.lastUpdated.toISOString(),
        };
      }),
    );
  } catch (err) {
    handleRouteError(res, err, 'Unable to load treatments');
  }
});

app.get('/api/admin/adoption/requests', requireRole('ADMIN'), async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const [reqs, allPets] = await Promise.all([
      db.select().from(adoptionRequests).orderBy(desc(adoptionRequests.id)),
      db.select().from(adoptionPets),
    ]);
    const petMap = new Map(allPets.map((p) => [p.id, p.name]));

    res.json(
      reqs.map((r) => ({
        id: r.id,
        petName: petMap.get(r.petId) || 'Unknown Pet',
        applicant: r.applicantName,
        phone: r.phone,
        email: r.email,
        reason: r.reason,
        status: r.status,
      })),
    );
  } catch (err) {
    handleRouteError(res, err, 'Unable to load adoption requests');
  }
});

app.post('/api/admin/adoption/decide', requireRole('ADMIN'), async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const payload = req.body as Record<string, string>;
    const id = Number.parseInt(payload.requestId, 10);
    const status = payload.status || 'Pending';

    const [updated] = await db
      .update(adoptionRequests)
      .set({ status })
      .where(eq(adoptionRequests.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ success: false, message: 'Adoption request not found' });
      return;
    }

    if (status.toLowerCase() === 'approved') {
      await db
        .update(adoptionPets)
        .set({ status: 'Adopted' })
        .where(eq(adoptionPets.id, updated.petId));
    }
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to update adoption request');
  }
});

app.post('/api/admin/adoption/move', requireRole('ADMIN'), async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const payload = req.body as Record<string, string>;
    const treatmentId = Number.parseInt(payload.treatmentId, 10);
    const [treatment] = await db
      .select()
      .from(treatments)
      .where(eq(treatments.id, treatmentId))
      .limit(1);
    if (!treatment) {
      res.status(404).json({ success: false, message: 'Treatment not found' });
      return;
    }
    const [appRecord] = await db
      .select()
      .from(emergencyApplications)
      .where(eq(emergencyApplications.id, treatment.emergencyAppId))
      .limit(1);
    if (!appRecord) {
      res.status(404).json({ success: false, message: 'Emergency application not found' });
      return;
    }

    await db.insert(adoptionPets).values({
      name: `${appRecord.animalCategory} #${appRecord.id}`,
      category: appRecord.animalCategory,
      description: `Recovered from: ${appRecord.description}`,
      imageBase64: appRecord.imageBase64 || '',
      status: 'Available',
    });
    await db
      .update(treatments)
      .set({ status: 'Moved to Adoption', lastUpdated: new Date() })
      .where(eq(treatments.id, treatment.id));

    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to move pet to adoption');
  }
});

// ---------------------------------------------------------------------------
// Employee & Customer Scoped APIs
// ---------------------------------------------------------------------------
app.get('/api/employee/orders/list', requireRole('EMPLOYEE', 'ADMIN'), async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const list = await db.select().from(orders).orderBy(desc(orders.id));
    res.json(list);
  } catch (err) {
    handleRouteError(res, err, 'Unable to load orders');
  }
});

app.post('/api/employee/orders/update_status', requireRole('EMPLOYEE', 'ADMIN'), async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const payload = req.body as Record<string, string>;
    const id = Number.parseInt(payload.orderId, 10);
    const updated = await db
      .update(orders)
      .set({ status: payload.status || 'Pending' })
      .where(eq(orders.id, id))
      .returning();
    if (updated.length === 0) {
      res.status(404).json({ success: false });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to update order status');
  }
});

app.get('/api/client/pets', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const list =
      req.authUser!.role === 'ADMIN'
        ? await db.select().from(pets).orderBy(desc(pets.id))
        : await db
            .select()
            .from(pets)
            .where(eq(pets.ownerUserId, req.authUser!.id))
            .orderBy(desc(pets.id));
    res.json(list);
  } catch (err) {
    handleRouteError(res, err, 'Unable to load pets');
  }
});

app.post('/api/client/pets', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const payload = req.body as Record<string, string>;
    const name = String(payload.name || '').trim();
    if (!name) {
      res.status(400).json({ error: 'Pet name is required.' });
      return;
    }
    const [pet] = await db
      .insert(pets)
      .values({
        ownerUserId: req.authUser!.id,
        name,
        species: String(payload.species || 'Dog'),
        age: String(payload.age || '1 year'),
        vaccinationNotes: String(payload.vaccinationNotes || ''),
        nextVaccineDate: String(payload.nextVaccineDate || ''),
      })
      .returning();
    res.status(201).json(pet);
  } catch (err) {
    handleRouteError(res, err, 'Unable to register pet');
  }
});

app.patch('/api/client/pets/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const id = Number.parseInt(req.params.id, 10);
    const [existing] = await db.select().from(pets).where(eq(pets.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Pet not found.' });
      return;
    }
    if (req.authUser!.role !== 'ADMIN' && existing.ownerUserId !== req.authUser!.id) {
      res.status(403).json({ error: 'Not authorized to update this pet.' });
      return;
    }
    const payload = req.body as Record<string, string>;
    const [updated] = await db
      .update(pets)
      .set({
        vaccinationNotes:
          payload.vaccinationNotes !== undefined
            ? String(payload.vaccinationNotes)
            : existing.vaccinationNotes,
        nextVaccineDate:
          payload.nextVaccineDate !== undefined
            ? String(payload.nextVaccineDate)
            : existing.nextVaccineDate,
      })
      .where(eq(pets.id, id))
      .returning();
    res.json(updated);
  } catch (err) {
    handleRouteError(res, err, 'Unable to update pet vaccination schedule');
  }
});

app.get('/api/client/orders', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const list =
      req.authUser!.role === 'ADMIN'
        ? await db.select().from(orders).orderBy(desc(orders.id))
        : await db
            .select()
            .from(orders)
            .where(eq(orders.customerId, req.authUser!.id))
            .orderBy(desc(orders.id));

    res.json(
      list.map((o) => ({
        ...o,
        date: o.orderDate.toISOString(),
        total: o.totalAmount,
      })),
    );
  } catch (err) {
    handleRouteError(res, err, 'Unable to load customer orders');
  }
});

app.get('/api/client/emergencies', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const apps =
      req.authUser!.role === 'ADMIN'
        ? await db.select().from(emergencyApplications).orderBy(desc(emergencyApplications.id))
        : await db
            .select()
            .from(emergencyApplications)
            .where(eq(emergencyApplications.customerId, req.authUser!.id))
            .orderBy(desc(emergencyApplications.id));

    const allTreatments = await db.select().from(treatments);
    const tMap = new Map(allTreatments.map((t) => [t.emergencyAppId, t]));

    res.json(
      apps.map((a) => {
        const t = tMap.get(a.id);
        return {
          id: a.id,
          category: a.animalCategory,
          area: a.area,
          location: a.location,
          description: a.description,
          status: t?.status || 'Emergency Submitted',
          updated: (t?.lastUpdated || a.applicationDate).toISOString(),
        };
      }),
    );
  } catch (err) {
    handleRouteError(res, err, 'Unable to load emergency cases');
  }
});

app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API route not found' });
});

// ---------------------------------------------------------------------------
// Frontend Delivery: Vite Middleware (Dev) or Built /dist Static SPA (Prod)
// ---------------------------------------------------------------------------
async function startServer() {
  if (!IS_PROD) {
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) { return url; }
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir, { index: false }));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      app.get('/', (_req: Request, res: Response) => {
        res.json({
          service: 'pets-care-system-api',
          status: 'UP',
          health: '/api/v1/health',
        });
      });
    }
  }

  app.listen(PORT, HOST, () => {
    console.log(
      `Pets Care Hospital running at http://${HOST}:${PORT} (${IS_PROD ? 'production' : 'development'})`,
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
