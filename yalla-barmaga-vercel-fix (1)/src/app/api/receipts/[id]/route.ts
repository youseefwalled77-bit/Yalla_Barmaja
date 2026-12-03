import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { subscriptions } from "@/db/schema";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";
const ROOT = path.join(process.cwd(), "var", "uploads");

/** الأدمن بس يشوف إيصال طلب اشتراك */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireRole("admin");
  if (!admin) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  const { id } = await params;
  const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.id, Number(id))).limit(1);
  if (!sub?.receiptPath) return NextResponse.json({ error: "مفيش إيصال" }, { status: 404 });
  const abs = path.join(ROOT, sub.receiptPath);
  if (!abs.startsWith(ROOT)) return NextResponse.json({ error: "مسار غلط" }, { status: 400 });
  try {
    const buf = await readFile(abs);
    const type = abs.endsWith(".png") ? "image/png" : abs.endsWith(".webp") ? "image/webp" : "image/jpeg";
    return new NextResponse(buf, { headers: { "Content-Type": type } });
  } catch {
    return NextResponse.json({ error: "الملف مش موجود" }, { status: 404 });
  }
}
