import { NextResponse } from "next/server";
import { db } from "@/db";
import { isAdmin } from "@/lib/admin";
import { whatsappLink } from "@/lib/brand";

export const dynamic = "force-dynamic";

/** Generates this week's parent digest for one student as a ready-to-send WhatsApp link. */
export async function GET(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  const url = new URL(req.url);
  const studentId = Number(url.searchParams.get("studentId"));
  if (!Number.isInteger(studentId) || studentId < 1) {
    return NextResponse.json({ error: "رقم الطالب مش صحيح" }, { status: 400 });
  }

  const student = await db.first("students", { id: studentId });
  if (!student) return NextResponse.json({ error: "الطالب مش موجود" }, { status: 404 });

  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const progress = (await db.list("lessonProgress", { studentId })).filter((row) => row.completedAt >= since);
  const enrollments = await db.list("enrollments", { studentId });
  const courses = [...new Set(enrollments.map((row) => row.courseTitle))].slice(0, 3);
  const firstName = student.fullName.split(" ")[0];
  const message =
    `مساء الخير يا فندم 👋\n` +
    `تقرير ${firstName} الأسبوعي من يلا برمجة:\n` +
    `✅ حصص مكتملة هذا الأسبوع: ${progress.length}\n` +
    `📚 الكورسات: ${courses.length ? courses.join("، ") : "لم يبدأ بعد"}\n` +
    `🔥 سلسلة النشاط: ${student.streakCurrent} يوم\n` +
    `⭐ النقاط: ${student.xp} XP\n` +
    `شكراً لثقتكم بنا 🚀`;

  return NextResponse.json(
    { message, whatsappUrl: whatsappLink(student.parentPhone, message), parentPhone: student.parentPhone },
    { headers: { "Cache-Control": "no-store" } },
  );
}
