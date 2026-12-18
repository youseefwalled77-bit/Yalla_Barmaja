import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { isDuplicate } from "@/db/model";
import { createStudentSession, normalizePhone, publicStudent } from "@/lib/auth";
import { makeReferralCode } from "@/lib/gamify";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const fullName = String(body.fullName || "").trim().replace(/\s+/g, " ");
    const studentPhone = normalizePhone(body.studentPhone);
    const parentPhone = normalizePhone(body.parentPhone);
    const age = Number(body.age);
    const password = String(body.password || "");

    if (fullName.length < 2 || fullName.length > 120) {
      return NextResponse.json({ error: "اكتب اسم الطالب بشكل صحيح (حرفين على الأقل)" }, { status: 400 });
    }
    if (!studentPhone) return NextResponse.json({ error: "اكتب رقم موبايل الطالب بشكل صحيح" }, { status: 400 });
    if (!parentPhone) return NextResponse.json({ error: "اكتب رقم ولي الأمر بشكل صحيح" }, { status: 400 });
    if (!Number.isInteger(age) || age < 5 || age > 70) {
      return NextResponse.json({ error: "السن لازم يكون من 5 إلى 70 سنة" }, { status: 400 });
    }
    if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
      return NextResponse.json({ error: "كلمة المرور لازم تكون 8 أحرف على الأقل، وما تكونش طويلة جداً" }, { status: 400 });
    }

    const blocked = await db.first("blockedPhones", { phone: studentPhone });
    if (blocked) {
      return NextResponse.json({ error: "الرقم ده محظور من المنصة ومش هينفع يعمل حساب جديد." }, { status: 403 });
    }

    const existing = await db.first("students", { studentPhone });
    if (existing?.status === "banned") {
      return NextResponse.json({ error: "الحساب المرتبط بالرقم ده محظور. تواصل مع الإدارة لو عندك استفسار." }, { status: 403 });
    }
    if (existing) {
      return NextResponse.json({ error: "الرقم ده عليه حساب بالفعل. سجّل دخولك بدل إنشاء حساب جديد." }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    // referral code: unique per student; retry on the rare collision
    let student;
    for (let attempt = 0; attempt < 5 && !student; attempt++) {
      const candidate = makeReferralCode(fullName, Date.now() % 100000 + attempt * 7919);
      try {
        [student] = await db.insert("students", { fullName, studentPhone, parentPhone, age, passwordHash, referralCode: candidate });
      } catch (error) {
        if (attempt === 4 || !isDuplicate(error)) throw error;
      }
    }
    if (!student) throw new Error("تعذر إنشاء كود إحالة فريد");

    await createStudentSession(student.id);
    return NextResponse.json({ student: publicStudent(student) }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (isDuplicate(error)) {
      return NextResponse.json({ error: "الرقم ده عليه حساب بالفعل. سجّل دخولك بدل إنشاء حساب جديد." }, { status: 409 });
    }
    return NextResponse.json({ error: "حصلت مشكلة وإحنا بننشئ الحساب. جرّب تاني بعد شوية." }, { status: 500 });
  }
}
