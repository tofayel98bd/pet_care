import type { Request, Response } from 'express';
import { z } from 'zod';

export function parseBody<T extends z.ZodTypeAny>(
  schema: T,
  req: Request,
  res: Response,
): z.infer<T> | null {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const message = firstIssue?.message || 'Invalid request payload.';
    res.status(400).json({ error: message, message, issues: result.error.issues });
    return null;
  }
  return result.data;
}

export const adminClaimSchema = z.object({
  password: z.string().min(8, 'Admin password must be at least 8 characters long.'),
});

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username and password are required.'),
  password: z.string().min(1, 'Username and password are required.'),
  role: z.string().trim().optional(),
});

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required.'),
  lastName: z.string().trim().optional().default(''),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Username must be at least 3 characters.')
    .max(40, 'Username is too long.')
    .regex(/^[a-z0-9_.-]+$/, 'Username may only contain letters, numbers, underscores, dots, and hyphens.'),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address.'),
  phone: z.string().trim().max(30).optional().default(''),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export const triageSchema = z.object({
  species: z.string().trim().min(1, 'Please provide the animal species.'),
  age: z.string().trim().max(80).optional(),
  symptoms: z
    .string()
    .trim()
    .min(8, 'Please provide a brief description of symptoms (at least 8 characters).')
    .max(4000),
  duration: z.string().trim().max(120).optional(),
  locationArea: z.string().trim().max(120).optional(),
  imageBase64: z.string().max(6_000_000).optional(),
});

export const pushSubscribeSchema = z.object({
  endpoint: z.string().trim().max(500).optional(),
  topics: z.array(z.string().trim().max(40)).max(8).optional(),
});

export const appointmentCreateSchema = z.object({
  petName: z.string().trim().min(1, 'Pet name is required.').max(100),
  species: z.string().trim().max(50).optional().default('Dog'),
  doctorId: z.union([z.number().int().positive(), z.string().trim()]).optional().nullable(),
  petId: z.union([z.number().int().positive(), z.string().trim()]).optional().nullable(),
  appointmentDate: z.string().trim().min(1, 'Appointment date is required.').max(30),
  timeSlot: z.string().trim().min(1, 'Time slot is required.').max(30),
  visitType: z.string().trim().max(60).optional().default('Checkup'),
  notes: z.string().trim().max(1000).optional().default(''),
});

export const appointmentStatusSchema = z.object({
  status: z.enum(['Scheduled', 'Confirmed', 'Completed', 'Cancelled']),
});

export const emergencySubmitSchema = z.object({
  applicantName: z.string().trim().min(1, 'Your name is required.').max(120),
  phone: z.string().trim().min(6, 'Contact phone is required.').max(30),
  area: z.string().trim().max(80).optional().default('Dhaka'),
  animalCategory: z.string().trim().max(60).optional().default('Other'),
  location: z.string().trim().min(1, 'Location / landmark is required.').max(300),
  description: z.string().trim().min(1, 'Emergency description is required.').max(3000),
  image: z.string().max(6_000_000).optional().default(''),
});

export const trackSchema = z.object({
  id: z.union([z.string().trim(), z.number()]).optional(),
  name: z.string().trim().optional(),
  phone: z.string().trim().optional(),
});

export const checkoutSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.').max(120),
  phone: z.string().trim().min(6, 'Phone number is required.').max(30),
  location: z.string().trim().min(1, 'Delivery address is required.').max(300),
  paymentMethod: z.enum(['COD', 'SSLCommerz']).optional().default('COD'),
  items: z
    .array(
      z.object({
        id: z.coerce.number().int().positive('Invalid product ID in cart.'),
        name: z.string().optional(),
        quantity: z.coerce.number().int().positive('Quantity must be at least 1.'),
      }),
    )
    .min(1, 'Your cart is empty.'),
});

export const adoptionRequestSchema = z.object({
  petId: z.coerce.number().int().positive('Valid pet selection is required.'),
  name: z.string().trim().min(1, 'Name is required.').max(120),
  phone: z.string().trim().min(6, 'Phone number is required.').max(30),
  email: z.string().trim().max(120).optional().default(''),
  reason: z.string().trim().max(2000).optional().default(''),
});

export const donationInitSchema = z.object({
  amount: z.coerce.number().min(50, 'Minimum donation amount is 50 BDT.'),
  name: z.string().trim().max(120).optional().default(''),
  phone: z.string().trim().max(30).optional().default(''),
  purpose: z.string().trim().max(200).optional().default('General Pet Welfare'),
});

export const petCreateSchema = z.object({
  name: z.string().trim().min(1, 'Pet name is required.').max(100),
  species: z.string().trim().max(50).optional().default('Dog'),
  breed: z.string().trim().max(100).optional().default(''),
  age: z.string().trim().max(50).optional().default('1 year'),
  weight: z.string().trim().max(40).optional().default(''),
  vaccinationNotes: z.string().trim().max(1000).optional().default(''),
  medicalNotes: z.string().trim().max(2000).optional().default(''),
  nextVaccineDate: z.string().trim().max(30).optional().default(''),
});

export const petUpdateSchema = z.object({
  breed: z.string().trim().max(100).optional(),
  age: z.string().trim().max(50).optional(),
  weight: z.string().trim().max(40).optional(),
  vaccinationNotes: z.string().trim().max(1000).optional(),
  medicalNotes: z.string().trim().max(2000).optional(),
  nextVaccineDate: z.string().trim().max(30).optional(),
});

export const productCreateSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required.').max(160),
  category: z.string().trim().max(60).optional().default('Food'),
  description: z.string().trim().max(1000).optional().default(''),
  price: z.coerce.number().positive('Price must be greater than 0.'),
  quantity: z.coerce.number().int().min(0).optional().default(0),
  image: z.string().max(6_000_000).optional().default(''),
});

export const productUpdateSchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  category: z.string().trim().max(60).optional(),
  description: z.string().trim().max(1000).optional(),
  price: z.coerce.number().positive('Price must be greater than 0.'),
  quantity: z.coerce.number().int().min(0, 'Stock quantity must be 0 or greater.'),
});
