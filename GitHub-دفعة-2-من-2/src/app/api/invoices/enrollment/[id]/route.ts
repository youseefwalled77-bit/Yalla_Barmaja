import { NextResponse } from "next/server";
import { db } from "@/db";
import { invoiceNumber } from "@/lib/invoices";
import { isAdmin } from "@/lib/admin";
import { getCurrentStudent } from "@/lib/auth";
import { brand } from "@/lib/brand";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = await db.first("enrollments", { id: Number(id) });
  if (!row) return NextResponse.json({ error: "الحجز مش موجود" }, { status: 404 });

  const url = new URL(req.url);
  const code = (url.searchParams.get("code") || "").trim().toUpperCase();
  const phoneDigits = (url.searchParams.get("phone") || "").replace(/\D/g, "");
  const student = await getCurrentStudent();
  const allowed =
    isAdmin(req) ||
    (student && row.studentId === student.id) ||
    (code === row.code && phoneDigits.slice(-10) === row.phone.replace(/\D/g, "").slice(-10));
  if (!allowed) return NextResponse.json({ error: "غير مصرّح بعرض الفاتورة" }, { status: 401 });

  return NextResponse.json(
    {
      invoice: {
        kind: "course",
        number: invoiceNumber("YL-INV", row.id, new Date(row.createdAt)),
        issuedAt: row.createdAt,
        buyer: row.studentName,
        buyerPhone: row.phone,
        items: [{ title: row.courseTitle, quantity: 1, price: row.price }],
        subtotal: row.price,
        deliveryFee: 0,
        total: row.price,
        bookingCode: row.code,
        bookingType: row.bookingType,
        paymentStatus: row.paymentStatus,
        paymentRecipient: row.paymentRecipientNumber || brand.paymentPhone,
        paymentSender: row.paymentSenderNumber,
        paymentNote: row.paymentNote,
        status: row.status,
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
