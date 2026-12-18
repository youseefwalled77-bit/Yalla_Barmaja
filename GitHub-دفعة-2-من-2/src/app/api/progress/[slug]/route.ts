import { NextResponse } from "next/server";
import { db } from "@/db";
import { getCurrentStudent } from "@/lib/auth";
import { brand } from "@/lib/brand";
import { courseBySlug } from "@/db/catalogue";
import { canAccessCourse, paymentAccessReason } from "@/lib/payment";
import { expandCourseLessons, summarizeCourseProgress } from "@/lib/progress";
import { awardLessonXp } from "@/lib/activity";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string }> };

async function findActiveEnrollment(studentId: number, courseSlug: string) {
  const rows = (await db.list("enrollments", { studentId, courseSlug }, { order: [["createdAt", "desc"]] })).filter((row) => row.status !== "cancelled");

  const courseEnrollment = rows.find((row) => row.bookingType === "course");
  return courseEnrollment || rows[0] || null;
}

async function buildPayload(slug: string) {
  const student = await getCurrentStudent();
  if (!student) return { status: 401 as const, body: { error: "سجّل دخولك الأول عشان تتابع تقدمك" } };

  const course = await courseBySlug(slug);
  if (!course) return { status: 404 as const, body: { error: "الكورس مش موجود" } };

  const enrollment = await findActiveEnrollment(student.id, course.slug);
  if (!enrollment) return { status: 404 as const, body: { error: "مفيش اشتراك فعال في الكورس ده على حسابك" } };

  const lessons = expandCourseLessons(course);
  const canTrack = canAccessCourse(enrollment);
  const proof = await db.first("paymentProofs", { enrollmentId: enrollment.id }, { includeProofData: false });
  const rows = canTrack ? await db.list("lessonProgress", { studentId: student.id, courseSlug: course.slug }) : [];
  const completedByNumber = new Map(rows.map((row) => [row.lessonNumber, row.completedAt]));
  const summary = summarizeCourseProgress(course, completedByNumber.keys());

  return {
    status: 200 as const,
    body: {
      student: { id: student.id, fullName: student.fullName, age: student.age },
      course: {
        slug: course.slug,
        title: course.title,
        english: course.english,
        color: course.color,
        soft: course.soft,
        glyph: course.glyph,
        weeks: course.weeks,
        sessions: course.sessions,
        mins: course.mins,
      },
      enrollment: {
        id: enrollment.id,
        code: enrollment.code,
        bookingType: enrollment.bookingType,
        status: enrollment.status,
        preferredDate: enrollment.preferredDate,
        preferredTime: enrollment.preferredTime,
        createdAt: enrollment.createdAt,
      },
      payment: {
        status: enrollment.paymentStatus,
        recipientNumber: enrollment.paymentRecipientNumber || brand.paymentPhone,
        senderNumber: enrollment.paymentSenderNumber,
        submittedAt: enrollment.paymentSubmittedAt,
        reviewedAt: enrollment.paymentReviewedAt,
        note: enrollment.paymentNote,
        hasProof: Boolean(proof),
      },
      access: {
        canTrack,
        reason: canTrack ? null : paymentAccessReason(enrollment),
      },
      summary,
      lessons: lessons.map((lesson) => ({
        ...lesson,
        completed: completedByNumber.has(lesson.number),
        completedAt: completedByNumber.get(lesson.number) ?? null,
      })),
    },
  };
}

export async function GET(_req: Request, { params }: Ctx) {
  const { slug } = await params;
  const result = await buildPayload(slug);
  return NextResponse.json(result.body, { status: result.status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request, { params }: Ctx) {
  const { slug } = await params;
  const student = await getCurrentStudent();
  if (!student) return NextResponse.json({ error: "سجّل دخولك الأول" }, { status: 401, headers: { "Cache-Control": "no-store" } });

  const course = await courseBySlug(slug);
  if (!course) return NextResponse.json({ error: "الكورس مش موجود" }, { status: 404 });

  const enrollment = await findActiveEnrollment(student.id, course.slug);
  if (!enrollment) return NextResponse.json({ error: "مفيش اشتراك فعال في الكورس ده على حسابك" }, { status: 404 });
  if (enrollment.bookingType !== "course") {
    return NextResponse.json({ error: "متابعة الدروس متاحة بعد الاشتراك في الكورس" }, { status: 403 });
  }
  if (!canAccessCourse(enrollment)) {
    return NextResponse.json({ error: paymentAccessReason(enrollment) }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const lessonNumber = Number(body.lessonNumber);
  const completed = body.completed === true;
  const total = expandCourseLessons(course).length;
  if (!Number.isInteger(lessonNumber) || lessonNumber < 1 || lessonNumber > total) {
    return NextResponse.json({ error: `رقم الدرس لازم يكون بين 1 و ${total}` }, { status: 400 });
  }

  const lesson = { studentId: student.id, courseSlug: course.slug, lessonNumber };
  const existed = completed ? Boolean(await db.first("lessonProgress", lesson)) : true;
  if (completed) await db.insert("lessonProgress", lesson, "ignore");
  else await db.remove("lessonProgress", lesson);

  // gamification: XP for each newly completed lesson + certificate at 100%
  let gamify = null;
  let certificateCode: string | null = null;
  if (completed && !existed) {
    gamify = await awardLessonXp(student.id, total).catch(() => null);
    const rows = await db.list("lessonProgress", { studentId: student.id, courseSlug: course.slug });
    if (rows.length >= total) {
      const existingCert = await db.first("certificates", { studentId: student.id, courseSlug: course.slug });
      if (!existingCert) {
        certificateCode = `CERT-${course.slug.slice(0, 6).toUpperCase()}-${student.id.toString().padStart(4, "0")}`;
        await db.insert("certificates", {
          code: certificateCode,
          studentId: student.id,
          courseSlug: course.slug,
          courseTitle: course.title,
          studentName: student.fullName,
        }, "ignore");
        // bonus XP for finishing a course
        const studentRow = await db.first("students", { id: student.id });
        if (studentRow) await db.update("students", { id: student.id }, { xp: studentRow.xp + 50 });
      } else {
        certificateCode = existingCert.code;
      }
    }
  }

  const result = await buildPayload(course.slug);
  return NextResponse.json(
    { ...result.body, gamify, certificateCode },
    { status: result.status, headers: { "Cache-Control": "no-store" } },
  );
}
