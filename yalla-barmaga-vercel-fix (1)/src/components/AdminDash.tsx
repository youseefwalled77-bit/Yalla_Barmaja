"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Btn, Card, Empty, Field, Tabs, inputCls } from "./ui";
import { DAYS, GOVERNORATES, GRADES, TRACKS } from "@/lib/validate";
import { SUPPORT_PHONE } from "@/lib/site";

type AnyRow = Record<string, unknown> & { id: number };

export default function AdminDash(props: {
  stats: { students: number; subs: number; pending: number; trials: number; orders: number; revenue: number };
  sessions: AnyRow[];
  students: AnyRow[];
  teachers: AnyRow[];
  packages: AnyRow[];
  slots: AnyRow[];
  trials: AnyRow[];
  subs: AnyRow[];
  orders: AnyRow[];
  orderItems: AnyRow[];
  books: AnyRow[];
  courses: AnyRow[];
  settings: Record<string, string>;
}) {
  const { stats } = props;
  const bookTitle = (id: unknown) => (props.books.find((b) => b.id === id)?.title as string | undefined) ?? `كتاب #${String(id)}`;
  const orderTotal = (orderId: unknown) => props.orderItems.filter((i) => i.orderId === orderId).reduce((s, i) => s + (i.price as number) * (i.qty as number), 0);
  const router = useRouter();
  const [tab, setTab] = useState("overview");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [pkgForm, setPkgForm] = useState<AnyRow | "new" | null>(null);
  const [slotForm, setSlotForm] = useState<AnyRow | "new" | null>(null);
  const [bookForm, setBookForm] = useState<AnyRow | "new" | null>(null);
  const [sessionEdit, setSessionEdit] = useState<AnyRow | null>(null);

  /** الأدمن بيستخدم نفس API المدرس (مسموح له) لإدارة الحصص والملفات */
  async function actTeacher(body: Record<string, unknown>) {
    setBusy("t");
    setErr("");
    const res = await fetch("/api/teacher", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json();
    setBusy("");
    if (!res.ok) setErr(json.error ?? "حصل خطأ");
    else router.refresh();
  }
  async function uploadFile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy("upload");
    setErr("");
    const res = await fetch("/api/teacher", { method: "PUT", body: new FormData(form) });
    const json = await res.json();
    setBusy("");
    if (!res.ok) setErr(json.error ?? "حصل خطأ");
    else {
      form.reset();
      router.refresh();
    }
  }

  async function act(body: Record<string, unknown>) {
    setBusy(JSON.stringify(body).slice(0, 40));
    setErr("");
    const res = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json();
    setBusy("");
    if (!res.ok) setErr(json.error ?? "حصل خطأ");
    else {
      setErr("");
      router.refresh();
    }
  }

  const SUB_LABEL: Record<string, string> = { pending: "قيد المراجعة", approved: "مقبول", rejected: "مرفوض" };
  const ORDER_LABEL: Record<string, string> = { new: "جديد", confirmed: "اتأكد", shipped: "اتشحن", delivered: "اتسلم", canceled: "اتلغى" };
  const TRIAL_LABEL: Record<string, string> = { reserved: "محجوزة", attended: "حضر", absent: "غاب", canceled: "اتلغت" };

  return (
    <div>
      <Tabs
        tabs={[
          { key: "overview", label: "نظرة عامة" },
          { key: "students", label: `الطلاب (${stats.students})` },
          { key: "packages", label: "الباقات والمواعيد" },
          { key: "sessions", label: "الحصص (Meet) والملفات" },
          { key: "subs", label: `الاشتراكات (${stats.pending} معلقة)` },
          { key: "trials", label: "الحصص المجانية" },
          { key: "shop", label: "الكتب والطلبات" },
          { key: "misc", label: "مدرسين وكورسات وإعدادات" },
        ]}
        active={tab}
        onChange={setTab}
      />
      {err && <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm font-black text-red-500">{err}</p>}

      {tab === "overview" && (
        <div className="mt-6 grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {[
            [stats.students, "طالب مسجل"],
            [stats.trials, "حصة مجانية"],
            [stats.subs, "طلب اشتراك"],
            [stats.pending, "قيد المراجعة"],
            [stats.orders, "طلب كتب"],
            [`${stats.revenue} ج.م`, "إيراد الاشتراكات المقبولة"],
          ].map(([n, l]) => (
            <Card key={l as string} className="text-center">
              <p className="font-mono text-3xl font-black text-branddeep">{n as number | string}</p>
              <p className="mt-2 text-xs font-bold text-mut">{l as string}</p>
            </Card>
          ))}
        </div>
      )}

      {tab === "students" && (
        <div className="mt-6 space-y-3">
          {props.students.length === 0 && <Empty text="لسه مفيش طلاب." />}
          {props.students.map((s) => (
            <Card key={s.id} className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-black text-ink">{s.name as string}</p>
                <p className="text-xs text-mut">
                  {s.grade as string} — {s.track as string} • ولي الأمر: <span dir="ltr">{s.guardianPhone as string}</span>
                  {s.studentPhone ? <> • الطالب: <span dir="ltr">{s.studentPhone as string}</span></> : null}
                </p>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  act({ action: "student_update", id: s.id, grade: fd.get("grade"), track: fd.get("track") });
                }}
                className="flex flex-wrap items-end gap-2"
              >
                <select name="grade" defaultValue={s.grade as string} className={`${inputCls} w-auto py-2 text-sm`}>
                  {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
                <select name="track" defaultValue={s.track as string} className={`${inputCls} w-auto py-2 text-sm`}>
                  {TRACKS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <button className="rounded-xl bg-brand px-4 py-2 text-sm font-black text-onbrand hover:bg-branddeep" disabled={!!busy}>
                  حفظ
                </button>
              </form>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const fd = new FormData(form);
                  act({ action: "password_reset", id: s.id, password: fd.get("password") });
                  form.reset();
                }}
                className="flex w-full flex-wrap items-end gap-2 border-t border-line pt-3"
              >
                <input name="password" dir="ltr" placeholder="باسورد جديد (٦+ خانات)" minLength={6} required className={`${inputCls} w-auto py-2 text-sm`} />
                <button className="rounded-xl border-2 border-line px-4 py-2 text-sm font-black text-mut hover:border-brand hover:text-branddeep" disabled={!!busy}>
                  إعادة تعيين الباسورد
                </button>
              </form>
            </Card>
          ))}
        </div>
      )}

      {tab === "packages" && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-wrap gap-3">
            <Btn onClick={() => setPkgForm("new")}>+ باقة جديدة</Btn>
            <Btn variant="ghost" onClick={() => setSlotForm("new")}>+ معاد جديد</Btn>
          </div>
          {props.packages.map((p) => (
            <Card key={p.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-black text-ink">{p.title as string} {!p.active && <Badge tone="bad">موقوفة</Badge>}</h3>
                  <p className="text-xs text-mut">{p.grade as string} — {p.track as string} • {p.price as number} ج.م • {p.weeks as number} أسبوع • {p.sessionsCount as number} حصة</p>
                </div>
                <div className="flex gap-2">
                  <Btn variant="ghost" onClick={() => setPkgForm(p)}>تعديل</Btn>
                  <Btn variant="ghost" onClick={() => act({ action: "package_save", id: p.id, title: p.title, grade: p.grade, track: p.track, price: p.price, weeks: p.weeks, sessionsCount: p.sessionsCount, teacherId: p.teacherId, active: !p.active })}>
                    {p.active ? "وقف" : "فعّل"}
                  </Btn>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {props.slots.filter((s) => s.packageId === p.id).map((s) => (
                  <span key={s.id} className="flex items-center gap-2 rounded-xl border border-line bg-panel2 px-3 py-1.5 text-xs font-bold text-mut">
                    {s.day as string} {s.time as string} — {s.capacity as number} مكان
                    <button onClick={() => setSlotForm(s)} className="text-branddeep underline-offset-2 hover:underline">تعديل</button>
                  </span>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === "sessions" && (
        <div className="mt-6 space-y-6">
          <Card>
            <h2 className="font-black text-ink">ضيف حصة Google Meet</h2>
            <p className="mt-1 text-xs text-mut">اللينك لازم يبدأ بـ https://meet.google.com/ — الطالب بيدخل من زرار بيتفتح قبل الميعاد بـ ١٥ دقيقة، واللينك نفسه مبيظهرلوش.</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                actTeacher({ action: "session_create", slotId: Number(fd.get("slotId")), date: fd.get("date"), meetLink: fd.get("meetLink") });
              }}
              className="mt-3 grid gap-3 sm:grid-cols-4"
            >
              <Field label="المعاد">
                <select name="slotId" className={inputCls}>
                  {props.slots.map((s) => (
                    <option key={s.id} value={s.id}>{props.packages.find((p) => p.id === s.packageId)?.title as string} — {s.day as string} {s.time as string}</option>
                  ))}
                </select>
              </Field>
              <Field label="التاريخ"><input name="date" type="date" required className={inputCls} /></Field>
              <Field label="لينك Google Meet"><input name="meetLink" dir="ltr" placeholder="https://meet.google.com/abc-defg-hij" className={inputCls} /></Field>
              <div className="flex items-end"><Btn type="submit" disabled={!!busy} className="w-full">ضيف الحصة</Btn></div>
            </form>
          </Card>

          <div className="space-y-3">
            {props.sessions.length === 0 && <Empty text="مفيش حصص متضافة لسه." />}
            {props.sessions.map((s) => (
              <Card key={s.id} className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-black text-ink">{s.pkgTitle as string}</p>
                  <p className="text-xs text-mut">{s.day as string} {s.time as string} — <span dir="ltr">{s.date as string}</span></p>
                </div>
                <div className="flex items-center gap-2">
                  {s.meetLink ? <Badge tone="ok">اللينك جاهز</Badge> : <Badge tone="warn">مفيش لينك</Badge>}
                  <Btn variant="ghost" onClick={() => setSessionEdit(s)}>تعديل</Btn>
                </div>
              </Card>
            ))}
          </div>

          <Card className="max-w-lg">
            <h2 className="font-black text-ink">ارفع ملف PDF لباقة</h2>
            <p className="mt-1 text-xs text-mut">بيظهر للمشتركين المقبولين في الباقة بس، بروابط موقعة مؤقتة.</p>
            <form onSubmit={uploadFile} className="mt-4 space-y-3">
              <Field label="الباقة">
                <select name="packageId" className={inputCls}>
                  {props.packages.map((p) => <option key={p.id} value={p.id}>{p.title as string}</option>)}
                </select>
              </Field>
              <Field label="الملف (PDF)"><input name="file" type="file" accept="application/pdf" required className={inputCls} /></Field>
              <Btn type="submit" disabled={busy === "upload"}>{busy === "upload" ? "بيرفع..." : "ارفع الملف"}</Btn>
            </form>
          </Card>
        </div>
      )}

      {tab === "subs" && (
        <div className="mt-6 space-y-3">
          {props.subs.length === 0 && <Empty text="مفيش طلبات اشتراك لسه." />}
          {props.subs.map((s) => (
            <Card key={s.id} className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-black text-ink">{s.studentName as string} — {s.pkgTitle as string}</p>
                <p className="text-xs text-mut">{s.day as string} {s.time as string} • <Badge tone={s.status === "approved" ? "ok" : s.status === "rejected" ? "bad" : "warn"}>{SUB_LABEL[s.status as string]}</Badge></p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {s.hasReceipt ? (
                  <a href={`/api/receipts/${s.id}`} target="_blank" rel="noopener noreferrer" className="rounded-xl border-2 border-line px-3 py-2 text-xs font-black text-mut hover:border-brand hover:text-branddeep">
                    شوف الإيصال
                  </a>
                ) : (
                  <Badge tone="bad">مفيش إيصال</Badge>
                )}
                {s.status !== "approved" && <Btn onClick={() => act({ action: "subscription_review", id: s.id, approve: true })} disabled={!!busy}>اقبل</Btn>}
                {s.status !== "rejected" && <Btn variant="danger" onClick={() => act({ action: "subscription_review", id: s.id, approve: false })} disabled={!!busy}>ارفض</Btn>}
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === "trials" && (
        <div className="mt-6 space-y-3">
          {props.trials.length === 0 && <Empty text="مفيش حجوزات حصة مجانية." />}
          {props.trials.map((t) => (
            <Card key={t.id} className="flex items-center justify-between gap-3">
              <p className="font-black text-ink">{t.studentName as string} — {t.day as string} {t.time as string}</p>
              <Badge tone={t.status === "attended" ? "ok" : t.status === "absent" ? "bad" : "warn"}>{TRIAL_LABEL[t.status as string]}</Badge>
            </Card>
          ))}
        </div>
      )}

      {tab === "shop" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <Btn onClick={() => setBookForm("new")}>+ كتاب جديد</Btn>
            {props.books.map((b) => (
              <Card key={b.id} className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-black text-ink">{b.title as string} {!b.active && <Badge tone="warn">مخفي عن المتجر</Badge>}</p>
                  <p className="text-xs text-mut">{b.grade as string} — {b.track as string} • {b.price as number} ج.م • مخزون {b.stock as number}</p>
                </div>
                <Btn variant="ghost" onClick={() => setBookForm(b)}>تعديل</Btn>
              </Card>
            ))}
          </div>
          <div className="space-y-3">
            {props.orders.length === 0 && <Empty text="مفيش طلبات كتب." />}
            {props.orders.map((o) => (
              <Card key={o.id}>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-black text-ink">طلب #{o.id} — {o.name as string}</p>
                  <Badge tone={o.status === "delivered" ? "ok" : o.status === "canceled" ? "bad" : "warn"}>{ORDER_LABEL[o.status as string]}</Badge>
                </div>
                <p className="mt-1 text-xs text-mut">
                  <span dir="ltr">{o.phone as string}</span> • {o.governorate as string} • {o.address as string}
                </p>
                <ul className="mt-2 space-y-1 text-xs text-mut">
                  {props.orderItems.filter((i) => i.orderId === o.id).map((i) => (
                    <li key={i.id as number}>• {bookTitle(i.bookId)} × {i.qty as number} — {(i.price as number) * (i.qty as number)} ج.م</li>
                  ))}
                </ul>
                <p className="mt-2 text-sm font-black text-branddeep">الإجمالي (دفع عند الاستلام): {orderTotal(o.id)} ج.م</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(["confirmed", "shipped", "delivered", "canceled"] as const).map((st) => (
                    <button key={st} onClick={() => act({ action: "order_status", id: o.id, status: st })} disabled={!!busy} className="rounded-lg border-2 border-line px-3 py-1 text-xs font-black text-mut hover:border-brand hover:text-branddeep">
                      {ORDER_LABEL[st]}
                    </button>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === "misc" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card>
            <h2 className="font-black text-ink">ضيف مدرس (مش بيظهر في التسجيل العام)</h2>
            <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); act({ action: "teacher_create", name: fd.get("name"), phone: fd.get("phone"), password: fd.get("password"), title: fd.get("title") }); }} className="mt-3 space-y-3">
              <Field label="الاسم"><input name="name" className={inputCls} /></Field>
              <Field label="رقم الموبايل"><input name="phone" dir="ltr" className={`${inputCls} text-end`} /></Field>
              <Field label="باسورد مؤقت"><input name="password" dir="ltr" className={`${inputCls} text-end`} /></Field>
              <Field label="المسمى"><input name="title" defaultValue="مدرس برمجة وذكاء اصطناعي" className={inputCls} /></Field>
              <Btn type="submit" disabled={!!busy}>ضيف المدرس</Btn>
            </form>
            <ul className="mt-4 space-y-1 text-sm text-mut">
              {props.teachers.map((t) => (
                <li key={t.id as number}>• {t.name as string} — {t.title as string}</li>
              ))}
            </ul>
          </Card>
          <div className="space-y-6">
            <Card>
              <h2 className="font-black text-ink">كورسات (صفحة قريبًا)</h2>
              <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); act({ action: "course_save", title: fd.get("title"), description: fd.get("description") }); }} className="mt-3 space-y-3">
                <Field label="عنوان الكورس"><input name="title" className={inputCls} /></Field>
                <Field label="وصف قصير"><input name="description" className={inputCls} /></Field>
                <Btn type="submit" disabled={!!busy}>ضيف للقائمة القادمة</Btn>
              </form>
              <ul className="mt-3 space-y-1 text-sm text-mut">
                {props.courses.map((c) => <li key={c.id as number}>• {c.title as string}</li>)}
              </ul>
            </Card>
            <Card>
              <h2 className="font-black text-ink">الإعدادات</h2>
              <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); act({ action: "settings_set", key: "whatsapp", value: fd.get("whatsapp") }); }} className="mt-3 space-y-3">
                <Field label={`رقم الدعم على واتساب (بصيغة 20... — الرسمي: 2${SUPPORT_PHONE})`}><input name="whatsapp" dir="ltr" defaultValue={props.settings.whatsapp ?? ""} className={`${inputCls} text-end`} /></Field>
                <Btn type="submit" disabled={!!busy}>حفظ رقم الدعم</Btn>
              </form>
              <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); act({ action: "settings_set", key: "bank_info", value: fd.get("bank_info") }); }} className="mt-4 space-y-3">
                <Field label="بيانات التحويل (بتظهر للطالب في طلب الاشتراك)">
                  <textarea name="bank_info" rows={3} defaultValue={props.settings.bank_info ?? ""} className={inputCls} />
                </Field>
                <Btn type="submit" disabled={!!busy}>حفظ بيانات التحويل</Btn>
              </form>
            </Card>
          </div>
        </div>
      )}

      {sessionEdit !== null && (
        <Modal title={`تعديل حصة #${sessionEdit.id}`} onClose={() => setSessionEdit(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const id = sessionEdit.id;
              setSessionEdit(null);
              actTeacher({ action: "session_update", id, date: fd.get("date"), meetLink: fd.get("meetLink") });
            }}
            className="space-y-3"
          >
            <Field label="التاريخ"><input name="date" type="date" defaultValue={sessionEdit.date as string} className={inputCls} /></Field>
            <Field label="لينك Meet"><input name="meetLink" dir="ltr" defaultValue={sessionEdit.meetLink as string} className={inputCls} /></Field>
            <Btn type="submit" className="w-full">احفظ</Btn>
          </form>
        </Modal>
      )}

      {pkgForm !== null && (
        <Modal title={pkgForm === "new" ? "باقة جديدة" : "تعديل باقة"} onClose={() => setPkgForm(null)}>
          <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); act({ action: "package_save", id: pkgForm === "new" ? undefined : pkgForm.id, title: fd.get("title"), grade: fd.get("grade"), track: fd.get("track"), price: Number(fd.get("price")), weeks: Number(fd.get("weeks")), sessionsCount: Number(fd.get("sessionsCount")), teacherId: fd.get("teacherId") ? Number(fd.get("teacherId")) : null, active: fd.get("active") === "on" }); setPkgForm(null); }} className="space-y-3">
            <Field label="الاسم"><input name="title" defaultValue={(pkgForm !== "new" ? pkgForm.title : "") as string} className={inputCls} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="الصف"><select name="grade" defaultValue={(pkgForm !== "new" ? pkgForm.grade : GRADES[0]) as string} className={inputCls}>{GRADES.map((g) => <option key={g}>{g}</option>)}</select></Field>
              <Field label="الشعبة"><select name="track" defaultValue={(pkgForm !== "new" ? pkgForm.track : TRACKS[0]) as string} className={inputCls}>{TRACKS.map((t) => <option key={t}>{t}</option>)}</select></Field>
              <Field label="السعر"><input name="price" type="number" min={0} defaultValue={(pkgForm !== "new" ? pkgForm.price : 300) as number} className={inputCls} /></Field>
              <Field label="الأسابيع"><input name="weeks" type="number" min={1} defaultValue={(pkgForm !== "new" ? pkgForm.weeks : 8) as number} className={inputCls} /></Field>
              <Field label="عدد الحصص"><input name="sessionsCount" type="number" min={1} defaultValue={(pkgForm !== "new" ? pkgForm.sessionsCount : 16) as number} className={inputCls} /></Field>
              <Field label="المدرس"><select name="teacherId" defaultValue={(pkgForm !== "new" ? (pkgForm.teacherId ?? "") : "") as string} className={inputCls}><option value="">بدون</option>{props.teachers.map((t) => <option key={t.id as number} value={t.id as number}>{t.name as string}</option>)}</select></Field>
            </div>
            <label className="flex items-center gap-2 text-sm font-bold"><input name="active" type="checkbox" defaultChecked={pkgForm === "new" ? true : (pkgForm.active as boolean)} /> مفعّلة</label>
            <Btn type="submit" className="w-full">حفظ</Btn>
          </form>
        </Modal>
      )}

      {slotForm !== null && (
        <Modal title={slotForm === "new" ? "معاد جديد" : "تعديل معاد"} onClose={() => setSlotForm(null)}>
          <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); act({ action: "slot_save", id: slotForm === "new" ? undefined : slotForm.id, packageId: Number(fd.get("packageId")), day: fd.get("day"), time: fd.get("time"), capacity: Number(fd.get("capacity")), active: fd.get("active") === "on" }); setSlotForm(null); }} className="space-y-3">
            <Field label="الباقة"><select name="packageId" defaultValue={(slotForm !== "new" ? slotForm.packageId : props.packages[0]?.id) as number} className={inputCls}>{props.packages.map((p) => <option key={p.id as number} value={p.id as number}>{p.title as string}</option>)}</select></Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="اليوم"><select name="day" defaultValue={(slotForm !== "new" ? slotForm.day : DAYS[0]) as string} className={inputCls}>{DAYS.map((d) => <option key={d}>{d}</option>)}</select></Field>
              <Field label="الساعة"><input name="time" dir="ltr" defaultValue={(slotForm !== "new" ? slotForm.time : "18:00") as string} className={inputCls} /></Field>
              <Field label="الأماكن"><input name="capacity" type="number" min={1} defaultValue={(slotForm !== "new" ? slotForm.capacity : 8) as number} className={inputCls} /></Field>
            </div>
            <label className="flex items-center gap-2 text-sm font-bold"><input name="active" type="checkbox" defaultChecked={slotForm === "new" ? true : (slotForm.active as boolean)} /> مفعّل</label>
            <Btn type="submit" className="w-full">حفظ</Btn>
          </form>
        </Modal>
      )}

      {bookForm !== null && (
        <Modal title={bookForm === "new" ? "كتاب جديد" : "تعديل كتاب"} onClose={() => setBookForm(null)}>
          <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); act({ action: "book_save", id: bookForm === "new" ? undefined : bookForm.id, title: fd.get("title"), grade: fd.get("grade"), track: fd.get("track"), price: Number(fd.get("price")), stock: Number(fd.get("stock")), description: fd.get("description"), cover: fd.get("cover"), active: fd.get("active") === "on" }); setBookForm(null); }} className="space-y-3">
            <Field label="العنوان"><input name="title" defaultValue={(bookForm !== "new" ? bookForm.title : "") as string} className={inputCls} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="الصف"><select name="grade" defaultValue={(bookForm !== "new" ? bookForm.grade : GRADES[0]) as string} className={inputCls}>{GRADES.map((g) => <option key={g}>{g}</option>)}</select></Field>
              <Field label="الشعبة"><select name="track" defaultValue={(bookForm !== "new" ? bookForm.track : TRACKS[0]) as string} className={inputCls}>{TRACKS.map((t) => <option key={t}>{t}</option>)}</select></Field>
              <Field label="السعر"><input name="price" type="number" min={0} defaultValue={(bookForm !== "new" ? bookForm.price : 150) as number} className={inputCls} /></Field>
              <Field label="المخزون"><input name="stock" type="number" min={0} defaultValue={(bookForm !== "new" ? bookForm.stock : 10) as number} className={inputCls} /></Field>
            </div>
            <Field label="الوصف"><textarea name="description" rows={2} defaultValue={(bookForm !== "new" ? bookForm.description : "") as string} className={inputCls} /></Field>
            <Field label="مسار صورة الغلاف (اختياري، مثال: /books/unit1.jpg)"><input name="cover" dir="ltr" defaultValue={(bookForm !== "new" ? (bookForm.cover ?? "") : "") as string} className={`${inputCls} text-end`} /></Field>
            <label className="flex items-center gap-2 text-sm font-bold"><input name="active" type="checkbox" defaultChecked={bookForm === "new" ? true : (bookForm.active as boolean)} /> معروض في المتجر</label>
            <Btn type="submit" className="w-full">حفظ</Btn>
          </form>
        </Modal>
      )}
      <p className="mt-6 text-xs text-mut">المحافظات المدعومة للتوصيل: {GOVERNORATES.length} محافظة.</p>
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-panel p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-black text-ink">{title}</h3>
          <button onClick={onClose} className="rounded-lg border-2 border-line px-3 py-1 text-sm font-black text-mut hover:border-red-400 hover:text-red-500">إغلاق</button>
        </div>
        {children}
      </div>
    </div>
  );
}
