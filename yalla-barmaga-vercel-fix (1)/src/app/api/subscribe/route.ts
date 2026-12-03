import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { db } from "@/db";
import { packageSlots, packages, subscriptions, trialBookings } from "@/db/schema";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";
const UPLOAD_DIR = path.join(process.cwd(), "var", "uploads", "receipts");

/** طلب اشتراك مدفوع + صورة إيصال التحويل — الحالة قيد المراجعة لحد ما الأدمن يوافق */
export async function POST(req: Request) {
  const user = await requireRole("student");
  if (!user) return NextResponse.json({ error: "سجّل دخول كطالب الأول" }, { status: 401 });

  const fd = await req.formData();
  const packageId = Number(fd.get("packageId"));
  const slotId = Number(fd.get("slotId"));
  const receipt = fd.get("receipt");

  if (!Number.isInteger(packageId) || !Number.isInteger(slotId))
    return NextResponse.json({ error: "اختار الباقة والمعاد" }, { status: 400 });
  if (!(receipt instanceof File) || receipt.size === 0)
    return NextResponse.json({ error: "ارفع صورة إيصال التحويل" }, { status: 400 });
  if (receipt.size > 4 * 1024 * 1024)
    return NextResponse.json({ error: "صورة الإيصال كبيرة أوي (٤ ميجا أقصى حاجة)" }, { status: 400 });
  if (!/image\/(png|jpe?g|webp)/.test(receipt.type))
    return NextResponse.json({ error: "الإيصال لازم يكون صورة PNG أو JPG" }, { status: 400 });

  // لازم يكون حضر الحصة المجانية الأول
  const [trial] = await db
    .select({ id: trialBookings.id })
    .from(trialBookings)
    .where(and(eq(trialBookings.studentId, user.id), eq(trialBookings.status, "attended")))
    .limit(1);
  if (!trial)
    return NextResponse.json({ error: "احضر الحصة المجانية الأول وبعدين اشترك" }, { status: 403 });

  const [pkg] = await db.select().from(packages).where(eq(packages.id, packageId)).limit(1);
  if (!pkg || !pkg.active || pkg.grade !== user.grade || pkg.track !== user.track)
    return NextResponse.json({ error: "الباقة دي مش لصفك وشعبتك" }, { status: 403 });
  const [slot] = await db.select().from(packageSlots).where(eq(packageSlots.id, slotId)).limit(1);
  if (!slot || slot.packageId !== packageId || !slot.active)
    return NextResponse.json({ error: "المعاد مش تابع للباقة دي" }, { status: 400 });

  const [existing] = await db
    .select({ id: subscriptions.id, status: subscriptions.status })
    .from(subscriptions)
    .where(and(eq(subscriptions.studentId, user.id), eq(subscriptions.packageId, packageId), eq(subscriptions.slotId, slotId)))
    .limit(1);
  if (existing && (existing.status === "pending" || existing.status === "approved"))
    return NextResponse.json({ error: "عندك طلب اشتراك بالفعل على الباقة والمعاد ده" }, { status: 409 });

  let receiptPath: string | null = null;
  try {
    await mkdir(UPLOAD_DIR, { recursive: true });
    const ext = receipt.type.includes("png") ? "png" : receipt.type.includes("webp") ? "webp" : "jpg";
    const fname = `receipt-${user.id}-${Date.now()}.${ext}`;
    await writeFile(path.join(UPLOAD_DIR, fname), Buffer.from(await receipt.arrayBuffer()));
    receiptPath = `receipts/${fname}`;
  } catch {
    return NextResponse.json({ error: "مش قادرين نستلم الصورة — جرب تاني" }, { status: 500 });
  }

  try {
    await db.transaction(async (tx) => {
      await tx.execute(sql`select assert_slot_capacity(${slotId})`);
      await tx.insert(subscriptions).values({ studentId: user.id, packageId, slotId, receiptPath, status: "pending" });
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (msg.includes("full")) return NextResponse.json({ error: "المعاد ده اتكمل — اختار معاد تاني" }, { status: 409 });
    return NextResponse.json({ error: "حصل خطأ — جرب تاني" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
