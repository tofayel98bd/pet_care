import crypto from 'node:crypto';
import { desc, eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  adoptionPets,
  adoptionRequests,
  appointments,
  donations,
  emergencyApplications,
  medicines,
  orders,
  paymentConfig,
  pets,
  products,
  pushSubscriptions,
  treatments,
  users,
} from './schema.ts';

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

let seedPromise: Promise<void> | null = null;
let seededDone = false;

export async function ensureSeeded(): Promise<void> {
  if (seededDone) return;
  if (!seedPromise) {
    seedPromise = runInitialSeed()
      .then(() => {
        seededDone = true;
      })
      .catch((err) => {
        seedPromise = null;
        console.error('Database seed check failed:', err);
        throw new Error('Database initialization failed. Please try again shortly.', {
          cause: err,
        });
      });
  }
  await seedPromise;
}

async function runInitialSeed(): Promise<void> {
  // Ensure new pet health card columns exist on pre-existing PostgreSQL tables
  await db.execute(sql`
    ALTER TABLE pets
      ADD COLUMN IF NOT EXISTS breed text NOT NULL DEFAULT '',
      ADD COLUMN IF NOT EXISTS weight text NOT NULL DEFAULT '',
      ADD COLUMN IF NOT EXISTS medical_notes text NOT NULL DEFAULT '';
  `);

  const existingUsers = await db.select({ id: users.id }).from(users).limit(1);
  if (existingUsers.length > 0) {
    // Sync ADMIN_PASSWORD env var if set and admin currently has no password hash
    const envAdminPw = process.env.ADMIN_PASSWORD?.trim();
    if (envAdminPw && envAdminPw.length >= 6) {
      const [adminRow] = await db
        .select()
        .from(users)
        .where(eq(users.username, 'admin'))
        .limit(1);
      if (adminRow && !adminRow.passwordHash) {
        await db
          .update(users)
          .set({ passwordHash: hashPasswordScrypt(envAdminPw) })
          .where(eq(users.id, adminRow.id));
      }
    }
    return;
  }

  const envAdminPw = process.env.ADMIN_PASSWORD?.trim();
  const adminHash = envAdminPw && envAdminPw.length >= 6 ? hashPasswordScrypt(envAdminPw) : '';

  const insertedUsers = await db
    .insert(users)
    .values([
      {
        username: 'admin',
        email: 'admin@petscare.local',
        passwordHash: adminHash,
        role: 'ADMIN',
        fullName: 'System Admin',
        phone: '01700000000',
        specialty: 'Administration',
        location: 'Dhaka',
        status: 'Active',
      },
      {
        username: 'rupa',
        email: 'rupa@petscare.local',
        passwordHash: hashPasswordScrypt('1234'),
        role: 'DOCTOR',
        fullName: 'Dr. Rupa Rahman',
        phone: '01711111111',
        specialty: 'Dog',
        location: 'Dhaka',
        status: 'Active',
      },
      {
        username: 'emp1',
        email: 'farzana@petscare.local',
        passwordHash: hashPasswordScrypt('pass123'),
        role: 'DOCTOR',
        fullName: 'Dr. Farzana Chowdhury',
        phone: '01911100001',
        specialty: 'Cat',
        location: 'Dhaka',
        status: 'Active',
      },
      {
        username: 'emp2',
        email: 'sabbir.vet@petscare.local',
        passwordHash: hashPasswordScrypt('pass123'),
        role: 'DOCTOR',
        fullName: 'Dr. Sabbir Miah',
        phone: '01911100002',
        specialty: 'Bird',
        location: 'Khulna',
        status: 'Active',
      },
      {
        username: 'emp16',
        email: 'tanzim@petscare.local',
        passwordHash: hashPasswordScrypt('pass123'),
        role: 'EMPLOYEE',
        fullName: 'Tanzim Chowdhury',
        phone: '01911100016',
        specialty: 'Order Operations',
        location: 'Dhaka',
        status: 'Active',
      },
      {
        username: 'rescue1',
        email: 'rescue1@petscare.local',
        passwordHash: hashPasswordScrypt('1234'),
        role: 'RESCUE',
        fullName: 'Rescue One',
        phone: '01722222222',
        specialty: 'Field Rescue',
        location: 'Dhaka',
        status: 'Active',
      },
      {
        username: 'rescue2',
        email: 'rescue2@petscare.local',
        passwordHash: hashPasswordScrypt('pass123'),
        role: 'RESCUE',
        fullName: 'Sabrina Hasan',
        phone: '01611100001',
        specialty: 'Field Rescue',
        location: 'Khulna',
        status: 'Active',
      },
      {
        username: 'rescue3',
        email: 'rescue3@petscare.local',
        passwordHash: hashPasswordScrypt('pass123'),
        role: 'RESCUE',
        fullName: 'Shahadat Saha',
        phone: '01611100003',
        specialty: 'Field Rescue',
        location: 'Rajshahi',
        status: 'Active',
      },
      {
        username: 'customer1',
        email: 'customer@petscare.local',
        passwordHash: hashPasswordScrypt('1234'),
        role: 'CUSTOMER',
        fullName: 'Afroza Ahmed',
        phone: '01733333333',
        specialty: '',
        location: 'Dhaka',
        status: 'Active',
      },
    ])
    .returning();

  const byUsername = new Map(insertedUsers.map((u) => [u.username, u]));
  const docRupa = byUsername.get('rupa')!;
  const docBird = byUsername.get('emp2')!;
  const rescue1 = byUsername.get('rescue1')!;
  const rescue2 = byUsername.get('rescue2')!;
  const rescue3 = byUsername.get('rescue3')!;
  const cust1 = byUsername.get('customer1')!;

  const insertedPets = await db
    .insert(pets)
    .values([
      {
        ownerUserId: cust1.id,
        name: 'Bruno',
        species: 'Dog',
        age: '2 years',
        vaccinationNotes: 'Rabies + DHPPi completed',
        nextVaccineDate: '2026-12-18',
      },
      {
        ownerUserId: cust1.id,
        name: 'Mimi',
        species: 'Cat',
        age: '1 year',
        vaccinationNotes: 'FVRCP booster due soon',
        nextVaccineDate: '2026-12-05',
      },
    ])
    .returning();

  await db.insert(appointments).values([
    {
      customerUserId: cust1.id,
      petId: insertedPets[0]?.id ?? null,
      petName: 'Bruno',
      species: 'Dog',
      doctorId: docRupa.id,
      appointmentDate: '2026-12-04',
      timeSlot: '10:30 AM',
      visitType: 'Vaccination',
      notes: 'Annual rabies booster checkup',
      status: 'Confirmed',
    },
  ]);

  const insertedApps = await db
    .insert(emergencyApplications)
    .values([
      {
        applicantName: 'Puja Hossain',
        phone: '01511100001',
        animalCategory: 'Dog',
        description: 'Injured stray puppy with a paw wound near Dhanmondi Lake',
        location: 'Road 8/A, Dhanmondi',
        area: 'Dhaka',
        imageBase64: '/vet_dog.png',
        assignedRescueId: rescue1.id,
        customerId: cust1.id,
      },
      {
        applicantName: 'Sabbir Chowdhury',
        phone: '01511100002',
        animalCategory: 'Cat',
        description: 'Kitten dehydrated and trapped near market alley',
        location: 'Sector 7, Uttara',
        area: 'Dhaka',
        imageBase64: '',
        assignedRescueId: rescue1.id,
        customerId: cust1.id,
      },
      {
        applicantName: 'Shuvo Ahmed',
        phone: '01511100003',
        animalCategory: 'Bird',
        description: 'Injured pigeon unable to fly found on rooftop',
        location: 'Sonadanga Residential Area',
        area: 'Khulna',
        imageBase64: '',
        assignedRescueId: rescue2.id,
        customerId: null,
      },
      {
        applicantName: 'Sadia Islam',
        phone: '01511100006',
        animalCategory: 'Dog',
        description: 'Stray dog hit by bicycle, limping slightly',
        location: 'Shaheb Bazar Zero Point',
        area: 'Rajshahi',
        imageBase64: '',
        assignedRescueId: rescue3.id,
        customerId: null,
      },
    ])
    .returning();

  await db.insert(treatments).values([
    {
      emergencyAppId: insertedApps[0].id,
      rescueId: rescue1.id,
      doctorId: docRupa.id,
      status: 'Completed',
      medicineAssigned: 'Amoxicillin 250mg, Antiseptic Ointment',
      notes: 'Paw dressed and fully recovered. Ready for adoption.',
    },
    {
      emergencyAppId: insertedApps[1].id,
      rescueId: rescue1.id,
      doctorId: docRupa.id,
      status: 'Under Treatment',
      medicineAssigned: 'Oral Rehydration Saline, Vitamin Drops',
      notes: 'Responding well to fluids and nutrition.',
    },
    {
      emergencyAppId: insertedApps[2].id,
      rescueId: rescue2.id,
      doctorId: docBird.id,
      status: 'Completed',
      medicineAssigned: 'Wing Splint, Antibiotic Drops',
      notes: 'Wing healed cleanly and bird restored to health.',
    },
    {
      emergencyAppId: insertedApps[3].id,
      rescueId: rescue3.id,
      doctorId: null,
      status: 'Rescue Assigned',
      medicineAssigned: '',
      notes: 'Rescue team dispatched to location.',
    },
  ]);

  await db.insert(products).values([
    {
      name: 'Premium Adult Dog Food (3kg)',
      category: 'Food',
      price: 1650,
      quantity: 45,
      imageBase64: '/vet_dog.png',
      description: 'Balanced high-protein nutrition for active adult dogs.',
    },
    {
      name: 'Organic Salmon Cat Kibble (1.5kg)',
      category: 'Food',
      price: 980,
      quantity: 60,
      imageBase64: '',
      description: 'Rich in Omega-3 for healthy coat and digestion.',
    },
    {
      name: 'Veterinary Antiseptic Wound Spray',
      category: 'Medicine',
      price: 420,
      quantity: 80,
      imageBase64: '',
      description: 'Fast-acting gentle disinfectant spray for cuts and scrapes.',
    },
    {
      name: 'Pet Multivitamin & Coat Chews',
      category: 'Medicine',
      price: 750,
      quantity: 50,
      imageBase64: '',
      description: 'Daily immunity and joint support supplement for dogs and cats.',
    },
    {
      name: 'Ergonomic Nylon Leash & Harness Set',
      category: 'Accessory',
      price: 620,
      quantity: 35,
      imageBase64: '',
      description: 'Reflective breathable harness for safe daily walks.',
    },
    {
      name: 'Interactive Feather & Bell Cat Toy',
      category: 'Toys',
      price: 290,
      quantity: 90,
      imageBase64: '',
      description: 'Keeps indoor cats active, curious, and entertained.',
    },
  ]);

  await db.insert(orders).values([
    {
      customerName: 'Afroza Ahmed',
      phone: '01733333333',
      location: 'Dhanmondi, Dhaka',
      itemsJson: JSON.stringify([{ name: 'Premium Adult Dog Food (3kg)', price: 1650, quantity: 1 }]),
      totalAmount: 1650,
      status: 'Pending',
      transactionId: 'TXN_1700000001',
      paymentMethod: 'COD',
      paymentStatus: 'Pending (COD)',
      customerId: cust1.id,
    },
    {
      customerName: 'Tanzim Rahman',
      phone: '01700100003',
      location: 'Gulshan 2, Dhaka',
      itemsJson: JSON.stringify([
        { name: 'Organic Salmon Cat Kibble (1.5kg)', price: 980, quantity: 2 },
        { name: 'Interactive Feather & Bell Cat Toy', price: 290, quantity: 1 },
      ]),
      totalAmount: 2250,
      status: 'Paid',
      transactionId: 'TXN_1700000002',
      paymentMethod: 'SSLCommerz',
      paymentStatus: 'Paid',
      customerId: cust1.id,
    },
  ]);

  const insertedAdoptionPets = await db
    .insert(adoptionPets)
    .values([
      {
        name: 'Milo',
        category: 'Dog',
        description: 'Friendly 8-month-old rescued golden mix, fully vaccinated and playful.',
        imageBase64: '/vet_dog.png',
        status: 'Available',
      },
      {
        name: 'Luna',
        category: 'Cat',
        description:
          'Gentle 1-year-old tabby kitten rescued from Uttara, litter-trained and affectionate.',
        imageBase64: '',
        status: 'Available',
      },
      {
        name: 'Kiwi',
        category: 'Bird',
        description: 'Healthy green budgie recovered after wing care, loves chirping in the morning.',
        imageBase64: '',
        status: 'Available',
      },
    ])
    .returning();

  await db.insert(adoptionRequests).values([
    {
      petId: insertedAdoptionPets[0].id,
      applicantName: 'Nusrat Khan',
      phone: '01811100011',
      email: 'nusrat@example.com',
      reason: 'I have a fenced yard and previously cared for two rescue dogs.',
      status: 'Pending',
    },
  ]);

  await db.insert(donations).values([
    {
      donorName: 'Riya Rahman',
      phone: '01811100006',
      amount: 2500,
      purpose: 'Emergency Rescue Fund',
      transactionId: 'DON_1700000001',
      status: 'Successful',
    },
    {
      donorName: 'Sajid Islam',
      phone: '01811100004',
      amount: 1500,
      purpose: 'Medical Treatment & Vaccines',
      transactionId: 'DON_1700000002',
      status: 'Successful',
    },
    {
      donorName: 'Anika Ahmed',
      phone: '01811100014',
      amount: 1000,
      purpose: 'Shelter Food Supply',
      transactionId: 'DON_1700000003',
      status: 'Successful',
    },
  ]);

  await db.insert(medicines).values([
    { name: 'Amoxicillin 250mg', dosage: 'Twice daily', category: 'Antibiotic' },
    { name: 'Meloxicam Vet Drops', dosage: 'Once daily', category: 'Pain Relief' },
    { name: 'Chlorhexidine Antiseptic Spray', dosage: 'Topical', category: 'Wound Care' },
    { name: 'Oral Rehydration Solution', dosage: 'As needed', category: 'Hydration' },
    { name: 'Multivitamin Pet Syrup', dosage: '5ml daily', category: 'Supplement' },
  ]);

  await db.insert(paymentConfig).values({
    storeId: process.env.SSLCOMMERZ_STORE_ID || 'petscare_sandbox',
    storePassword: process.env.SSLCOMMERZ_STORE_PASSWORD || '',
    isLive: process.env.SSLCOMMERZ_IS_LIVE === 'true',
  });
}

