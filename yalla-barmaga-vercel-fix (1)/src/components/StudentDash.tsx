"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SUPPORT_PHONE, waUrl } from "@/lib/site";
import { Badge, Btn, Card, Empty, ErrorBox, Field, Loading, Tabs, inputCls } from "./ui";

type Pkg = { id: number; title: string; description: string; price: number; weeks: number; sessionsCount: number; teacherName: string | null };
type Slot = { id: number; packageId: number; day: string; time: string; capacity: number; taken: number };
type Trial = { id: number; status: string; slotDay: string; slotTime: string; pkgTitle: string };
type Sub = { id: number; status: string; pkgTitle: string; slotDay: string; slotTime: string; slotId: number; pkgId: number };
type Session = { id: number; date: string; slotDay: string; slotTime: string; pkgTitle: string; hasLink: boolean; opensAt: number; startsAt: number; endsAt: number };
type FileRow = { id: number; name: string; pkgTitle: string; href: string };
type Report = { id: number; month: string; interaction: number; homework: number; exam: number; notes: string };
type Order = { id: number; status: string; createdAt: Date; governorate: string };
type OrderItem = { order_id: number; title: string; qty: number; price: number };

const TRIAL_LABEL: Record<string, string> = { reserved: "محجوزة", attended: "حضرتها", absent: "غبت عنها", canceled: "اتلغت" };
const SUB_LABEL: Record<string, string> = { pending: "قيد المراجعة", approved: "مقبول", rejected: "مرفوض" };
const ORDER_LABEL: Record<string, string> = { new: "جديد", confirmed: "اتأكد", shipped: "اتشحن", delivered: "اتسلم", canceled: "اتلغى" };

