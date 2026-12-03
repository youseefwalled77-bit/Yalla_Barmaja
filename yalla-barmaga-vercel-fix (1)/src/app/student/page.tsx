import { redirect } from "next/navigation";
import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  classSessions,
  files,
  orders,
  packageSlots,
  packages,
  reports,
  settings,
  subscriptions,
  teachers,
  trialBookings,
  users,
} from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { signPath } from "@/lib/sign";
import { joinWindow, supportWa } from "@/lib/site";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StudentDash from "@/components/StudentDash";

export const dynamic = "force-dynamic";

export default async function StudentPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.role !== "student") redirect(user.role === "admin" ? "/admin" : "/teach");

  // الباقات بتاعت صفه وشعبته بس — من السيرفر مش من الواجهة
  const myPackages = await db
    .select({
      id: packages.id,
      title: packages.title,
      description: packages.description,
      price: packages.price,
      weeks: packages.weeks,
      sessionsCount: packages.sessionsCount,
      teacherName: users.name,
    })
    .from(packages)
    .leftJoin(teachers, eq(packages.teacherId, teachers.id))
    .leftJoin(users, eq(teachers.userId, users.id))
    .where(and(eq(packages.active, true), eq(packages.grade, user.grade ?? ""), eq(packages.track, user.track ?? "")))
    .orderBy(asc(packages.id));

  const pkgIds = myPackages.map((p) => p.id);
  const slots = pkgIds.length
    ? await db.select().from(packageSlots).where(and(eq(packageSlots.active, true), inArray(packageSlots.packageId, pkgIds)))
    : [];

  // الأماكن المحجوزة لكل معاد (تجارب نشطة + اشتراكات مقبولة)
  const takenRows = slots.length
    ? await db.execute(sql`
        select s.id as slot_id,
          (select count(*) from trial_bookings t where t.slot_id = s.id and t.status in ('reserved','attended')) +
          (select count(*) from subscriptions x where x.slot_id = s.id and x.status = 'approved') as taken
        from package_slots s where s.id in (${sql.join(slots.map((s) => sql`${s.id}`), sql`,`)})`)
    : { rows: [] as { slot_id: number; taken: number }[] };
  const takenMap = new Map((takenRows.rows as { slot_id: number; taken: number }[]).map((r) => [Number(r.slot_id), Number(r.taken)]));

  const myTrials = await db
    .select({
      id: trialBookings.id,
      status: trialBookings.status,
      slotId: trialBookings.slotId,
      slotDay: packageSlots.day,
      slotTime: packageSlots.time,
      pkgTitle: packages.title,
    })
    .from(trialBookings)
    .innerJoin(packageSlots, eq(trialBookings.slotId, packageSlots.id))
    .innerJoin(packages, eq(packageSlots.packageId, packages.id))
    .where(eq(trialBookings.studentId, user.id))
    .orderBy(desc(trialBookings.createdAt));

  const mySubs = await db
    .select({
      id: subscriptions.id,
      status: subscriptions.status,
      pkgTitle: packages.title,
      slotDay: packageSlots.day,
      slotTime: packageSlots.time,
      slotId: subscriptions.slotId,
      pkgId: subscriptions.packageId,
    })
    .from(subscriptions)
    .innerJoin(packages, eq(subscriptions.packageId, packages.id))
    .innerJoin(packageSlots, eq(subscriptions.slotId, packageSlots.id))
    .where(eq(subscriptions.studentId, user.id))
    .orderBy(desc(subscriptions.createdAt));

  // حصصي: مواعيدي أنا بس (اشتراك مقبول أو حصة مجانية محجوزة/حضرتها)
  const mySlotIds = [
    ...new Set([
      ...mySubs.filter((s) => s.status === "approved").map((s) => s.slotId),
      ...myTrials.filter((t) => t.status === "reserved" || t.status === "attended").map((t) => t.slotId),
    ]),
  ];
  const from = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const sessionRows = mySlotIds.length
    ? await db
        .select({ id: classSessions.id, date: classSessions.date, meetLink: classSessions.meetLink, slotDay: packageSlots.day, slotTime: packageSlots.time, pkgTitle: packages.title })
        .from(classSessions)
        .innerJoin(packageSlots, eq(classSessions.slotId, packageSlots.id))
        .innerJoin(packages, eq(packageSlots.packageId, packages.id))
        .where(and(inArray(classSessions.slotId, mySlotIds), gte(classSessions.date, from)))
        .orderBy(asc(classSessions.date))
    : [];
  // لينك Meet نفسه مبيتبعتش للمتصفح — الدخول بيعدّي على /api/join/[id] والسيرفر بيتحقق من الوقت والاشتراك
  const mySessions = sessionRows.map((s) => {
    const w = joinWindow(s.date, s.slotTime);
    return {
      id: s.id,
      date: s.date,
      slotDay: s.slotDay,
      slotTime: s.slotTime,
      pkgTitle: s.pkgTitle,
      hasLink: !!s.meetLink,
      opensAt: w.opensAt,
      startsAt: w.start,
      endsAt: w.endsAt,
    };
  });

  // ملفاتي: باقاتي المشترك فيها قبول + روابط موقعة مؤقتة
  const approvedPkgIds = [...new Set(mySubs.filter((s) => s.status === "approved").map((s) => s.pkgId))];
  const myFiles = approvedPkgIds.length
    ? await db.select({ id: files.id, name: files.name, path: files.path, pkgTitle: packages.title }).from(files).innerJoin(packages, eq(files.packageId, packages.id)).where(inArray(files.packageId, approvedPkgIds))
    : [];
  const exp = Date.now() + 60 * 60 * 1000;
  const filesWithLinks = myFiles.map((f) => ({
    ...f,
    href: `/api/files/${f.id}?exp=${exp}&sig=${signPath(`files/${f.id}`, exp)}`,
  }));

  const myReports = await db.select().from(reports).where(eq(reports.studentId, user.id)).orderBy(desc(reports.month));

  const myOrders = await db.select().from(orders).where(eq(orders.studentId, user.id)).orderBy(desc(orders.createdAt));
  const itemsRows = myOrders.length
    ? await db.execute(sql`select oi.order_id, b.title, oi.qty, oi.price from order_items oi join books b on b.id = oi.book_id where oi.order_id in (${sql.join(myOrders.map((o) => sql`${o.id}`), sql`,`)})`)
    : { rows: [] as { order_id: number; title: string; qty: number; price: number }[] };

  const [bank] = await db.select().from(settings).where(eq(settings.key, "bank_info")).limit(1);
  const [wa] = await db.select().from(settings).where(eq(settings.key, "whatsapp")).limit(1);

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-12">
        <h1 className="text-3xl font-black">أهلاً يا {user.name.split(" ")[0]}</h1>
        <p className="mt-1 text-sm text-mut">
          {user.grade} — شعبة {user.track}
        </p>
        <div className="mt-8">
          <StudentDash
            user={{ name: user.name, grade: user.grade, track: user.track, guardianPhone: user.guardianPhone, studentPhone: user.studentPhone }}
            packages={myPackages}
            slots={slots.map((s) => ({ ...s, taken: takenMap.get(s.id) ?? 0 }))}
            trials={myTrials}
            subs={mySubs}
            sessions={mySessions}
            files={filesWithLinks}
            reports={myReports}
            orders={myOrders}
            orderItems={itemsRows.rows as { order_id: number; title: string; qty: number; price: number }[]}
            bankInfo={bank?.value ?? ""}
            whatsapp={supportWa(wa?.value)}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
