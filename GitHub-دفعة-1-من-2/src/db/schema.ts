import { boolean, integer, jsonb, pgTable, real, serial, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core";

export const students = pgTable("students", {
  id: serial("id").primaryKey(),
  fullName: varchar("full_name", { length: 120 }).notNull(),
  studentPhone: varchar("student_phone", { length: 24 }).notNull().unique(),
  parentPhone: varchar("parent_phone", { length: 24 }).notNull(),
  age: integer("age").notNull(),
  passwordHash: varchar("password_hash", { length: 100 }).notNull(),
  status: varchar("status", { length: 16 }).notNull().default("active"), // active | banned
  bannedAt: timestamp("banned_at", { withTimezone: true }),
  banReason: text("ban_reason").notNull().default(""),
  // gamification
  xp: integer("xp").notNull().default(0),
  streakCurrent: integer("streak_current").notNull().default(0),
  streakLongest: integer("streak_longest").notNull().default(0),
  lastActivityDate: varchar("last_activity_date", { length: 10 }).notNull().default(""), // YYYY-MM-DD Cairo
  referralCode: varchar("referral_code", { length: 16 }).notNull().unique(),
  referralsCount: integer("referrals_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const studentProjects = pgTable("student_projects", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 160 }).notNull(),
  kind: varchar("kind", { length: 24 }).notNull().default("game"), // game | website | app | robot
  description: text("description").notNull().default(""),
  url: varchar("url", { length: 500 }).notNull().default(""),
  approved: boolean("approved").notNull().default(false),
  featured: boolean("featured").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const certificates = pgTable("certificates", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 24 }).notNull().unique(),
  studentId: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  courseSlug: varchar("course_slug", { length: 80 }).notNull(),
  courseTitle: varchar("course_title", { length: 180 }).notNull(),
  studentName: varchar("student_name", { length: 120 }).notNull(),
  issuedAt: timestamp("issued_at", { withTimezone: true }).notNull().defaultNow(),
});

export const blockedPhones = pgTable("blocked_phones", {
  id: serial("id").primaryKey(),
  phone: varchar("phone", { length: 24 }).notNull().unique(),
  reason: text("reason").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const studentSessions = pgTable("student_sessions", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const enrollments = pgTable("enrollments", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").references(() => students.id, { onDelete: "set null" }),
  code: varchar("code", { length: 20 }).notNull().unique(),
  studentName: varchar("student_name", { length: 120 }).notNull(),
  guardianName: varchar("guardian_name", { length: 120 }).notNull().default(""),
  phone: varchar("phone", { length: 40 }).notNull(),
  email: varchar("email", { length: 160 }).notNull().default(""),
  age: integer("age").notNull(),
  courseSlug: varchar("course_slug", { length: 80 }).notNull(),
  courseTitle: varchar("course_title", { length: 180 }).notNull(),
  bookingType: varchar("booking_type", { length: 20 }).notNull().default("trial"),
  level: varchar("level", { length: 60 }).notNull().default("من الصفر"),
  preferredDate: varchar("preferred_date", { length: 40 }).notNull().default(""),
  preferredTime: varchar("preferred_time", { length: 40 }).notNull().default(""),
  notes: text("notes").notNull().default(""),
  price: integer("price").notNull().default(0),
  status: varchar("status", { length: 24 }).notNull().default("new"),
  paymentStatus: varchar("payment_status", { length: 24 }).notNull().default("not_submitted"),
  paymentRecipientNumber: varchar("payment_recipient_number", { length: 24 }).notNull().default("01037708275"),
  paymentSenderNumber: varchar("payment_sender_number", { length: 24 }).notNull().default(""),
  paymentSubmittedAt: timestamp("payment_submitted_at", { withTimezone: true }),
  paymentReviewedAt: timestamp("payment_reviewed_at", { withTimezone: true }),
  paymentNote: text("payment_note").notNull().default(""),
  referralCode: varchar("referral_code", { length: 16 }).notNull().default(""),
  referrerId: integer("referrer_id").references(() => students.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const paymentProofs = pgTable("payment_proofs", {
  id: serial("id").primaryKey(),
  enrollmentId: integer("enrollment_id").notNull().unique().references(() => enrollments.id, { onDelete: "cascade" }),
  studentId: integer("student_id").references(() => students.id, { onDelete: "set null" }),
  senderNumber: varchar("sender_number", { length: 24 }).notNull(),
  mime: varchar("mime", { length: 60 }).notNull(),
  data: text("data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    id: serial("id").primaryKey(),
    studentId: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
    courseSlug: varchar("course_slug", { length: 80 }).notNull(),
    lessonNumber: integer("lesson_number").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("lesson_progress_student_course_lesson_unique").on(table.studentId, table.courseSlug, table.lessonNumber)],
);

export const courses = pgTable("courses", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  title: varchar("title", { length: 180 }).notNull(),
  english: varchar("english", { length: 120 }).notNull().default(""),
  tagline: text("tagline").notNull().default(""),
  description: text("description").notNull().default(""),
  category: varchar("category", { length: 60 }).notNull().default("أساسيات"),
  age: varchar("age", { length: 20 }).notNull().default("11-14"),
  ageLabel: varchar("age_label", { length: 60 }).notNull().default(""),
  level: varchar("level", { length: 60 }).notNull().default("من الصفر"),
  weeks: integer("weeks").notNull().default(8),
  sessions: integer("sessions").notNull().default(16),
  mins: integer("mins").notNull().default(60),
  price: integer("price").notNull().default(0),
  oldPrice: integer("old_price").notNull().default(0),
  rating: real("rating").notNull().default(4.8),
  reviews: integer("reviews").notNull().default(0),
  students: integer("students").notNull().default(0),
  seats: integer("seats").notNull().default(5),
  color: varchar("color", { length: 20 }).notNull().default("#22ACE8"),
  soft: varchar("soft", { length: 40 }).notNull().default("#D9F0FC"),
  glyph: varchar("glyph", { length: 12 }).notNull().default("Py"),
  snippet: varchar("snippet", { length: 160 }).notNull().default(""),
  skills: jsonb("skills").notNull().default([]),
  projects: jsonb("projects").notNull().default([]),
  curriculum: jsonb("curriculum").notNull().default([]),
  instructor: jsonb("instructor").notNull().default({}),
  nextStart: varchar("next_start", { length: 60 }).notNull().default("قريباً"),
  popular: boolean("popular").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  title: varchar("title", { length: 180 }).notNull(),
  type: varchar("type", { length: 20 }).notNull().default("book"), // book | notes
  subject: varchar("subject", { length: 80 }).notNull().default(""),
  audience: varchar("audience", { length: 60 }).notNull().default(""),
  description: text("description").notNull().default(""),
  pages: integer("pages").notNull().default(0),
  price: integer("price").notNull().default(0),
  oldPrice: integer("old_price").notNull().default(0),
  stock: integer("stock").notNull().default(0),
  color: varchar("color", { length: 20 }).notNull().default("#22ACE8"),
  glyph: varchar("glyph", { length: 12 }).notNull().default("ك"),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 20 }).notNull().unique(),
  studentId: integer("student_id").references(() => students.id, { onDelete: "set null" }),
  customerName: varchar("customer_name", { length: 120 }).notNull(),
  phone: varchar("phone", { length: 40 }).notNull(),
  city: varchar("city", { length: 60 }).notNull(),
  address: text("address").notNull().default(""),
  notes: text("notes").notNull().default(""),
  subtotal: integer("subtotal").notNull().default(0),
  deliveryFee: integer("delivery_fee").notNull().default(0),
  total: integer("total").notNull().default(0),
  status: varchar("status", { length: 24 }).notNull().default("new"), // new | contacted | confirmed | delivered | cancelled
  paymentStatus: varchar("payment_status", { length: 24 }).notNull().default("not_submitted"),
  paymentRecipientNumber: varchar("payment_recipient_number", { length: 24 }).notNull().default("01037708275"),
  paymentSenderNumber: varchar("payment_sender_number", { length: 24 }).notNull().default(""),
  paymentSubmittedAt: timestamp("payment_submitted_at", { withTimezone: true }),
  paymentReviewedAt: timestamp("payment_reviewed_at", { withTimezone: true }),
  paymentNote: text("payment_note").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  productTitle: varchar("product_title", { length: 180 }).notNull(),
  price: integer("price").notNull().default(0),
  quantity: integer("quantity").notNull().default(1),
});

export const orderProofs = pgTable("order_proofs", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().unique().references(() => orders.id, { onDelete: "cascade" }),
  studentId: integer("student_id").references(() => students.id, { onDelete: "set null" }),
  senderNumber: varchar("sender_number", { length: 24 }).notNull(),
  mime: varchar("mime", { length: 60 }).notNull(),
  data: text("data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const contactMessages = pgTable("contact_messages", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  phone: varchar("phone", { length: 40 }).notNull(),
  message: text("message").notNull(),
  isRead: varchar("is_read", { length: 8 }).notNull().default("no"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Student = typeof students.$inferSelect;
export type BlockedPhone = typeof blockedPhones.$inferSelect;
export type Enrollment = typeof enrollments.$inferSelect;
export type PaymentProof = typeof paymentProofs.$inferSelect;
export type LessonProgress = typeof lessonProgress.$inferSelect;
export type DbCourse = typeof courses.$inferSelect;
export type DbProduct = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type ContactMessage = typeof contactMessages.$inferSelect;