export default function StudentDash(props: {
  user: { name: string; grade: string | null; track: string | null; guardianPhone: string | null; studentPhone: string | null };
  packages: Pkg[];
  slots: Slot[];
  trials: Trial[];
  subs: Sub[];
  sessions: Session[];
  files: FileRow[];
  reports: Report[];
  orders: Order[];
  orderItems: OrderItem[];
  bankInfo: string;
  whatsapp: string;
}) {
  const { user, packages, slots, trials, subs, sessions, files, reports, orders, orderItems, bankInfo } = props;
  const router = useRouter();
  const [tab, setTab] = useState("packages");
  const [slotPick, setSlotPick] = useState<Record<number, number>>({});
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<Record<string, string>>({});
  // ساعة الجهاز بتتحدث كل 20 ثانية عشان زرار الحصة يتفتح لوحده (بعد أول تحميل عشان نتفادى اختلاف الـ hydration)
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 20_000);
    return () => clearInterval(t);
  }, []);

  const activeTrial = trials.find((t) => t.status === "reserved" || t.status === "attended");
  const attendedTrial = trials.some((t) => t.status === "attended");

  async function bookTrial(slotId: number) {
    setBusy(`trial-${slotId}`);
    setMsg({});
    const res = await fetch("/api/trial", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slotId }) });
    const json = await res.json();
    setBusy("");
    if (!res.ok) setMsg({ trial: json.error });
    else router.refresh();
  }

  async function subscribe(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy("sub");
    setMsg({});
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/subscribe", { method: "POST", body: fd });
    const json = await res.json();
    setBusy("");
    if (!res.ok) setMsg({ sub: json.error });
    else {
      setMsg({ sub: "طلبك اتبعت — الأدمن هيراجع الإيصال ويقولك" });
      router.refresh();
    }
  }

  return (
    <div>
      <Tabs
        tabs={[
          { key: "packages", label: "الباقات والحصة المجانية" },
          { key: "sessions", label: "حصصي" },
          { key: "files", label: "ملفاتي" },
          { key: "reports", label: "تقاريري" },
          { key: "orders", label: "طلبات الكتب" },
          { key: "account", label: "حسابي" },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === "packages" && (
        <div className="mt-6 space-y-6">
          {packages.length === 0 ? (
            <Empty text="لسه مفيش باقات متاحة لصفك وشعبتك — كلمنا على الواتساب وهنظبطلك ميعاد." />
          ) : (
            packages.map((p) => {
              const pkgSlots = slots.filter((s) => s.packageId === p.id);
              const mySub = subs.find((s) => s.pkgId === p.id);
              return (
                <Card key={p.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-black text-ink">{p.title}</h2>
                      <p className="mt-1 text-sm text-mut">{p.description}</p>
                      <p className="mt-2 text-xs font-bold text-mut">
                        {p.weeks} أسبوع • {p.sessionsCount} حصة • المدرس: {p.teacherName ?? "هيتم تحديده"}
                      </p>
                    </div>
                    <span className="font-mono text-2xl font-black text-branddeep">{p.price} ج.م</span>
                  </div>

                  <h3 className="mt-5 font-black text-ink">اختار معادك:</h3>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {pkgSlots.map((s) => {
                      const full = s.taken >= s.capacity;
                      const picked = slotPick[p.id] === s.id;
                      return (
                        <button
                          key={s.id}
                          disabled={full}
                          onClick={() => setSlotPick((v) => ({ ...v, [p.id]: s.id }))}
                          className={`rounded-xl border-2 p-3 text-start transition ${
                            picked ? "border-brand bg-brand/10" : full ? "border-line opacity-50" : "border-line hover:border-brand"
                          }`}
                        >
                          <span className="block font-black text-ink">{s.day} — {s.time}</span>
                          <span className="mt-1 block text-xs font-bold text-mut">
                            {full ? "اكتمل العدد" : `فاضل ${s.capacity - s.taken} مكان`}
                          </span>
                        </button>
                      );
                    })}
                    {pkgSlots.length === 0 && <p className="text-sm text-mut">لسه مفيش مواعيد متضافة للباقة دي.</p>}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    {!activeTrial ? (
                      <Btn disabled={!slotPick[p.id] || !!busy} onClick={() => bookTrial(slotPick[p.id])}>
                        {busy === `trial-${slotPick[p.id]}` ? "ثانية..." : "احجز الحصة المجانية"}
                      </Btn>
                    ) : activeTrial.status === "attended" ? (
                      <Badge tone="ok">حضرت الحصة المجانية — تقدر تشترك دلوقتي</Badge>
                    ) : (
                      <Badge tone="warn">عندك حصة مجانية محجوزة — احضرها الأول</Badge>
                    )}
                    {attendedTrial && !mySub && (
                      <Badge tone="mut">اختار المعاد نفس اللي فوق وبعدين ارفع الإيصال تحت</Badge>
                    )}
                    {mySub && <Badge tone={mySub.status === "approved" ? "ok" : mySub.status === "rejected" ? "bad" : "warn"}>اشتراكك: {SUB_LABEL[mySub.status]}</Badge>}
                  </div>
                  {msg.trial && <p className="mt-3 text-sm font-black text-red-500">{msg.trial}</p>}

                  {attendedTrial && (
                    <form onSubmit={subscribe} className="mt-6 rounded-xl border-2 border-dashed border-line p-4">
                      <h3 className="font-black text-ink">طلب الاشتراك المدفوع</h3>
                      <p className="mt-1 text-xs text-mut">مفيش دفع أونلاين دلوقتي — حوّل وابعت صورة الإيصال والأدمن يراجع.</p>
                      {bankInfo && <p className="mt-2 whitespace-pre-line rounded-lg bg-brand/10 p-3 text-sm font-bold text-branddeep">{bankInfo}</p>}
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <Field label="الباقة">
                          <select name="packageId" className={inputCls} defaultValue={p.id}>
                            <option value={p.id}>{p.title}</option>
                          </select>
                        </Field>
                        <Field label="المعاد">
                          <select name="slotId" className={inputCls} defaultValue={slotPick[p.id] || pkgSlots[0]?.id || ""}>
                            {pkgSlots.filter((s) => s.taken < s.capacity).map((s) => (
                              <option key={s.id} value={s.id}>{s.day} — {s.time}</option>
                            ))}
                          </select>
                        </Field>
                      </div>
                      <Field label="صورة إيصال التحويل">
                        <input name="receipt" type="file" accept="image/png,image/jpeg,image/webp" required className={inputCls} />
                      </Field>
                      <Btn type="submit" disabled={busy === "sub"} className="mt-3">
                        {busy === "sub" ? "بيبعت..." : "ابعت طلب الاشتراك"}
                      </Btn>
                      {msg.sub && <p className="mt-3 text-sm font-black text-branddeep">{msg.sub}</p>}
                    </form>
                  )}
                </Card>
              );
            })
          )}
        </div>
      )}

      {tab === "sessions" && (
        <div className="mt-6 space-y-6">
          <p className="rounded-xl bg-brand/10 p-3 text-sm font-bold text-branddeep">
            زرار الدخول بيتفتح قبل ميعاد الحصة بـ ١٥ دقيقة وبيفضل مفتوح لحد ما الحصة تخلص، وبيفتحلك Google Meet مباشرة.
          </p>
          {(() => {
            const t0 = now ?? 0;
            const upcoming = sessions.filter((s) => now === null || s.endsAt >= t0);
            const past = sessions.filter((s) => now !== null && s.endsAt < t0).reverse();
            return (
              <>
                {upcoming.length === 0 ? (
                  <Empty text="مفيش حصص جاية لسه — أول ما تشترك أو تحجز حصة مجانية، ويضيف المدرس الحصة، هتلاقي ميعادها هنا." />
                ) : (
                  <div className="space-y-3">
                    {upcoming.map((s) => {
                      const live = now !== null && t0 >= s.opensAt && t0 <= s.endsAt;
                      const started = now !== null && t0 >= s.startsAt;
                      const minsLeft = Math.max(0, Math.ceil((s.opensAt - t0) / 60000));
                      return (
                        <Card key={s.id} className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="font-black text-ink">{s.pkgTitle}</p>
                            <p className="mt-1 text-sm text-mut">
                              {s.slotDay} — {s.slotTime} • بتاريخ <span dir="ltr">{s.date}</span>
                            </p>
                          </div>
                          {!s.hasLink ? (
                            <Badge tone="warn">المدرس لسه منزلش لينك الحصة</Badge>
                          ) : live ? (
                            <a href={`/api/join/${s.id}`} target="_blank" rel="noopener noreferrer">
                              <Btn>{started ? "الحصة شغالة — ادخل على Meet" : "ادخل الحصة على Meet"}</Btn>
                            </a>
                          ) : (
                            <div className="text-end">
                              <Btn disabled>ادخل الحصة</Btn>
                              <p className="mt-1 text-xs font-bold text-mut">
                                {now === null ? "" : minsLeft >= 1440 ? `بعد ${Math.floor(minsLeft / 1440)} يوم تقريبًا` : minsLeft >= 60 ? `بيتفتح بعد ${Math.floor(minsLeft / 60)} ساعة و${minsLeft % 60} دقيقة` : `بيتفتح بعد ${minsLeft} دقيقة`}
                              </p>
                            </div>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                )}
                {past.length > 0 && (
                  <div>
                    <h3 className="mb-3 font-black text-ink">حصص سابقة (آخر ٣٠ يوم)</h3>
                    <div className="space-y-2">
                      {past.map((s) => (
                        <Card key={s.id} className="flex items-center justify-between gap-3 opacity-80">
                          <p className="text-sm font-bold text-ink">{s.pkgTitle} — {s.slotDay} <span dir="ltr">{s.date}</span></p>
                          <Badge tone="mut">انتهت</Badge>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}

      {tab === "files" && (
        <div className="mt-6 space-y-3">
          {files.length === 0 ? (
            <Empty text="مفيش ملفات لسه — الملفات بتتفتح لما اشتراكك في الباقة يتقبل." />
          ) : (
            files.map((f) => (
              <Card key={f.id} className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-black text-ink">{f.name}</p>
                  <p className="text-xs text-mut">{f.pkgTitle}</p>
                </div>
                <a href={f.href} target="_blank" rel="noopener noreferrer" className="rounded-xl border-2 border-brand/50 px-4 py-2 text-sm font-black text-branddeep hover:bg-brand/10">
                  عرض / تحميل PDF
                </a>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === "reports" && (
        <div className="mt-6 space-y-3">
          {reports.length === 0 ? (
            <Empty text="لسه مفيش تقارير — أول ما المدرس يكتب تقرير هتلاقيه هنا وولي أمرك يقدر يشوفه." />
          ) : (
            reports.map((r) => (
              <Card key={r.id}>
                <div className="flex items-center justify-between">
                  <h3 className="font-black text-ink">تقرير شهر <span dir="ltr">{r.month}</span></h3>
                  <Badge tone="brand">من المدرس</Badge>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {[["التفاعل", r.interaction], ["الواجب", r.homework], ["الاختبار", r.exam]].map(([label, v]) => (
                    <div key={label as string} className="rounded-xl bg-panel2 p-3 text-center">
                      <p className="text-xs font-bold text-mut">{label as string}</p>
                      <p className="font-mono text-2xl font-black text-branddeep">{v as number}/100</p>
                    </div>
                  ))}
                </div>
                {r.notes && <p className="mt-3 rounded-xl border border-line p-3 text-sm leading-relaxed text-mut">ملاحظات المدرس: {r.notes}</p>}
              </Card>
            ))
          )}
        </div>
      )}

      {tab === "orders" && (
        <div className="mt-6 space-y-3">
          {orders.length === 0 ? (
            <Empty text="مطلبتش كتب لسه — روح للمتجر واختار اللي يعجبك." />
          ) : (
            orders.map((o) => (
              <Card key={o.id}>
                <div className="flex items-center justify-between">
                  <h3 className="font-black text-ink">طلب #{o.id}</h3>
                  <Badge tone={o.status === "delivered" ? "ok" : o.status === "canceled" ? "bad" : "warn"}>{ORDER_LABEL[o.status]}</Badge>
                </div>
                <ul className="mt-3 space-y-1 text-sm text-mut">
                  {orderItems.filter((i) => i.order_id === o.id).map((i, idx) => (
                    <li key={idx}>• {i.title} × {i.qty} — {i.price * i.qty} ج.م</li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-mut">التوصيل: {o.governorate}</p>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === "account" && (
        <Card className="mt-6 max-w-lg">
          <h2 className="font-black text-ink">بيانات حسابي</h2>
          <ul className="mt-4 space-y-2 text-sm text-mut">
            <li>الاسم: <b className="text-ink">{user.name}</b></li>
            <li>الصف: <b className="text-ink">{user.grade}</b> — الشعبة: <b className="text-ink">{user.track}</b></li>
            <li>رقمي: <b dir="ltr" className="text-ink">{user.studentPhone ?? "— (ابتدائي: مش مطلوب)"}</b></li>
            <li>رقم ولي الأمر: <b dir="ltr" className="text-ink">{user.guardianPhone}</b></li>
          </ul>
          <p className="mt-4 rounded-xl bg-brand/10 p-3 text-xs font-bold text-branddeep">
            تغيير الصف أو الشعبة بيتم عن طريق الأدمن فقط — كلم الدعم على <a href={waUrl(props.whatsapp)} target="_blank" rel="noopener noreferrer" dir="ltr" className="underline">{SUPPORT_PHONE}</a> لو في تعديل.
          </p>
        </Card>
      )}
      {Object.keys(msg).length === 0 && busy.startsWith("trial") && <Loading />}
      {msg.trial && tab !== "packages" && <ErrorBox text={msg.trial} />}
    </div>
  );
}