export async function upsertFirebaseUser(uid: string, email: string, fullName: string) {
  try {
    await ensureSeeded();
    const baseUsername = (email.split('@')[0] || 'user')
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '')
      .slice(0, 24);
    const uniqueUsername = `${baseUsername || 'google'}_${uid.slice(0, 6).toLowerCase()}`;

    const result = await db
      .insert(users)
      .values({
        uid,
        username: uniqueUsername,
        email,
        passwordHash: '',
        role: 'CUSTOMER',
        fullName: fullName || email.split('@')[0] || 'Pet Owner',
        phone: '',
        specialty: '',
        location: 'Dhaka',
        status: 'Active',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          fullName: fullName || email.split('@')[0] || 'Pet Owner',
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Failed to upsert Firebase user:', error);
    throw new Error('Could not synchronize user profile.', { cause: error });
  }
}

export async function getAllDoctors() {
  try {
    await ensureSeeded();
    return await db
      .select({
        id: users.id,
        username: users.username,
        fullName: users.fullName,
        specialty: users.specialty,
        phone: users.phone,
        location: users.location,
        status: users.status,
      })
      .from(users)
      .where(eq(users.role, 'DOCTOR'))
      .orderBy(desc(users.id));
  } catch (error) {
    console.error('Failed to query doctors:', error);
    throw new Error('Database query failed.', { cause: error });
  }
}

export {
  db,
  adoptionPets,
  adoptionRequests,
  appointments,
  donations,
  emergencyApplications,
  medicines,
  orders,
  paymentConfig,
  pets,
  products,
  pushSubscriptions,
  treatments,
  users,
};
