import { Router } from 'express';
import type { Request, Response } from 'express';
import { desc, eq, isNull, or } from 'drizzle-orm';
import { appointments, db, ensureSeeded, getAllDoctors, users } from '../../db/repository.ts';
import { requireAuth } from '../auth.ts';
import type { AuthenticatedRequest } from '../auth.ts';
import { bookingLimiter, handleRouteError } from '../middleware/security.ts';
import { appointmentCreateSchema, appointmentStatusSchema, parseBody } from '../validation.ts';

export const appointmentsRouter = Router();

appointmentsRouter.get('/api/doctors/public', async (_req: Request, res: Response) => {
  try {
    const docs = await getAllDoctors();
    res.json(docs);
  } catch (err) {
    handleRouteError(res, err, 'Unable to load doctors');
  }
});

appointmentsRouter.get('/api/appointments', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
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

appointmentsRouter.post(
  '/api/appointments',
  requireAuth,
  bookingLimiter,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      await ensureSeeded();
      const body = parseBody(appointmentCreateSchema, req, res);
      if (!body) return;

      const doctorId = body.doctorId ? Number.parseInt(String(body.doctorId), 10) : null;
      const petId = body.petId ? Number.parseInt(String(body.petId), 10) : null;

      const [created] = await db
        .insert(appointments)
        .values({
          customerUserId: req.authUser!.id,
          petId: petId && !Number.isNaN(petId) ? petId : null,
          petName: body.petName,
          species: body.species,
          doctorId: doctorId && !Number.isNaN(doctorId) ? doctorId : null,
          appointmentDate: body.appointmentDate,
          timeSlot: body.timeSlot,
          visitType: body.visitType,
          notes: body.notes,
          status: 'Scheduled',
        })
        .returning();

      res.status(201).json(created);
    } catch (err) {
      handleRouteError(res, err, 'Unable to book appointment');
    }
  },
);

appointmentsRouter.patch(
  '/api/appointments/:id/status',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      await ensureSeeded();
      const id = Number.parseInt(req.params.id, 10);
      if (Number.isNaN(id)) {
        res.status(400).json({ error: 'Valid appointment id is required.' });
        return;
      }
      const body = parseBody(appointmentStatusSchema, req, res);
      if (!body) return;
      const status = body.status;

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
