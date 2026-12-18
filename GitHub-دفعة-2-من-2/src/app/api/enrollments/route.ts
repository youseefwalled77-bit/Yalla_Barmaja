import { NextResponse } from "next/server";
import { db } from "@/db";
import { courseBySlug } from "@/db/catalogue";
import { isDuplicate, type Row } from "@/db/model";
import { getCurrentStudent } from "@/lib/auth";
import { brand } from "@/lib/brand";
import { isAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

function makeCode() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `YLA-${s}`;
}

export async function GET(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  const rows = await db.list("enrollments", undefined, { order: [["createdAt", "desc"]] });
  return NextResponse.json({ enrollments: rows });
}

export async function POST(req: Request) {
  try {
    const b = await req.json();
    const account = await getCurrentStudent();
    const studentName = account?.fullName || String(b.studentName || "").trim();
    const phone = account?.parentPhone || String(b.phone || "").trim();
    const age = account?.age ?? Number(b.age);
    const course = await courseBySlug(String(b.courseSlug || ""), true);
    const bookingType = b.bookingType === "course" ? "course" : "trial";

    if (studentName.length < 2) return NextResponse.json({ error: "اكتب اسم الطالب من فضلك" }, { status: 400 });
    if (phone.replace(/\D/g, "").length < 10)
      return NextResponse.json({ error: "رقم الموبايل شكله مش مظبوط، راجعه من فضلك" }, { status: 400 });
    if (!age || age < 5 || age > 70) return NextResponse.json({ error: "اكتب السن بشكل صحيح" }, { status: 400 });
    if (!course) return NextResponse.json({ error: "اختار كورس من القائمة" }, { status: 400 });

    // referral discount: 10% off paid bookings when a valid friend code is used
    let referralCode = "";
    let referrerId: number | null = null;
    let price = bookingType === "trial" ? 0 : course.price;
    const rawReferral = String(b.referralCode || "").trim().toUpperCase();
    if (bookingType !== "trial" && rawReferral) {
      const referrer = await db.first("students", { referralCode: rawReferral });
      if (referrer && referrer.id !== account?.id && referrer.status === "active") {
        referralCode = referrer.referralCode;
        referrerId = referrer.id;
        price = Math.max(0, Math.round(price * 0.9));
      }
    }

    let row: Row<"enrollments"> | undefined;
    for (let attempt = 0; attempt < 4 && !row; attempt++) {
      try {
        [row] = await db.insert("enrollments", {
            studentId: account?.id ?? null,
            code: makeCode(),
            studentName,
            guardianName: String(b.guardianName || "").trim().slice(0, 120),
            phone: phone.slice(0, 40),
            email: String(b.email || "").trim().slice(0, 160),
            age,
            courseSlug: course.slug,
            courseTitle: course.title,
            bookingType,
            level: String(b.level || "من الصفر").slice(0, 60),
            preferredDate: String(b.preferredDate || "").slice(0, 40),
            preferredTime: String(b.preferredTime || "").slice(0, 40),
            notes: String(b.notes || "").trim().slice(0, 800),
            price,
            referralCode,
            referrerId: referrerId ?? undefined,
            paymentStatus: "not_submitted",
            paymentRecipientNumber: brand.paymentPhone,
        });
      } catch (e) {
        if (!isDuplicate(e) || attempt === 3) throw e;
      }
    }
    if (row && referrerId) {
      const referrer = await db.first("students", { id: referrerId });
      if (referrer) {
        await db.update("students", { id: referrerId }, { xp: referrer.xp + 100, referralsCount: referrer.referralsCount + 1 });
      }
    }
    return NextResponse.json({ enrollment: row, referralApplied: Boolean(referralCode) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "حصلت مشكلة وإحنا بنحفظ الحجز، جرّب تاني" }, { status: 500 });
  }
}

/** Student looks up their own booking with code + phone */
export async function PUT(req: Request) {
  try {
    const b = await req.json();
    const code = String(b.code || "").trim().toUpperCase();
    const phoneDigits = String(b.phone || "").replace(/\D/g, "");
    if (!code || phoneDigits.length < 10)
      return NextResponse.json({ error: "اكتب كود الحجز ورقم الموبايل" }, { status: 400 });
    const row = await db.first("enrollments", { code });
    if (!row || row.phone.replace(/\D/g, "").slice(-10) !== phoneDigits.slice(-10))
      return NextResponse.json({ error: "مش لاقيين حجز بالبيانات دي. راجع الكود ورقم الموبايل." }, { status: 404 });
    return NextResponse.json({ enrollment: row });
  } catch {
    return NextResponse.json({ error: "حصلت مشكلة، جرّب تاني" }, { status: 500 });
  }
}
