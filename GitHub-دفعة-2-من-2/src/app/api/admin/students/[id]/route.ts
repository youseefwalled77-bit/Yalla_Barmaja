import { NextResponse } from "next/server";
import { db } from "@/db";
import { isAdmin } from "@/lib/admin";
import { normalizePhone } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  const { id } = await params;
  const studentId = Number(id);
  if (!Number.isInteger(studentId)) return NextResponse.json({ error: "معرّف غير صالح" }, { status: 400 });

  const b = await req.json().catch(() => ({}));
  const action = String(b.action || "");
  if (action !== "ban" && action !== "unban") return NextResponse.json({ error: "إجراء غير معروف" }, { status: 400 });
  const updated = await db.transaction(async (tx) => {
    const student = await tx.first("students", { id: studentId });
    if (!student) return null;
    const phone = normalizePhone(student.studentPhone);
    const changes = action === "ban"
      ? { status: "banned", bannedAt: new Date(), banReason: String(b.reason || "مخالفة لقواعد المنصة").slice(0, 500) }
      : { status: "active", bannedAt: null, banReason: "" };
    const [result] = await tx.update("students", { id: studentId }, changes);
    if (action === "ban") {
      await tx.remove("studentSessions", { studentId });
      if (phone) await tx.insert("blockedPhones", { phone, reason: `حظر حساب: ${student.fullName}` }, "ignore");
    } else if (phone) {
      await tx.remove("blockedPhones", { phone });
    }
    const { id, fullName, studentPhone, parentPhone, age, status, bannedAt, banReason, createdAt } = result;
    return { id, fullName, studentPhone, parentPhone, age, status, bannedAt, banReason, createdAt };
  });
  if (!updated) return NextResponse.json({ error: "الطالب مش موجود" }, { status: 404 });
  return NextResponse.json({ student: updated });
}

export async function DELETE(req: Request, { params }: Ctx) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  const { id } = await params;
  await db.remove("students", { id: Number(id) });
  return NextResponse.json({ ok: true });
}
