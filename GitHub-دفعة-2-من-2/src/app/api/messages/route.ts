import { NextResponse } from "next/server";
import { db } from "@/db";
import { isAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  const rows = await db.list("contactMessages", undefined, { order: [["createdAt", "desc"]] });
  return NextResponse.json({ messages: rows });
}

export async function POST(req: Request) {
  try {
    const b = await req.json();
    const name = String(b.name || "").trim();
    const phone = String(b.phone || "").trim();
    const message = String(b.message || "").trim();
    if (name.length < 2 || phone.replace(/\D/g, "").length < 10 || message.length < 4)
      return NextResponse.json({ error: "كمّل الاسم ورقم الموبايل ورسالتك من فضلك" }, { status: 400 });
    const [row] = await db.insert("contactMessages", { name: name.slice(0, 120), phone: phone.slice(0, 40), message: message.slice(0, 1500) });
    return NextResponse.json({ message: row }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "حصلت مشكلة، جرّب تاني" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  const b = await req.json();
  await db.update("contactMessages", { id: Number(b.id) }, { isRead: "yes" });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  await db.remove("contactMessages", { id: Number(b.id) });
  return NextResponse.json({ ok: true });
}
