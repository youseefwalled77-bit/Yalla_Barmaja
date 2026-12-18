import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { createStudentSession, normalizePhone } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const studentPhone = normalizePhone(body.studentPhone);
    const password = String(body.password || "");
    if (!studentPhone || !password) {
      return NextResponse.json({ error: "اكتب رقم الطالب وكلمة المرور" }, { status: 400 });
    }

    const student = await db.first("students", { studentPhone });
    if (!student || !(await bcrypt.compare(password, student.passwordHash))) {
      return NextResponse.json({ error: "رقم الطالب أو كلمة المرور غير صحيح" }, { status: 401 });
    }
    if (student.status === "banned") {
      return NextResponse.json({ error: "الحساب ده محظور. تواصل مع الإدارة لو عندك استفسار." }, { status: 403 });
    }

    await createStudentSession(student.id);
    return NextResponse.json({
      student: {
        id: student.id,
        fullName: student.fullName,
        studentPhone: student.studentPhone,
        parentPhone: student.parentPhone,
        age: student.age,
        createdAt: student.createdAt,
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "حصلت مشكلة وإحنا بنسجّل دخولك. جرّب تاني." }, { status: 500 });
  }
}
