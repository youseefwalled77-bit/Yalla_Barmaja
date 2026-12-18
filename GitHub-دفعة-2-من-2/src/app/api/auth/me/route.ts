import { NextResponse } from "next/server";
import { db } from "@/db";
import { getCurrentStudent } from "@/lib/auth";
import { ensureCourses } from "@/db/catalogue";
import { rowToCourse } from "@/lib/course-map";
import { canAccessCourse } from "@/lib/payment";
import { summarizeCourseProgress } from "@/lib/progress";
import { touchActivity } from "@/lib/activity";

export const dynamic = "force-dynamic";

export async function GET() {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ error: "سجّل دخولك الأول" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  await ensureCourses();
  const [bookings, progressRows, proofRows, catalog] = await Promise.all([
    db.list("enrollments", { studentId: student.id }, { order: [["createdAt", "desc"]] }),
    db.list("lessonProgress", { studentId: student.id }),
    db.list("paymentProofs", { studentId: student.id }, { includeProofData: false }),
    db.list("courses"),
  ]);
  const bySlug = new Map(catalog.map((row) => [row.slug, rowToCourse(row)]));

  const completedByCourse = new Map<string, number[]>();
  for (const row of progressRows) {
    const list = completedByCourse.get(row.courseSlug) || [];
    list.push(row.lessonNumber);
    completedByCourse.set(row.courseSlug, list);
  }
  const proofEnrollmentIds = new Set(proofRows.map((row) => row.enrollmentId));

  const bookingsWithProgress = bookings.map((booking) => {
    const course = bySlug.get(booking.courseSlug);
    const accessible = course ? canAccessCourse(booking) : false;
    const summary = course && accessible ? summarizeCourseProgress(course, completedByCourse.get(course.slug) || []) : null;
    const { id, code, courseSlug, courseTitle, bookingType, preferredDate, preferredTime, price, status, paymentStatus,
      paymentRecipientNumber, paymentSenderNumber, paymentSubmittedAt, paymentReviewedAt, paymentNote, createdAt } = booking;
    return {
      id, code, courseSlug, courseTitle, bookingType, preferredDate, preferredTime, price, status, paymentStatus,
      paymentRecipientNumber, paymentSenderNumber, paymentSubmittedAt, paymentReviewedAt, paymentNote, createdAt,
      hasPaymentProof: proofEnrollmentIds.has(booking.id),
      progress: summary
        ? {
            totalLessons: summary.totalLessons,
            completedLessons: summary.completedLessons,
            remainingLessons: summary.remainingLessons,
            percentage: summary.percentage,
            currentLesson: summary.currentLesson,
            nextLesson: summary.nextLesson,
          }
        : null,
    };
  });

  const gamify = await touchActivity(student.id).catch(() => null);
  const certificates = await db.list("certificates", { studentId: student.id }, { order: [["issuedAt", "desc"]] });
  const projects = await db.list("studentProjects", { studentId: student.id }, { order: [["createdAt", "desc"]] });

  return NextResponse.json(
    { student, bookings: bookingsWithProgress, gamify, certificates, projects },
    { headers: { "Cache-Control": "no-store" } },
  );
}
