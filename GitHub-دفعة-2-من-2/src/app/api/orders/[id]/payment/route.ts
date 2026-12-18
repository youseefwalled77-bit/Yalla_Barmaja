import { NextResponse } from "next/server";
import { db } from "@/db";
import { isAdmin } from "@/lib/admin";
import { getCurrentStudent, normalizePhone } from "@/lib/auth";
import { brand } from "@/lib/brand";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };
const MIMES = ["image/jpeg", "image/png", "image/webp"];

export async function GET(req: Request, { params }: Ctx) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  const { id } = await params;
  const order = await db.first("orders", { id: Number(id) });
  if (!order) return NextResponse.json({ error: "الطلب مش موجود" }, { status: 404 });
  const proof = await db.transaction((tx) => tx.first("orderProofs", { orderId: order.id }));
  if (!proof) return NextResponse.json({ error: "مفيش صورة تحويل مرفوعة" }, { status: 404 });
  return NextResponse.json(
    {
      order: { id: order.id, code: order.code, paymentStatus: order.paymentStatus },
      proof: { senderNumber: proof.senderNumber, mime: proof.mime, data: proof.data, createdAt: proof.createdAt, updatedAt: proof.updatedAt },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const order = await db.first("orders", { id: Number(id) });
  if (!order) return NextResponse.json({ error: "الطلب مش موجود" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const student = await getCurrentStudent();
  const code = String(body.code || "").trim().toUpperCase();
  const phoneDigits = String(body.phone || "").replace(/\D/g, "");

  if (order.studentId) {
    if (!student || student.id !== order.studentId) {
      return NextResponse.json({ error: "سجّل دخولك الأول عشان ترفع إثبات الدفع" }, { status: 401 });
    }
  } else if (!code || code !== order.code || phoneDigits.slice(-10) !== order.phone.replace(/\D/g, "").slice(-10)) {
    return NextResponse.json({ error: "اكتب كود الطلب ورقم الموبايل اللي طلبت بيهم" }, { status: 401 });
  }

  if (order.status === "cancelled") return NextResponse.json({ error: "الطلب ده ملغي" }, { status: 400 });
  if (order.paymentStatus === "confirmed") return NextResponse.json({ error: "الدفع مؤكّد بالفعل" }, { status: 400 });

  const senderNumber = normalizePhone(body.senderNumber);
  const mime = String(body.mime || "");
  const data = String(body.data || "");
  if (!senderNumber) return NextResponse.json({ error: "اكتب رقم المرسل اللي حوّلت منه بشكل صحيح" }, { status: 400 });
  if (!MIMES.includes(mime)) return NextResponse.json({ error: "صورة التحويل لازم تكون JPG أو PNG أو WebP" }, { status: 400 });
  if (!data || data.length > 7_000_000) return NextResponse.json({ error: "صورة التحويل كبيرة جداً، جرّب صورة أصغر من 5 ميجا" }, { status: 400 });

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return NextResponse.json({ error: "صورة التحويل مش صالحة" }, { status: 400 });

  const now = new Date();
  const updated = await db.transaction(async (tx) => {
    const current = await tx.first("orders", { id: order.id });
    if (!current || current.status === "cancelled" || current.paymentStatus === "confirmed" || current.studentId !== order.studentId) return null;
    await tx.insert("orderProofs", {
      orderId: order.id, studentId: current.studentId, senderNumber, mime, data, updatedAt: now,
    }, "merge");
    const [row] = await tx.update("orders", { id: current.id }, {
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

  return NextResponse.json(
    { order: { id: updated.id, code: updated.code, paymentStatus: updated.paymentStatus } },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
