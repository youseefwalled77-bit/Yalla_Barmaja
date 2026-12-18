import { NextResponse } from "next/server";
import { db } from "@/db";
import type { Row } from "@/db/model";
import { isAdmin } from "@/lib/admin";
import { getCurrentStudent, normalizePhone } from "@/lib/auth";
import { brand } from "@/lib/brand";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };
const MIMES = ["image/jpeg", "image/png", "image/webp"];

function paymentSummary(enrollment: Row<"enrollments">, hasProof: boolean) {
  return {
    status: enrollment.paymentStatus,
    recipientNumber: enrollment.paymentRecipientNumber || brand.paymentPhone,
    senderNumber: enrollment.paymentSenderNumber,
    submittedAt: enrollment.paymentSubmittedAt,
    reviewedAt: enrollment.paymentReviewedAt,
    note: enrollment.paymentNote,
    hasProof,
  };
}

export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  const enrollment = await db.first("enrollments", { id: Number(id) });
  if (!enrollment) return NextResponse.json({ error: "الحجز مش موجود" }, { status: 404 });

  if (isAdmin(req)) {
    const proof = await db.transaction((tx) => tx.first("paymentProofs", { enrollmentId: enrollment.id }));
    if (!proof) return NextResponse.json({ error: "مفيش صورة تحويل مرفوعة" }, { status: 404 });
    return NextResponse.json({
      enrollment: { id: enrollment.id, code: enrollment.code, paymentStatus: enrollment.paymentStatus },
      proof: {
        senderNumber: proof.senderNumber,
        mime: proof.mime,
        data: proof.data,
        createdAt: proof.createdAt,
        updatedAt: proof.updatedAt,
      },
    }, { headers: { "Cache-Control": "no-store" } });
  }

  const student = await getCurrentStudent();
  if (!student || enrollment.studentId !== student.id) {
    return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  }
  const proof = await db.first("paymentProofs", { enrollmentId: enrollment.id }, { includeProofData: false });
  return NextResponse.json({ payment: paymentSummary(enrollment, Boolean(proof)) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const enrollment = await db.first("enrollments", { id: Number(id) });
  if (!enrollment) return NextResponse.json({ error: "الحجز مش موجود" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const student = await getCurrentStudent();
  const code = String(body.code || "").trim().toUpperCase();
  const phoneDigits = String(body.phone || "").replace(/\D/g, "");

  if (enrollment.studentId) {
    if (!student || student.id !== enrollment.studentId) {
      return NextResponse.json({ error: "سجّل دخولك الأول عشان ترفع إثبات الدفع" }, { status: 401 });
    }
  } else if (!code || code !== enrollment.code || phoneDigits.replace(/\D/g, "").slice(-10) !== enrollment.phone.replace(/\D/g, "").slice(-10)) {
    return NextResponse.json({ error: "اكتب كود الحجز ورقم الموبايل اللي حجزت بيهم" }, { status: 401 });
  }

  if (enrollment.bookingType !== "course") {
    return NextResponse.json({ error: "رفع إثبات الدفع متاح للاشتراكات فقط" }, { status: 400 });
  }
  if (enrollment.status === "cancelled") {
    return NextResponse.json({ error: "الحجز ده ملغي ومش هينفع نرفع عليه دفع" }, { status: 400 });
  }
  if (enrollment.paymentStatus === "confirmed") {
    return NextResponse.json({ error: "الدفع مؤكّد بالفعل" }, { status: 400 });
  }

  const senderNumber = normalizePhone(body.senderNumber);
  const mime = String(body.mime || "");
  const data = String(body.data || "");
  if (!senderNumber) return NextResponse.json({ error: "اكتب رقم المرسل اللي حوّلت منه بشكل صحيح" }, { status: 400 });
  if (!MIMES.includes(mime)) return NextResponse.json({ error: "صورة التحويل لازم تكون JPG أو PNG أو WebP" }, { status: 400 });
  if (!data || data.length > 7_000_000) return NextResponse.json({ error: "صورة التحويل كبيرة جداً، جرّب صورة أصغر من 5 ميجا" }, { status: 400 });

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return NextResponse.json({ error: "صورة التحويل مش صالحة" }, { status: 400 });

  const now = new Date();
  const updated = await db.transaction(async (tx) => {
    const current = await tx.first("enrollments", { id: enrollment.id });
    if (!current || current.status === "cancelled" || current.paymentStatus === "confirmed" || current.studentId !== enrollment.studentId) return null;
    await tx.insert("paymentProofs", {
      enrollmentId: enrollment.id, studentId: current.studentId, senderNumber, mime, data, updatedAt: now,
    }, "merge");
    const [row] = await tx.update("enrollments", { id: current.id }, {
      paymentStatus: "pending_review",
      paymentRecipientNumber: brand.paymentPhone,
      paymentSenderNumber: senderNumber,
      paymentSubmittedAt: now,
      paymentReviewedAt: null,
      paymentNote: "",
    });
    return row;
  });
  if (!updated) return NextResponse.json({ error: "حالة الدفع اتغيّرت. حدّث الصفحة وجرّب تاني." }, { status: 409 });

  return NextResponse.json({
    enrollment: { id: updated.id, code: updated.code, paymentStatus: updated.paymentStatus },
    payment: paymentSummary(updated, true),
  }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
