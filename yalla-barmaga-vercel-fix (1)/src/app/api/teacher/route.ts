import { NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { db } from "@/db";
import {
  attendance,
  classSessions,
  files,
  packageSlots,
  packages,
  reports,
  subscriptions,
  teachers,
  trialBookings,
} from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { isValidMeetLink } from "@/lib/site";

export const dynamic = "force-dynamic";
const UPLOAD_DIR = path.join(process.cwd(), "var", "uploads", "files");

async function myTeacherId(userId: number) {
  const [t] = await db.select({ id: teachers.id }).from(teachers).where(eq(teachers.userId, userId)).limit(1);
  return t?.id ?? null;
}

async function myPackageIds(teacherId: number) {
  const rows = await db.select({ id: packages.id }).from(packages).where(eq(packages.teacherId, teacherId));
  return rows.map((r) => r.id);
}

export async function POST(req: Request) {
  const user = await requireRole("teacher", "admin");
  if (!user) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  const teacherId = user.role === "admin" ? null : await myTeacherId(user.id);

  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "الطلب مش مظبوط" }, { status: 400 });
  }
  const action = String(b.action ?? "");

  const guardPackage = async (packageId: number) => {
    if (user.role === "admin" || teacherId === null) return true;
    const ids = await myPackageIds(teacherId);
    return ids.includes(packageId);
  };

  if (action === "session_create") {
    const slotId = Number(b.slotId);
    const date = String(b.date ?? "").trim();
    const meetLink = String(b.meetLink ?? "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ error: "تاريخ غلط" }, { status: 400 });
    if (meetLink && !isValidMeetLink(meetLink))
      return NextResponse.json({ error: "لينك Meet لازم يبدأ بـ https://meet.google.com/" }, { status: 400 });
    const [slot] = await db.select().from(packageSlots).where(eq(packageSlots.id, slotId)).limit(1);
    if (!slot) return NextResponse.json({ error: "المعاد مش موجود" }, { status: 404 });
    if (!(await guardPackage(slot.packageId))) return NextResponse.json({ error: "مش معادك" }, { status: 403 });
    const [row] = await db.insert(classSessions).values({ slotId, date, meetLink }).returning();
    return NextResponse.json({ ok: true, id: row.id });
  }

  if (action === "session_update") {
    const id = Number(b.id);
    const [s] = await db.select().from(classSessions).where(eq(classSessions.id, id)).limit(1);
    if (!s) return NextResponse.json({ error: "الحصة مش موجودة" }, { status: 404 });
    const [slot] = await db.select().from(packageSlots).where(eq(packageSlots.id, s.slotId)).limit(1);
    if (!(await guardPackage(slot.packageId))) return NextResponse.json({ error: "مش حصتك" }, { status: 403 });
    if (typeof b.meetLink === "string" && b.meetLink.trim() && !isValidMeetLink(b.meetLink.trim()))
      return NextResponse.json({ error: "لينك Meet لازم يبدأ بـ https://meet.google.com/" }, { status: 400 });
    await db
      .update(classSessions)
      .set({
        meetLink: typeof b.meetLink === "string" ? b.meetLink.trim() : s.meetLink,
        date: typeof b.date === "string" && b.date ? String(b.date) : s.date,
      })
      .where(eq(classSessions.id, id));
    return NextResponse.json({ ok: true });
  }

  if (action === "attendance_set") {
    const sessionId = Number(b.sessionId);
    const studentId = Number(b.studentId);
    const present = b.present === true || b.present === "true";
    const [s] = await db.select().from(classSessions).where(eq(classSessions.id, sessionId)).limit(1);
    if (!s) return NextResponse.json({ error: "الحصة مش موجودة" }, { status: 404 });
    const [slot] = await db.select().from(packageSlots).where(eq(packageSlots.id, s.slotId)).limit(1);
    if (!(await guardPackage(slot.packageId))) return NextResponse.json({ error: "مش حصتك" }, { status: 403 });

    const [ex] = await db
      .select({ id: attendance.id })
      .from(attendance)
      .where(and(eq(attendance.sessionId, sessionId), eq(attendance.studentId, studentId)))
      .limit(1);
    if (ex) await db.update(attendance).set({ present }).where(eq(attendance.id, ex.id));
    else await db.insert(attendance).values({ sessionId, studentId, present });

    // حضور/غياب الحصة المجانية بيتحدث تلقائيًا
    const [trial] = await db
      .select({ id: trialBookings.id })
      .from(trialBookings)
      .where(and(eq(trialBookings.studentId, studentId), eq(trialBookings.slotId, s.slotId), eq(trialBookings.status, "reserved")))
      .limit(1);
    if (trial)
      await db.update(trialBookings).set({ status: present ? "attended" : "absent" }).where(eq(trialBookings.id, trial.id));

    return NextResponse.json({ ok: true });
  }

  if (action === "report_upsert") {
    const studentId = Number(b.studentId);
    const month = String(b.month ?? "").trim();
    const interaction = Number(b.interaction);
    const homework = Number(b.homework);
    const exam = Number(b.exam);
    const notes = String(b.notes ?? "").trim().slice(0, 1000);
    if (!/^\d{4}-\d{2}$/.test(month)) return NextResponse.json({ error: "الشهر بصيغة YYYY-MM" }, { status: 400 });
    const scores: [string, number][] = [["interaction", interaction], ["homework", homework], ["exam", exam]];
    for (const [k, v] of scores)
      if (!Number.isFinite(v) || v < 0 || v > 100) return NextResponse.json({ error: `درجة ${k} من ٠ لـ ١٠٠` }, { status: 400 });
    if (teacherId !== null) {
      const mine = await myPackageIds(teacherId);
      const rows = mine.length
        ? await db.select({ id: subscriptions.id }).from(subscriptions).where(and(eq(subscriptions.studentId, studentId), eq(subscriptions.status, "approved"), inArray(subscriptions.packageId, mine))).limit(1)
        : [];
      if (rows.length === 0) return NextResponse.json({ error: "الطالب ده مش مشترك في باقاتك" }, { status: 403 });
    }
    const [ex] = await db.select({ id: reports.id }).from(reports).where(and(eq(reports.studentId, studentId), eq(reports.month, month))).limit(1);
    if (ex)
      await db.update(reports).set({ interaction, homework, exam, notes, teacherId }).where(eq(reports.id, ex.id));
    else await db.insert(reports).values({ studentId, month, interaction, homework, exam, notes, teacherId });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "إجراء مش معروف" }, { status: 400 });
}

