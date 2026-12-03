import { relations } from 'drizzle-orm';
import { boolean, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(),
  username: text('username').notNull().unique(),
  email: text('email').notNull().default(''),
  passwordHash: text('password_hash').notNull().default(''),
  role: text('role').notNull().default('CUSTOMER'), // ADMIN | DOCTOR | RESCUE | EMPLOYEE | CUSTOMER
  fullName: text('full_name').notNull(),
  phone: text('phone').notNull().default(''),
  specialty: text('specialty').notNull().default(''),
  location: text('location').notNull().default('Dhaka'),
  status: text('status').notNull().default('Active'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const pets = pgTable('pets', {
  id: serial('id').primaryKey(),
  ownerUserId: integer('owner_user_id').references(() => users.id),
  name: text('name').notNull(),
  species: text('species').notNull().default('Dog'),
  breed: text('breed').notNull().default(''),
  age: text('age').notNull().default('1 year'),
  weight: text('weight').notNull().default(''),
  vaccinationNotes: text('vaccination_notes').notNull().default(''),
  medicalNotes: text('medical_notes').notNull().default(''),
  nextVaccineDate: text('next_vaccine_date').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const appointments = pgTable('appointments', {
  id: serial('id').primaryKey(),
  customerUserId: integer('customer_user_id')
    .references(() => users.id)
    .notNull(),
  petId: integer('pet_id').references(() => pets.id),
  petName: text('pet_name').notNull(),
  species: text('species').notNull().default('Dog'),
  doctorId: integer('doctor_id').references(() => users.id),
  appointmentDate: text('appointment_date').notNull(),
  timeSlot: text('time_slot').notNull(),
  visitType: text('visit_type').notNull().default('Checkup'),
  notes: text('notes').notNull().default(''),
  status: text('status').notNull().default('Scheduled'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const emergencyApplications = pgTable('emergency_applications', {
  id: serial('id').primaryKey(),
  applicantName: text('applicant_name').notNull(),
  phone: text('phone').notNull(),
  animalCategory: text('animal_category').notNull(),
  description: text('description').notNull(),
  location: text('location').notNull(),
  area: text('area').notNull().default('Dhaka'),
  imageBase64: text('image_base64').notNull().default(''),
  assignedRescueId: integer('assigned_rescue_id'),
  customerId: integer('customer_id'),
  applicationDate: timestamp('application_date').defaultNow().notNull(),
});

export const treatments = pgTable('treatments', {
  id: serial('id').primaryKey(),
  emergencyAppId: integer('emergency_app_id')
    .references(() => emergencyApplications.id)
    .notNull(),
  rescueId: integer('rescue_id'),
  doctorId: integer('doctor_id'),
  status: text('status').notNull().default('Emergency Submitted'),
  medicineAssigned: text('medicine_assigned').notNull().default(''),
  notes: text('notes').notNull().default(''),
  lastUpdated: timestamp('last_updated').defaultNow().notNull(),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull().default('Food'),
  price: integer('price').notNull(),
  quantity: integer('quantity').notNull().default(0),
  imageBase64: text('image_base64').notNull().default(''),
  description: text('description').notNull().default(''),
  addedDate: timestamp('added_date').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  customerName: text('customer_name').notNull(),
  phone: text('phone').notNull(),
  location: text('location').notNull(),
  itemsJson: text('items_json').notNull().default('[]'),
  totalAmount: integer('total_amount').notNull(),
  status: text('status').notNull().default('Pending'),
  orderDate: timestamp('order_date').defaultNow().notNull(),
  transactionId: text('transaction_id').notNull(),
  paymentMethod: text('payment_method').notNull().default('COD'),
  paymentStatus: text('payment_status').notNull().default('Pending (COD)'),
  customerId: integer('customer_id'),
});

export const adoptionPets = pgTable('adoption_pets', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull().default(''),
  imageBase64: text('image_base64').notNull().default(''),
  status: text('status').notNull().default('Available'),
});

export const adoptionRequests = pgTable('adoption_requests', {
  id: serial('id').primaryKey(),
  petId: integer('pet_id')
    .references(() => adoptionPets.id)
    .notNull(),
  applicantName: text('applicant_name').notNull(),
  phone: text('phone').notNull(),
  email: text('email').notNull().default(''),
  reason: text('reason').notNull().default(''),
  status: text('status').notNull().default('Pending'),
});

export const donations = pgTable('donations', {
  id: serial('id').primaryKey(),
  donorName: text('donor_name').notNull(),
  phone: text('phone').notNull().default(''),
  amount: integer('amount').notNull(),
  purpose: text('purpose').notNull().default('General Pet Welfare'),
  transactionId: text('transaction_id').notNull(),
  status: text('status').notNull().default('Successful'),
  date: timestamp('date').defaultNow().notNull(),
});

export const medicines = pgTable('medicines', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  dosage: text('dosage').notNull(),
  category: text('category').notNull(),
});

export const paymentConfig = pgTable('payment_config', {
  id: serial('id').primaryKey(),
  storeId: text('store_id').notNull().default('petscare_sandbox'),
  storePassword: text('store_password').notNull().default(''),
  isLive: boolean('is_live').notNull().default(false),
});

export const pushSubscriptions = pgTable('push_subscriptions', {
  id: serial('id').primaryKey(),
  userKey: text('user_key').notNull(),
  endpoint: text('endpoint').notNull(),
  topicsJson: text('topics_json').notNull().default('[]'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  pets: many(pets),
  appointments: many(appointments),
}));

export const petsRelations = relations(pets, ({ one }) => ({
  owner: one(users, {
    fields: [pets.ownerUserId],
    references: [users.id],
  }),
}));

export const appointmentsRelations = relations(appointments, ({ one }) => ({
  customer: one(users, {
    fields: [appointments.customerUserId],
    references: [users.id],
  }),
  pet: one(pets, {
    fields: [appointments.petId],
    references: [pets.id],
  }),
}));
