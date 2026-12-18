import { NextResponse } from "next/server";
import { db } from "@/db";
import { isAdmin } from "@/lib/admin";
import { normalizePhone } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  const rows = await db.list("blockedPhones", undefined, { order: [["createdAt", "desc"]] });
  return NextResponse.json({ blockedPhones: rows }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const phone = normalizePhone(b.phone);
  if (!phone) return NextResponse.json({ error: "اكتب رقم صحيح" }, { status: 400 });
  const [row] = await db.insert("blockedPhones", { phone, reason: String(b.reason || "حظر يدوي من الإدارة").slice(0, 500) }, "ignore");
  if (!row) return NextResponse.json({ error: "الرقم ده محظور بالفعل" }, { status: 409 });
  return NextResponse.json({ blockedPhone: row }, { status: 201 });
}