/** رفع ملف PDF لباقه من باقاتي */
export async function PUT(req: Request) {
  const user = await requireRole("teacher", "admin");
  if (!user) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  const teacherId = user.role === "admin" ? null : await myTeacherId(user.id);

  const fd = await req.formData();
  const packageId = Number(fd.get("packageId"));
  const file = fd.get("file");
  if (!Number.isInteger(packageId) || !(file instanceof File) || file.size === 0)
    return NextResponse.json({ error: "اختار الباقة والملف" }, { status: 400 });
  if (file.type !== "application/pdf") return NextResponse.json({ error: "الملف لازم PDF" }, { status: 400 });
  if (file.size > 20 * 1024 * 1024) return NextResponse.json({ error: "الملف كبير أوي (٢٠ ميجا أقصى حاجة)" }, { status: 400 });
  if (user.role !== "admin" && teacherId !== null && !(await myPackageIds(teacherId)).includes(packageId))
    return NextResponse.json({ error: "الباقة دي مش بتاعتك" }, { status: 403 });

  await mkdir(UPLOAD_DIR, { recursive: true });
  const fname = `pkg${packageId}-${Date.now()}.pdf`;
  await writeFile(path.join(UPLOAD_DIR, fname), Buffer.from(await file.arrayBuffer()));
  const [row] = await db.insert(files).values({ packageId, name: file.name, path: `files/${fname}` }).returning();
  return NextResponse.json({ ok: true, id: row.id });
}
