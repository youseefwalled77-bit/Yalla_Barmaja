import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { attendance, classSessions, packageSlots, packages, reports, subscriptions, users } from "@/db/schema";
import { currentUser, isGuardianSession } from "@/lib/auth";
import PrintButton from "@/components/PrintButton";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Badge, Card, Empty } from "@/components/ui";

export const dynamic = "force-dynamic";

const SUB_LABEL: Record<string, string> = { pending: "قيد المراجعة", approved: "مقبول", rejected: "مرفوض" };

/** تقرير ولي الأمر — قراءة فقط + طباعة */
export default async function ParentPage() {
  const user = await currentUser();
  if (!user) {
    return (
      <>
        <Navbar />
        <main className="mx-auto max-w-md px-4 py-24 text-center">
          <Empty text="سجّل دخول برقم ولي الأمر عشان تشوف تقارير ابنك." />
          <Link href="/login" className="mt-6 inline-block rounded-xl bg-brand px-6 py-3 font-black text-onbrand">
            تسجيل الدخول
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  if (user.role !== "student") {
    return (
      <>
        <Navbar />
        <main className="mx-auto max-w-md px-4 py-24 text-center">
          <Empty text="الصفحة دي لأولياء الأمور والطلاب بس." />
        </main>
        <Footer />
      </>
    );
  }

  // الدخول برقم ولي الأمر (جلسة موقّعة) = كل الأبناء المرتبطين بالرقم. الدخول برقم الطالب = بياناته هو بس.
  const viaGuardian = await isGuardianSession();
  const kids = viaGuardian && user.guardianPhone
    ? await db.select().from(users).where(and(eq(users.guardianPhone, user.guardianPhone), eq(users.role, "student")))
    : await db.select().from(users).where(eq(users.id, user.id));
  const kidsData = [];
  for (const kid of kids) {
    const reps = await db.select().from(reports).where(eq(reports.studentId, kid.id)).orderBy(desc(reports.month));
    const subs = await db
      .select({ status: subscriptions.status, pkgTitle: packages.title, day: packageSlots.day, time: packageSlots.time })
      .from(subscriptions)
      .innerJoin(packages, eq(subscriptions.packageId, packages.id))
      .innerJoin(packageSlots, eq(subscriptions.slotId, packageSlots.id))
      .where(eq(subscriptions.studentId, kid.id))
      .orderBy(desc(subscriptions.createdAt));
    const att = await db
      .select({ present: attendance.present, date: classSessions.date, pkgTitle: packages.title })
      .from(attendance)
      .innerJoin(classSessions, eq(attendance.sessionId, classSessions.id))
      .innerJoin(packageSlots, eq(classSessions.slotId, packageSlots.id))
      .innerJoin(packages, eq(packageSlots.packageId, packages.id))
      .where(eq(attendance.studentId, kid.id))
      .orderBy(desc(classSessions.date));
    kidsData.push({ kid, reps, subs, att });
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-12">
        <div className="no-print flex items-center justify-between gap-3">
          <h1 className="text-3xl font-black">تقارير ولي الأمر</h1>
          <PrintButton />
        </div>
        <p className="no-print mt-2 text-sm text-mut">صفحة قراءة فقط — كل البيانات من سجلات المنصة الحقيقية.</p>
        {!viaGuardian && (
          <p className="no-print mt-2 rounded-xl bg-brand/10 p-3 text-xs font-bold text-branddeep">
            أنت داخل برقم الطالب فبتشوف بياناته هو بس. ولي الأمر يدخل برقمه عشان يشوف كل أبنائه.
          </p>
        )}

        {kidsData.length === 0 && (
          <div className="mt-8">
            <Empty text="مفيش طلاب مرتبطين بالرقم ده لسه." />
          </div>
        )}

        {kidsData.map(({ kid, reps, subs, att }) => (
          <section key={kid.id} className="mt-8 space-y-4">
            <Card>
              <h2 className="text-2xl font-black text-ink">{kid.name}</h2>
              <p className="mt-1 text-sm text-mut">{kid.grade} — شعبة {kid.track}</p>
              <div className="mt-4">
                <h3 className="font-black text-ink">حالة الاشتراك والمعاد</h3>
                {subs.length === 0 ? (
                  <p className="mt-2 text-sm text-mut">لسه مفيش طلب اشتراك.</p>
                ) : (
                  <ul className="mt-2 space-y-2 text-sm">
                    {subs.map((s, i) => (
                      <li key={i} className="flex flex-wrap items-center gap-2">
                        <Badge tone={s.status === "approved" ? "ok" : s.status === "rejected" ? "bad" : "warn"}>{SUB_LABEL[s.status]}</Badge>
                        <span className="font-bold text-ink">{s.pkgTitle}</span>
                        <span className="text-mut">— {s.day} {s.time}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="mt-4">
                <h3 className="font-black text-ink">الحضور والغياب</h3>
                {att.length === 0 ? (
                  <p className="mt-2 text-sm text-mut">لسه مفيش حضور متسجل.</p>
                ) : (
                  <>
                    <p className="mt-2 text-sm text-mut">
                      حضر <b className="text-ink">{att.filter((a) => a.present).length}</b> حصة • غاب <b className="text-ink">{att.filter((a) => !a.present).length}</b> حصة
                    </p>
                    <ul className="mt-2 space-y-1 text-sm">
                      {att.slice(0, 8).map((a, i) => (
                        <li key={i} className="flex flex-wrap items-center gap-2">
                          <Badge tone={a.present ? "ok" : "bad"}>{a.present ? "حاضر" : "غايب"}</Badge>
                          <span className="text-mut">{a.pkgTitle} — <span dir="ltr">{a.date}</span></span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </Card>

            {reps.length === 0 ? (
              <Empty text="لسه مفيش تقارير شهرية لابنك — أول ما المدرس يكتب تقرير هيظهر هنا." />
            ) : (
              reps.map((r) => (
                <Card key={r.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-black text-ink">تقرير شهر <span dir="ltr">{r.month}</span></h3>
                    <Badge tone="brand">يلا برمجه</Badge>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {[["درجة التفاعل", r.interaction], ["درجة الواجب", r.homework], ["درجة الاختبار", r.exam]].map(([l, v]) => (
                      <div key={l as string} className="rounded-xl bg-panel2 p-3 text-center">
                        <p className="text-xs font-bold text-mut">{l as string}</p>
                        <p className="font-mono text-2xl font-black text-branddeep">{v as number}/100</p>
                      </div>
                    ))}
                  </div>
                  {r.notes && (
                    <p className="mt-3 rounded-xl border border-line p-3 text-sm leading-relaxed text-mut">ملاحظات المدرس: {r.notes}</p>
                  )}
                </Card>
              ))
            )}
          </section>
        ))}
      </main>
      <Footer />
    </>
  );
}
