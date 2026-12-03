import { redirect } from "next/navigation";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  attendance,
  classSessions,
  packageSlots,
  packages,
  reports,
  subscriptions,
  teachers,
  trialBookings,
  users,
} from "@/db/schema";
import { currentUser } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TeacherDash from "@/components/TeacherDash";

export const dynamic = "force-dynamic";

export default async function TeachPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.role === "admin") redirect("/admin");
  if (user.role !== "teacher") redirect("/student");

  const [me] = await db.select().from(teachers).where(eq(teachers.userId, user.id)).limit(1);
  if (!me) redirect("/");

  const myPackages = await db.select().from(packages).where(eq(packages.teacherId, me.id)).orderBy(asc(packages.id));
  const pkgIds = myPackages.map((p) => p.id);
  const allSlots = pkgIds.length
    ? (await db.select().from(packageSlots)).filter((s) => pkgIds.includes(s.packageId))
    : [];

  const sessions = allSlots.length
    ? await db
        .select({ id: classSessions.id, date: classSessions.date, meetLink: classSessions.meetLink, slotId: classSessions.slotId, day: packageSlots.day, time: packageSlots.time, pkgTitle: packages.title })
        .from(classSessions)
        .innerJoin(packageSlots, eq(classSessions.slotId, packageSlots.id))
        .innerJoin(packages, eq(packageSlots.packageId, packages.id))
        .orderBy(asc(classSessions.date))
        .then((rows) => rows.filter((r) => allSlots.some((s) => s.id === r.slotId)))
    : [];

  // طلاب كل حصة: اشتراكات مقبولة + تجارب محجوزة — استعلامات مجمّعة بدل حلقة N+1
  const sessionStudents: Record<number, { id: number; name: string; kind: string; present: boolean | null }[]> = {};
  const slotIds = [...new Set(sessions.map((s) => s.slotId))];
  if (slotIds.length) {
    const [subRows, trialRows, attRows] = await Promise.all([
      db
        .select({ slotId: subscriptions.slotId, studentId: users.id, name: users.name, status: subscriptions.status })
        .from(subscriptions)
        .innerJoin(users, eq(subscriptions.studentId, users.id))
        .where(inArray(subscriptions.slotId, slotIds)),
      db
        .select({ slotId: trialBookings.slotId, studentId: users.id, name: users.name })
        .from(trialBookings)
        .innerJoin(users, eq(trialBookings.studentId, users.id))
        .where(inArray(trialBookings.slotId, slotIds)),
      db.select().from(attendance).where(inArray(attendance.sessionId, sessions.map((s) => s.id))),
    ]);
    for (const s of sessions) {
      const list = [
        ...subRows.filter((x) => x.slotId === s.slotId && x.status === "approved").map((x) => ({ id: x.studentId, name: x.name, kind: "مشترك" })),
        ...trialRows.filter((x) => x.slotId === s.slotId).map((x) => ({ id: x.studentId, name: x.name, kind: "حصة مجانية" })),
      ];
      const attMap = new Map(attRows.filter((a) => a.sessionId === s.id).map((a) => [a.studentId, a.present]));
      sessionStudents[s.id] = list.map((x) => ({ ...x, present: attMap.has(x.id) ? (attMap.get(x.id) as boolean) : null }));
    }
  }

  // طلاب باقاتي المقبولين فقط (لكتابة التقارير) — مفيش طالب من باقة مدرس تاني
  let myStudents: { id: number; name: string; grade: string | null; track: string | null; guardianPhone: string | null }[] = [];
  if (pkgIds.length) {
    const subs = await db
      .select({ studentId: subscriptions.studentId })
      .from(subscriptions)
      .where(and(inArray(subscriptions.packageId, pkgIds), eq(subscriptions.status, "approved")));
    const ids = [...new Set(subs.map((s) => s.studentId))];
    myStudents = ids.length ? await db.select().from(users).where(and(eq(users.role, "student"), inArray(users.id, ids))) : [];
  }

  // التقارير: طلابي بس
  const myIds = myStudents.map((s) => s.id);
  const myReports = myIds.length
    ? await db
        .select({ id: reports.id, month: reports.month, interaction: reports.interaction, homework: reports.homework, exam: reports.exam, notes: reports.notes, studentName: users.name, studentId: reports.studentId })
        .from(reports)
        .innerJoin(users, eq(reports.studentId, users.id))
        .where(inArray(reports.studentId, myIds))
        .orderBy(asc(reports.month))
    : [];

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-12">
        <h1 className="text-3xl font-black">لوحة المدرس — {user.name}</h1>
        <p className="mt-1 text-sm text-mut">{me.title}</p>
        <div className="mt-8">
          <TeacherDash
            packages={myPackages.map((p) => ({ id: p.id, title: p.title }))}
            slots={allSlots.map((s) => ({ id: s.id, packageId: s.packageId, day: s.day, time: s.time }))}
            sessions={sessions}
            sessionStudents={sessionStudents}
            students={myStudents}
            reports={myReports}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
