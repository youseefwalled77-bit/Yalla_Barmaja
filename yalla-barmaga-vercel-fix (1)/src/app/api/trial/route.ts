import { NextResponse } from "next/server";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { packageSlots, packages, trialBookings } from "@/db/schema";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** حجز الحصة المجانية — مرة واحدة لكل طالب، والسعة متقفلة من الداتابيز */
export async function POST(req: Request) {
  const user = await requireRole("student");
  if (!user) return NextResponse.json({ error: "سجّل دخول كطالب الأول" }, { status: 401 });

  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "الطلب مش مظبوط" }, { status: 400 });
  }
  const slotId = Number(b.slotId);
  if (!Number.isInteger(slotId) || slotId < 1)
    return NextResponse.json({ error: "اختار معاد الأول" }, { status: 400 });

  // عندك حجز نشط بالفعل؟ (محجوز أو حضر) → ممنوع حجز تاني
  const active = await db
    .select({ id: trialBookings.id, status: trialBookings.status })
    .from(trialBookings)
    .where(and(eq(trialBookings.studentId, user.id), inArray(trialBookings.status, ["reserved", "attended"])));
  if (active.length > 0)
    return NextResponse.json(
      { error: active[0].status === "attended" ? "أنت حضرت حصتك المجانية بالفعل — تقدر تشترك دلوقتي" : "عندك حجز حصة مجانية مستني — احضرها الأول" },
      { status: 409 },
    );

  // المعاد لازم يكون لنفس صف وشعبة الطالب (مش فلترة واجهة بس)
  const [slot] = await db.select().from(packageSlots).where(eq(packageSlots.id, slotId)).limit(1);
  if (!slot || !slot.active) return NextResponse.json({ error: "المعاد ده مش متاح" }, { status: 404 });
  const [pkg] = await db.select().from(packages).where(eq(packages.id, slot.packageId)).limit(1);
  if (!pkg || !pkg.active || pkg.grade !== user.grade || pkg.track !== user.track)
    return NextResponse.json({ error: "الباقة دي مش لصفك وشعبتك" }, { status: 403 });

  try {
    await db.transaction(async (tx) => {
      // قفل الصف وفحص السعة جوّه الداتابيز نفسها
      await tx.execute(sql`select assert_slot_capacity(${slotId})`);
      await tx.insert(trialBookings).values({ studentId: user.id, slotId, status: "reserved" });
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (msg.includes("full")) return NextResponse.json({ error: "المعاد ده اتكمل — اختار معاد تاني" }, { status: 409 });
    return NextResponse.json({ error: "حصل خطأ وإحنا بنحجز — جرب تاني" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
