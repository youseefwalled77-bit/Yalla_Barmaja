import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/** المستخدمون: طالب / مدرس / أدمن. حسابات المدرسين والأدمن لا تُنشأ من صفحة التسجيل. */
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  role: text("role").notNull().default("student"), // student | teacher | admin
  name: text("name").notNull(),
  grade: text("grade"),
  track: text("track"), // عربي | لغات
  studentPhone: text("student_phone").unique(),
  guardianPhone: text("guardian_phone"),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const teachers = pgTable("teachers", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  bio: text("bio").notNull().default(""),
  photo: text("photo"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const packages = pgTable("packages", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  grade: text("grade").notNull(),
  track: text("track").notNull(),
  price: integer("price").notNull(),
  weeks: integer("weeks").notNull(),
  sessionsCount: integer("sessions_count").notNull(),
  teacherId: integer("teacher_id").references(() => teachers.id, { onDelete: "set null" }),
  active: boolean("active").notNull().default(true),
});

export const packageSlots = pgTable("package_slots", {
  id: serial("id").primaryKey(),
  packageId: integer("package_id")
    .notNull()
    .references(() => packages.id, { onDelete: "cascade" }),
  day: text("day").notNull(),
  time: text("time").notNull(),
  capacity: integer("capacity").notNull(),
  active: boolean("active").notNull().default(true),
});

export const trialBookings = pgTable("trial_bookings", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  slotId: integer("slot_id")
    .notNull()
    .references(() => packageSlots.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("reserved"), // reserved | attended | absent | canceled
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  packageId: integer("package_id")
    .notNull()
    .references(() => packages.id, { onDelete: "cascade" }),
  slotId: integer("slot_id")
    .notNull()
    .references(() => packageSlots.id, { onDelete: "cascade" }),
  receiptPath: text("receipt_path"),
  status: text("status").notNull().default("pending"), // pending | approved | rejected
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const classSessions = pgTable("class_sessions", {
  id: serial("id").primaryKey(),
  slotId: integer("slot_id")
    .notNull()
    .references(() => packageSlots.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  meetLink: text("meet_link").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const attendance = pgTable("attendance", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id")
    .notNull()
    .references(() => classSessions.id, { onDelete: "cascade" }),
  studentId: integer("student_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  present: boolean("present").notNull().default(true),
});

export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  teacherId: integer("teacher_id").references(() => teachers.id, { onDelete: "set null" }),
  month: text("month").notNull(), // YYYY-MM
  interaction: integer("interaction").notNull().default(0),
  homework: integer("homework").notNull().default(0),
  exam: integer("exam").notNull().default(0),
  notes: text("notes").notNull().default(""),
});

export const files = pgTable("files", {
  id: serial("id").primaryKey(),
  packageId: integer("package_id")
    .notNull()
    .references(() => packages.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  path: text("path").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const books = pgTable("books", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  grade: text("grade").notNull(),
  track: text("track").notNull(),
  price: integer("price").notNull(),
  stock: integer("stock").notNull().default(0),
  cover: text("cover"), // مسار صورة داخل /public/books (اختياري)
  active: boolean("active").notNull().default(true),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  governorate: text("governorate").notNull(),
  status: text("status").notNull().default("new"), // new | confirmed | shipped | delivered | canceled
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  bookId: integer("book_id")
    .notNull()
    .references(() => books.id, { onDelete: "restrict" }),
  qty: integer("qty").notNull(),
  price: integer("price").notNull(),
});

export const courses = pgTable("courses", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  status: text("status").notNull().default("coming_soon"),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull().default(""),
});
