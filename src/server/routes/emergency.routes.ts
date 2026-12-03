import { Router } from 'express';
import type { Request, Response } from 'express';
import { desc, eq } from 'drizzle-orm';
import {
  db,
  emergencyApplications,
  ensureSeeded,
  medicines,
  treatments,
  users,
} from '../../db/repository.ts';
import { requireRole } from '../auth.ts';
import type { AuthenticatedRequest } from '../auth.ts';
import { bookingLimiter, handleRouteError } from '../middleware/security.ts';
import { emergencySubmitSchema, parseBody } from '../validation.ts';

export const emergencyRouter = Router();

// ---------------------------------------------------------------------------
// Emergency & Tracking
// ---------------------------------------------------------------------------
emergencyRouter.post('/api/emergency/submit', bookingLimiter, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const body = parseBody(emergencySubmitSchema, req, res);
    if (!body) return;

    const {
      applicantName,
      phone,
      area,
      animalCategory: category,
      description,
      location,
      image,
    } = body;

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
        imageBase64: image.slice(0, 6_000_000),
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

emergencyRouter.post('/api/track', async (req: Request, res: Response) => {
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
// Doctor & Treatment APIs
// ---------------------------------------------------------------------------
emergencyRouter.get('/api/doctor/cases', requireRole('DOCTOR', 'ADMIN'), async (_req: AuthenticatedRequest, res: Response) => {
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

emergencyRouter.get('/api/doctor/my_patients', requireRole('DOCTOR', 'ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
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

emergencyRouter.post('/api/doctor/assign_to_me', requireRole('DOCTOR', 'ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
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

emergencyRouter.post('/api/doctor/save_notes', requireRole('DOCTOR', 'ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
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

emergencyRouter.post('/api/doctor/request_rescue', requireRole('DOCTOR', 'ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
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

emergencyRouter.post('/api/treatment/update_status', requireRole('DOCTOR', 'ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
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

emergencyRouter.post('/api/treatment/assign_medicine', requireRole('DOCTOR', 'ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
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

emergencyRouter.get('/api/medicines/list', async (_req: Request, res: Response) => {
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
emergencyRouter.get('/api/rescue/:id/missions', requireRole('RESCUE', 'ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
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

emergencyRouter.post('/api/rescue/complete/:id', requireRole('RESCUE', 'ADMIN'), async (req: AuthenticatedRequest, res: Response) => {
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
