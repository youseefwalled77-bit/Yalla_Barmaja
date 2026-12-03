import { NextResponse } from "next/server";
import { eq, or } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, verifyPassword, clientIp, rateLimit } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * الدخول برقم الموبايل (رقم الطالب أو رقم ولي الأمر).
 * من غير accountId: يرجع كل الحسابات المرتبطة بالرقم اللي الباسورد بتاعها صح.
 * مع accountId: بيتحقق تاني وينشئ الجلسة.
 */
export async function POST(req: Request) {
  if (!rateLimit(`login:${clientIp(req)}`, 6, 60_000))
    return NextResponse.json({ error: "محاولات دخول كتير — استنى دقيقة وجرب تاني" }, { status: 429 });

  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "الطلب مش مظبوط" }, { status: 400 });
  }

  const phone = String(b.phone ?? "").trim();
  const password = String(b.password ?? "");
  const accountId = b.accountId ? Number(b.accountId) : null;
  if (!phone || !password) return NextResponse.json({ error: "اكتب الرقم والباسورد" }, { status: 400 });

  const candidates = await db
    .select()
    .from(users)
    .where(or(eq(users.studentPhone, phone), eq(users.guardianPhone, phone)));

  // منرجّعش غير الحسابات اللي الباسورد بتاعها صح
  const matched = candidates.filter((u) => verifyPassword(password, u.passwordHash));
  if (matched.length === 0)
    return NextResponse.json({ error: "الرقم أو الباسورد غلط" }, { status: 401 });

  if (accountId === null) {
    if (matched.length === 1) {
      await createSession(matched[0].id, isGuardianLogin(matched[0], phone));
      return NextResponse.json({
        ok: true,
        user: pub(matched[0]),
        viaGuardian: matched[0].guardianPhone === phone && matched[0].role === "student",
      });
    }
    return NextResponse.json({
      needSelect: true,
      accounts: matched.map((u) => ({ id: u.id, name: u.name, role: u.role, grade: u.grade })),
    });
  }

  const chosen = matched.find((u) => u.id === accountId);
  if (!chosen) return NextResponse.json({ error: "الحساب مش موجود ليك" }, { status: 403 });
  await createSession(chosen.id, isGuardianLogin(chosen, phone));
  return NextResponse.json({
    ok: true,
    user: pub(chosen),
    viaGuardian: chosen.guardianPhone === phone && chosen.role === "student",
  });
}

/** الدخول برقم ولي الأمر (مش رقم الطالب نفسه) */
function isGuardianLogin(u: typeof users.$inferSelect, phone: string) {
  return u.role === "student" && u.guardianPhone === phone && u.studentPhone !== phone;
}

function pub(u: typeof users.$inferSelect) {
  return {
    id: u.id,
    role: u.role,
    name: u.name,
    grade: u.grade,
    track: u.track,
    studentPhone: u.studentPhone,
    guardianPhone: u.guardianPhone,
  };
}
