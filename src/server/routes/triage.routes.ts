import { Router } from 'express';
import type { Request, Response } from 'express';
import { desc, eq } from 'drizzle-orm';
import { db, ensureSeeded, pushSubscriptions } from '../../db/repository.ts';
import type { AuthenticatedRequest } from '../auth.ts';
import { handleRouteError, triageLimiter } from '../middleware/security.ts';
import { runVeterinaryTriage } from '../triage.ts';
import { parseBody, pushSubscribeSchema, triageSchema } from '../validation.ts';

export const triageRouter = Router();

triageRouter.post('/api/v1/triage', triageLimiter, async (req: Request, res: Response) => {
  const body = parseBody(triageSchema, req, res);
  if (!body) return;

  try {
    const assessment = await runVeterinaryTriage({
      species: body.species,
      age: body.age || undefined,
      symptoms: body.symptoms,
      duration: body.duration || undefined,
      locationArea: body.locationArea || undefined,
      imageBase64: body.imageBase64 || undefined,
    });
    res.json({ assessment });
  } catch (err) {
    handleRouteError(res, err, 'Unable to complete AI veterinary triage.');
  }
});

triageRouter.get('/api/v1/realtime/push/status', async (req: AuthenticatedRequest, res: Response) => {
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

triageRouter.post('/api/v1/realtime/push/subscribe', async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const body = parseBody(pushSubscribeSchema, req, res);
    if (!body) return;
    const key = req.authUser ? `${req.authUser.role}:${req.authUser.id}` : 'guest';
    const safeTopics = Array.isArray(body.topics)
      ? body.topics.map((t) => String(t).slice(0, 40)).slice(0, 8)
      : ['emergency-updates', 'order-status'];

    const [created] = await db
      .insert(pushSubscriptions)
      .values({
        userKey: key,
        endpoint: String(body.endpoint || `browser://${key}`).slice(0, 500),
        topicsJson: JSON.stringify(safeTopics),
      })
      .returning();

    res.status(201).json({ subscribed: true, id: created.id, topics: safeTopics });
  } catch (err) {
    handleRouteError(res, err, 'Unable to save alert subscription');
  }
});
