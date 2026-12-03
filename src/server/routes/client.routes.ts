import { Router } from 'express';
import type { Response } from 'express';
import { desc, eq } from 'drizzle-orm';
import {
  db,
  emergencyApplications,
  ensureSeeded,
  orders,
  pets,
  treatments,
} from '../../db/repository.ts';
import { requireAuth } from '../auth.ts';
import type { AuthenticatedRequest } from '../auth.ts';
import { handleRouteError } from '../middleware/security.ts';
import { parseBody, petCreateSchema, petUpdateSchema } from '../validation.ts';

export const clientRouter = Router();

clientRouter.get('/api/client/pets', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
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

clientRouter.post('/api/client/pets', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const body = parseBody(petCreateSchema, req, res);
    if (!body) return;
    const [pet] = await db
      .insert(pets)
      .values({
        ownerUserId: req.authUser!.id,
        name: body.name,
        species: body.species,
        breed: body.breed,
        age: body.age,
        weight: body.weight,
        vaccinationNotes: body.vaccinationNotes,
        medicalNotes: body.medicalNotes,
        nextVaccineDate: body.nextVaccineDate,
      })
      .returning();
    res.status(201).json(pet);
  } catch (err) {
    handleRouteError(res, err, 'Unable to register pet');
  }
});

clientRouter.patch('/api/client/pets/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      res.status(400).json({ error: 'Valid pet ID is required.' });
      return;
    }
    const body = parseBody(petUpdateSchema, req, res);
    if (!body) return;
    const [existing] = await db.select().from(pets).where(eq(pets.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Pet not found.' });
      return;
    }
    if (req.authUser!.role !== 'ADMIN' && existing.ownerUserId !== req.authUser!.id) {
      res.status(403).json({ error: 'Not authorized to update this pet.' });
      return;
    }
    const [updated] = await db
      .update(pets)
      .set({
        breed: body.breed !== undefined ? body.breed : existing.breed,
        age: body.age !== undefined ? body.age : existing.age,
        weight: body.weight !== undefined ? body.weight : existing.weight,
        vaccinationNotes:
          body.vaccinationNotes !== undefined ? body.vaccinationNotes : existing.vaccinationNotes,
        medicalNotes:
          body.medicalNotes !== undefined ? body.medicalNotes : existing.medicalNotes,
        nextVaccineDate:
          body.nextVaccineDate !== undefined ? body.nextVaccineDate : existing.nextVaccineDate,
      })
      .where(eq(pets.id, id))
      .returning();
    res.json(updated);
  } catch (err) {
    handleRouteError(res, err, 'Unable to update pet vaccination schedule');
  }
});

clientRouter.get('/api/client/orders', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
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

clientRouter.get('/api/client/emergencies', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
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
