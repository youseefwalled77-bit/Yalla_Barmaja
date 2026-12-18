import { NextResponse } from "next/server";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { isAdmin } from "@/lib/admin";
import { normalizePaymentStatus } from "@/lib/payment";

export const dynamic = "force-dynamic";

const STATUSES = ["new", "contacted", "confirmed", "delivered", "cancelled"];

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  const { id } = await params;
  const b = await req.json().catch(() => ({}));
  const updates: Partial<typeof orders.$inferInsert> = {};

  if (b.status !== undefined) {
    if (!STATUSES.includes(b.status)) return NextResponse.json({ error: "حالة غير صالحة" }, { status: 400 });
    updates.status = b.status;
  }
  if (b.paymentStatus !== undefined) {
    const paymentStatus = normalizePaymentStatus(b.paymentStatus);
    if (!paymentStatus) return NextResponse.json({ error: "حالة دفع غير صالحة" }, { status: 400 });
    updates.paymentStatus = paymentStatus;
    if (paymentStatus === "confirmed") {
      updates.paymentReviewedAt = new Date();
      updates.paymentNote = String(b.paymentNote || "تم تأكيد الدفع").slice(0, 500);
      if (!updates.status) updates.status = "confirmed";
    } else if (paymentStatus === "rejected") {
      updates.paymentReviewedAt = new Date();
      updates.paymentNote = String(b.paymentNote || "الدفع محتاج تعديل — ارفع صورة أوضح").slice(0, 500);
    } else if (paymentStatus === "not_submitted") {
      updates.paymentReviewedAt = null;
      updates.paymentNote = "";
    }
  }
  if (!Object.keys(updates).length) return NextResponse.json({ error: "مفيش حاجة تتحدّث" }, { status: 400 });

  const [row] = await db.update("orders", { id: Number(id) }, updates);
  if (!row) return NextResponse.json({ error: "الطلب مش موجود" }, { status: 404 });
  return NextResponse.json({ order: row });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  const { id } = await params;
  await db.remove("orders", { id: Number(id) });
  return NextResponse.json({ ok: true });
}
