import { NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { classSessions, packageSlots, packages, subscriptions, teachers, trialBookings } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { isValidMeetLink, joinWindow, SUPPORT_PHONE } from "@/lib/site";

export const dynamic = "force-dynamic";

function page(title: string, body: string, status: number) {
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{font-family:system-ui,Tahoma,sans-serif;background:#0b1220;color:#e8eefc;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:16px}
.c{max-width:420px;text-align:center;background:#111a2e;border:1px solid #22304f;border-radius:16px;padding:28px}
a{color:#38bdf8;font-weight:700}</style></head><body><div class="c"><h1 style="font-size:20px">${title}</h1>
<p style="line-height:1.8;color:#b6c3e0">${body}</p><p><a href="/student">الرجوع للوحتي</a></p>
<p style="font-size:13px;color:#8fa0c4">لو محتاج مساعدة كلمنا: <span dir="ltr">${SUPPORT_PHONE}</span></p></div></body></html>`;
  return new NextResponse(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

/**
 * دخول الحصة على Google Meet.
 * لينك الـ Meet عمره ما بيتبعت للمتصفح — السيرفر هو اللي بيتحقق (اشتراك مقبول/حصة مجانية + الوقت)
 * وبعدين يحوّل الطالب للينك. المدرس صاحب الباقة والأدمن يدخلوا في أي وقت.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) return page("سجّل دخول الأول", "لازم تسجل دخول عشان تدخل الحصة.", 401);

  const sessionId = Number(id);
  if (!Number.isInteger(sessionId) || sessionId < 1) return page("الحصة مش موجودة", "الرابط غير صحيح.", 404);

  const [s] = await db
    .select({
      date: classSessions.date,
      meetLink: classSessions.meetLink,
      slotId: classSessions.slotId,
      time: packageSlots.time,
      packageId: packageSlots.packageId,
      teacherId: packages.teacherId,
    })
    .from(classSessions)
    .innerJoin(packageSlots, eq(classSessions.slotId, packageSlots.id))
    .innerJoin(packages, eq(packageSlots.packageId, packages.id))
    .where(eq(classSessions.id, sessionId))
    .limit(1);
  if (!s) return page("الحصة مش موجودة", "الحصة دي اتمسحت أو الرابط غلط.", 404);

  let allowed = false;
  let anyTime = false;
  if (user.role === "admin") {
    allowed = anyTime = true;
  } else if (user.role === "teacher") {
    const [t] = await db.select({ id: teachers.id }).from(teachers).where(eq(teachers.userId, user.id)).limit(1);
    allowed = anyTime = !!t && s.teacherId === t.id;
  } else if (user.role === "student") {
    const [sub] = await db
      .select({ id: subscriptions.id })
      .from(subscriptions)
      .where(and(eq(subscriptions.studentId, user.id), eq(subscriptions.slotId, s.slotId), eq(subscriptions.status, "approved")))
      .limit(1);
    if (sub) allowed = true;
    else {
      const [trial] = await db
        .select({ id: trialBookings.id })
        .from(trialBookings)
        .where(and(eq(trialBookings.studentId, user.id), eq(trialBookings.slotId, s.slotId), inArray(trialBookings.status, ["reserved", "attended"])))
        .limit(1);
      allowed = !!trial;
    }
  }
  if (!allowed) return page("الحصة دي مش ليك", "الحصة متاحة للمشتركين المقبولين في الباقة وأصحاب الحصة المجانية المحجوزة بس.", 403);

  if (!anyTime) {
    const w = joinWindow(s.date, s.time);
    const now = Date.now();
    if (now < w.opensAt) return page("لسه بدري", "زرار الدخول بيتفتح قبل ميعاد الحصة بـ ١٥ دقيقة.", 425);
    if (now > w.endsAt) return page("الحصة خلصت", "ميعاد الحصة دي عدّى.", 410);
  }

  if (!s.meetLink || !isValidMeetLink(s.meetLink))
    return page("لينك الحصة لسه مش جاهز", "المدرس لسه منزلش لينك Google Meet. جرب تاني بعد شوية.", 404);

  return NextResponse.redirect(s.meetLink, 302);
}
