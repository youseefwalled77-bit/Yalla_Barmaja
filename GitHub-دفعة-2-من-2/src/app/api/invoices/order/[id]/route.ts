import { NextResponse } from "next/server";
import { db } from "@/db";
import { isAdmin } from "@/lib/admin";
import { getCurrentStudent } from "@/lib/auth";
import { brand } from "@/lib/brand";
import { invoiceNumber } from "@/lib/invoices";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = await db.first("orders", { id: Number(id) });
  if (!row) return NextResponse.json({ error: "الطلب مش موجود" }, { status: 404 });

  const url = new URL(req.url);
  const code = (url.searchParams.get("code") || "").trim().toUpperCase();
  const phoneDigits = (url.searchParams.get("phone") || "").replace(/\D/g, "");
  const student = await getCurrentStudent();
  const allowed =
    isAdmin(req) ||
    (student && row.studentId === student.id) ||
    (code === row.code && phoneDigits.slice(-10) === row.phone.replace(/\D/g, "").slice(-10));
  if (!allowed) return NextResponse.json({ error: "غير مصرّح بعرض الفاتورة" }, { status: 401 });

  const items = await db.list("orderItems", { orderId: row.id });
  return NextResponse.json(
    {
      invoice: {
        kind: "order",
        number: invoiceNumber("YL-ORD", row.id, new Date(row.createdAt)),
        issuedAt: row.createdAt,
        buyer: row.customerName,
        buyerPhone: row.phone,
        city: row.city,
        address: row.address,
        items: items.map((i) => ({ title: i.productTitle, quantity: i.quantity, price: i.price })),
        subtotal: row.subtotal,
        deliveryFee: row.deliveryFee,
        total: row.total,
        bookingCode: row.code,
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
