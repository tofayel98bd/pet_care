import crypto from 'node:crypto';
import { Router } from 'express';
import type { Request, Response } from 'express';
import { and, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import {
  adoptionPets,
  adoptionRequests,
  db,
  donations,
  ensureSeeded,
  orders,
  paymentConfig,
  products,
} from '../../db/repository.ts';
import { requireRole } from '../auth.ts';
import type { AuthenticatedRequest } from '../auth.ts';
import { bookingLimiter, handleRouteError } from '../middleware/security.ts';
import {
  adoptionRequestSchema,
  checkoutSchema,
  donationInitSchema,
  parseBody,
} from '../validation.ts';

export const shopRouter = Router();

// ---------------------------------------------------------------------------
// Shop & Checkout
// ---------------------------------------------------------------------------
shopRouter.get('/api/shop/products', async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const list = await db.select().from(products).orderBy(desc(products.id));
    res.json(list);
  } catch (err) {
    handleRouteError(res, err, 'Unable to load products');
  }
});

shopRouter.post('/api/shop/checkout', bookingLimiter, async (req: AuthenticatedRequest, res: Response) => {
  try {
    await ensureSeeded();
    const body = parseBody(checkoutSchema, req, res);
    if (!body) return;

    const { name: customerName, phone, location, paymentMethod, items: rawItems } = body;
    const itemIds = [...new Set(rawItems.map((i) => i.id))];

    const checkoutResult = await db.transaction(async (tx) => {
      const dbProducts = await tx.select().from(products).where(inArray(products.id, itemIds));
      const productMap = new Map(dbProducts.map((p) => [p.id, p]));

      let verifiedTotal = 0;
      const verifiedLineItems: Array<{ id: number; name: string; price: number; quantity: number }> = [];

      for (const item of rawItems) {
        const prod = productMap.get(item.id);
        if (!prod) {
          return {
            ok: false as const,
            status: 400,
            message: `Product #${item.id} is no longer available.`,
          };
        }
        if (prod.quantity < item.quantity) {
          return {
            ok: false as const,
            status: 409,
            message: `Only ${prod.quantity} units of ${prod.name} remain in stock.`,
          };
        }

        const updatedRows = await tx
          .update(products)
          .set({ quantity: sql`${products.quantity} - ${item.quantity}` })
          .where(and(eq(products.id, prod.id), gte(products.quantity, item.quantity)))
          .returning({ id: products.id });

        if (updatedRows.length === 0) {
          return {
            ok: false as const,
            status: 409,
            message: `Insufficient stock for ${prod.name}. Please try again.`,
          };
        }

        verifiedTotal += prod.price * item.quantity;
        verifiedLineItems.push({
          id: prod.id,
          name: prod.name,
          price: prod.price,
          quantity: item.quantity,
        });
      }

      const txnId = `TXN_${Date.now()}`;
      const [order] = await tx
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

      return { ok: true as const, order, txnId, verifiedTotal };
    });

    if (!checkoutResult.ok) {
      res.status(checkoutResult.status).json({ success: false, message: checkoutResult.message });
      return;
    }

    res.json({
      success: true,
      orderId: checkoutResult.order.id,
      transactionId: checkoutResult.txnId,
      paymentMethod,
      totalAmount: checkoutResult.verifiedTotal,
      status: checkoutResult.order.status,
    });
  } catch (err) {
    handleRouteError(res, err, 'Checkout failed');
  }
});

shopRouter.get('/api/payment/settings', requireRole('ADMIN'), async (_req: Request, res: Response) => {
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

shopRouter.post('/api/payment/settings', requireRole('ADMIN'), async (req: Request, res: Response) => {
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
// Adoption & Donation
// ---------------------------------------------------------------------------
shopRouter.get('/api/adoption/list', async (_req: Request, res: Response) => {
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

shopRouter.post('/api/adoption/request', bookingLimiter, async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const body = parseBody(adoptionRequestSchema, req, res);
    if (!body) return;
    const [created] = await db
      .insert(adoptionRequests)
      .values({
        petId: body.petId,
        applicantName: body.name,
        phone: body.phone,
        email: body.email,
        reason: body.reason,
        status: 'Pending',
      })
      .returning();
    res.json({ success: true, id: created.id });
  } catch (err) {
    handleRouteError(res, err, 'Adoption request failed');
  }
});

shopRouter.post('/api/donation/init', bookingLimiter, async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const body = parseBody(donationInitSchema, req, res);
    if (!body) return;
    const amount = Math.round(body.amount);
    const tranId = `DON_${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const [donation] = await db
      .insert(donations)
      .values({
        donorName: body.name || 'Anonymous Donor',
        phone: body.phone,
        amount,
        purpose: body.purpose || 'General Pet Welfare',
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

shopRouter.get('/api/donation/list', async (_req: Request, res: Response) => {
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
