import { NextResponse } from "next/server";
import { db } from "@/db";
import { getCurrentStudent } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const student = await getCurrentStudent();
  if (!student) return NextResponse.json({ error: "سجّل دخولك الأول" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  const rows = await db.list("orders", { studentId: student.id }, { order: [["createdAt", "desc"]] });
  const orders = await Promise.all(rows.map(async (order) => ({ ...order, items: await db.list("orderItems", { orderId: order.id }) })));
  return NextResponse.json({ orders }, { headers: { "Cache-Control": "no-store" } });
}
