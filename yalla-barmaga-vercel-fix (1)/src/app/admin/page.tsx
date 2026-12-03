import { redirect } from "next/navigation";
import { count, desc, eq } from "drizzle-orm";
import { classSessions } from "@/db/schema";
import { db } from "@/db";
import {
  books,
  courses,
  orderItems,
  orders,
  packageSlots,
  packages,
  settings,
  subscriptions,
  teachers,
  trialBookings,
  users,
} from "@/db/schema";
import { currentUser } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AdminDash from "@/components/AdminDash";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect(user.role === "teacher" ? "/teach" : "/student");

  const [studentsN] = await db.select({ n: count() }).from(users).where(eq(users.role, "student"));
  const [subsN] = await db.select({ n: count() }).from(subscriptions);
  const [pendingN] = await db.select({ n: count() }).from(subscriptions).where(eq(subscriptions.status, "pending"));
  const [trialsN] = await db.select({ n: count() }).from(trialBookings);
  const [ordersN] = await db.select({ n: count() }).from(orders);

  const students = await db.select().from(users).where(eq(users.role, "student")).orderBy(desc(users.createdAt));
  const teacherUsers = await db
    .select({ id: teachers.id, title: teachers.title, name: users.name, phone: users.studentPhone })
    .from(teachers)
    .leftJoin(users, eq(teachers.userId, users.id));
  const pkgs = await db.select().from(packages);
  const slots = await db.select().from(packageSlots);
  const trials = await db
    .select({ id: trialBookings.id, status: trialBookings.status, studentName: users.name, day: packageSlots.day, time: packageSlots.time })
    .from(trialBookings)
    .innerJoin(users, eq(trialBookings.studentId, users.id))
    .innerJoin(packageSlots, eq(trialBookings.slotId, packageSlots.id))
    .orderBy(desc(trialBookings.createdAt));
  const subs = await db
    .select({
      id: subscriptions.id,
      packageId: subscriptions.packageId,
      status: subscriptions.status,
      studentName: users.name,
      pkgTitle: packages.title,
      day: packageSlots.day,
      time: packageSlots.time,
      hasReceipt: subscriptions.receiptPath,
    })
    .from(subscriptions)
    .innerJoin(users, eq(subscriptions.studentId, users.id))
    .innerJoin(packages, eq(subscriptions.packageId, packages.id))
    .innerJoin(packageSlots, eq(subscriptions.slotId, packageSlots.id))
    .orderBy(desc(subscriptions.createdAt));
  const sessions = await db
    .select({ id: classSessions.id, date: classSessions.date, meetLink: classSessions.meetLink, slotId: classSessions.slotId, day: packageSlots.day, time: packageSlots.time, pkgTitle: packages.title })
    .from(classSessions)
    .innerJoin(packageSlots, eq(classSessions.slotId, packageSlots.id))
    .innerJoin(packages, eq(packageSlots.packageId, packages.id))
    .orderBy(desc(classSessions.date));
  const revenue = subs.filter((s) => s.status === "approved").reduce((sum, s) => sum + (pkgs.find((p) => p.id === s.packageId)?.price ?? 0), 0);
  const ordersRows = await db.select().from(orders).orderBy(desc(orders.createdAt));
  const items = ordersRows.length ? await db.select().from(orderItems) : [];
  const booksRows = await db.select().from(books);
  const coursesRows = await db.select().from(courses);
  const settingsRows = await db.select().from(settings);

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-12">
        <h1 className="text-3xl font-black">لوحة الإدارة</h1>
        <p className="mt-1 text-sm text-mut">كل حاجة هنا بتتعدل في الداتابيز مباشرة — مفيش أزرار شكلية.</p>
        <div className="mt-8">
          <AdminDash
            stats={{ students: studentsN.n, subs: subsN.n, pending: pendingN.n, trials: trialsN.n, orders: ordersN.n, revenue }}
            sessions={sessions}
            students={students}
            teachers={teacherUsers}
            packages={pkgs}
            slots={slots}
            trials={trials}
            subs={subs}
            orders={ordersRows}
            orderItems={items}
            books={booksRows}
            courses={coursesRows}
            settings={Object.fromEntries(settingsRows.map((s) => [s.key, s.value]))}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
