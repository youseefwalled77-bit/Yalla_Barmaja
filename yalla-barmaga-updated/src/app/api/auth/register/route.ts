import { NextResponse } from "next/server";
import { eq, or } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, clientIp, rateLimit } from "@/lib/auth";
import { EG_PHONE, GRADES, TRACKS, isPrimary, nameParts } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!rateLimit(`reg:${clientIp(req)}`, 5, 60_000))
    return NextResponse.json({ error: "محاولات كتير أوي — استنى دقيقة وجرب تاني" }, { status: 429 });

  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "الطلب مش مظبوط" }, { status: 400 });
  }

  const name = String(b.name ?? "").trim();
  const grade = String(b.grade ?? "").trim();
  const track = String(b.track ?? "").trim();
  const studentPhone = String(b.studentPhone ?? "").trim();
  const guardianPhone = String(b.guardianPhone ?? "").trim();
  const password = String(b.password ?? "");

  const errs: Record<string, string> = {};
  if (nameParts(name).length < 4) errs.name = "اكتب اسمك رباعي يا بطل (٤ أجزاء على الأقل)";
  if (!(GRADES as readonly string[]).includes(grade)) errs.grade = "اختار صفك من القائمة";
  if (!(TRACKS as readonly string[]).includes(track)) errs.track = "اختار الشعبة: عربي أو لغات";
  if (!EG_PHONE.test(guardianPhone)) errs.guardianPhone = "رقم ولي الأمر لازم يكون مصري ١١ رقم ويبدأ بـ 010/011/012/015";
  if (!isPrimary(grade)) {
    if (!EG_PHONE.test(studentPhone)) errs.studentPhone = "رقمك لازم يكون مصري ١١ رقم ويبدأ بـ 010/011/012/015";
    else if (studentPhone === guardianPhone) errs.studentPhone = "رقمك لازم يختلف عن رقم ولي الأمر";
  }
  if (password.length < 6) errs.password = "الباسورد ٦ حروف أو أرقام على الأقل";
  if (Object.keys(errs).length) return NextResponse.json({ errors: errs }, { status: 400 });

  // منع التكرار: رقم الطالب unique، ورقم ولي الأمر ممكن يتكرر للأخوة
  if (!isPrimary(grade) && studentPhone) {
    const [dup] = await db.select({ id: users.id }).from(users).where(eq(users.studentPhone, studentPhone)).limit(1);
    if (dup) return NextResponse.json({ errors: { studentPhone: "الرقم ده متسجل بالفعل عندنا" } }, { status: 409 });
  }

  const [user] = await db
    .insert(users)
    .values({
      role: "student",
      name,
      grade,
      track,
      studentPhone: isPrimary(grade) ? null : studentPhone,
      guardianPhone,
      passwordHash: hashPassword(password),
    })
    .returning({ id: users.id });

  return NextResponse.json({ ok: true, id: user.id });
}
