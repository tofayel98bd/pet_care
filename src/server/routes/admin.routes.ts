import { Router } from 'express';
import type { Request, Response } from 'express';
import { and, desc, eq } from 'drizzle-orm';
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
  orders,
  products,
  treatments,
  users,
} from '../../db/repository.ts';
import { requireRole } from '../auth.ts';
import { handleRouteError } from '../middleware/security.ts';
import { parseBody, productCreateSchema, productUpdateSchema } from '../validation.ts';

export const adminRouter = Router();

adminRouter.get('/api/admin/stats', requireRole('ADMIN'), async (_req: Request, res: Response) => {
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

adminRouter.get('/api/admin/orders', requireRole('ADMIN'), async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const list = await db.select().from(orders).orderBy(desc(orders.id));
    res.json(list);
  } catch (err) {
    handleRouteError(res, err, 'Unable to load orders');
  }
});

adminRouter.post('/api/admin/update_order', requireRole('ADMIN', 'EMPLOYEE'), async (req: Request, res: Response) => {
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

adminRouter.post('/api/admin/orders/:id/approve', requireRole('ADMIN', 'EMPLOYEE'), async (req: Request, res: Response) => {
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

adminRouter.post('/api/admin/orders/:id/reject', requireRole('ADMIN', 'EMPLOYEE'), async (req: Request, res: Response) => {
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

adminRouter.get('/api/admin/applications', requireRole('ADMIN'), async (_req: Request, res: Response) => {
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

adminRouter.get('/api/admin/doctor', requireRole('ADMIN'), async (_req: Request, res: Response) => {
  try {
    const docs = await getAllDoctors();
    res.json(docs);
  } catch (err) {
    handleRouteError(res, err, 'Unable to load doctors');
  }
});

adminRouter.post('/api/admin/doctor', requireRole('ADMIN'), async (req: Request, res: Response) => {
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

adminRouter.post('/api/admin/delete_doctor', requireRole('ADMIN'), async (req: Request, res: Response) => {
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

adminRouter.get('/api/admin/rescue_list', requireRole('ADMIN'), async (_req: Request, res: Response) => {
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

adminRouter.post('/api/admin/add_rescue', requireRole('ADMIN'), async (req: Request, res: Response) => {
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

adminRouter.post('/api/admin/delete_rescue', requireRole('ADMIN'), async (req: Request, res: Response) => {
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

adminRouter.post('/api/admin/add_product', requireRole('ADMIN'), async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const body = parseBody(productCreateSchema, req, res);
    if (!body) return;
    await db.insert(products).values({
      name: body.name,
      category: body.category,
      description: body.description,
      price: Math.round(body.price),
      quantity: body.quantity,
      imageBase64: body.image,
    });
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to add product');
  }
});

adminRouter.patch('/api/admin/products/:id', requireRole('ADMIN'), async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const id = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      res.status(400).json({ error: 'Valid product ID is required.' });
      return;
    }
    const body = parseBody(productUpdateSchema, req, res);
    if (!body) return;
    const [updated] = await db
      .update(products)
      .set({
        name: body.name,
        category: body.category,
        description: body.description,
        price: Math.round(body.price),
        quantity: body.quantity,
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

adminRouter.post('/api/admin/delete_product', requireRole('ADMIN'), async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const id = Number.parseInt(String((req.body as Record<string, string>).id), 10);
    await db.delete(products).where(eq(products.id, id));
    res.json({ success: true });
  } catch (err) {
    handleRouteError(res, err, 'Unable to delete product');
  }
});

adminRouter.get('/api/admin/treatments/list', requireRole('ADMIN'), async (_req: Request, res: Response) => {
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

adminRouter.get('/api/admin/adoption/requests', requireRole('ADMIN'), async (_req: Request, res: Response) => {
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

adminRouter.post('/api/admin/adoption/decide', requireRole('ADMIN'), async (req: Request, res: Response) => {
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

adminRouter.post('/api/admin/adoption/move', requireRole('ADMIN'), async (req: Request, res: Response) => {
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
// Employee Order Operations
// ---------------------------------------------------------------------------
adminRouter.get('/api/employee/orders/list', requireRole('EMPLOYEE', 'ADMIN'), async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const list = await db.select().from(orders).orderBy(desc(orders.id));
    res.json(list);
  } catch (err) {
    handleRouteError(res, err, 'Unable to load orders');
  }
});

adminRouter.post('/api/employee/orders/update_status', requireRole('EMPLOYEE', 'ADMIN'), async (req: Request, res: Response) => {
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
