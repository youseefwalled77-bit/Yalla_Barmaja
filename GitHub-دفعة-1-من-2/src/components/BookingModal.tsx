"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Check, Copy, Loader2, PartyPopper, X } from "lucide-react";
import { courses as staticCourses, money, type Course } from "@/lib/courses";
import { brand } from "@/lib/brand";
import PaymentUpload from "@/components/student/PaymentUpload";

const TIMES = ["4:00 عصراً", "5:00 عصراً", "6:00 مساءً", "7:00 مساءً", "8:00 مساءً"];
const LEVELS = ["من الصفر خالص", "جربت حاجات بسيطة", "عندي أساسيات كويسة", "متوسط وعايز أكمل"];
const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

export type BookingResult = {
  id: number; code: string; studentName: string; courseTitle: string; courseSlug: string; bookingType: string;
  preferredDate: string; preferredTime: string; price: number; status: string; phone: string; age: number;
  paymentStatus: string; paymentSenderNumber: string;
};

const inputCls =
  "w-full rounded-xl border-2 border-[#0B0E14] bg-white px-3.5 py-2.5 text-[15px] font-semibold outline-none placeholder:font-medium placeholder:text-[#0B0E14]/35 focus:shadow-[3px_3px_0_#0B0E14] transition-shadow";
const labelCls = "mb-1.5 block text-[13px] font-extrabold";

export default function BookingModal({
  initialCourse,
  initialType = "trial",
  onClose,
}: {
  initialCourse?: Course | null;
  initialType?: "trial" | "course";
  onClose: () => void;
}) {
  const [step, setStep] = useState(1);
  const [dbCourses, setDbCourses] = useState<Course[]>([]);
  const courses = dbCourses.length ? dbCourses : staticCourses;
  const [slug, setSlug] = useState(initialCourse?.slug || staticCourses[1].slug);
  const [type, setType] = useState<"trial" | "course">(initialType);
  const [selectedDate, setSelectedDate] = useState("");
  const [time, setTime] = useState(TIMES[2]);
  const [form, setForm] = useState({ studentName: "", guardianName: "", phone: "", email: "", age: "", level: LEVELS[0], notes: "" });
  const [referralCode, setReferralCode] = useState("");
  const [referralApplied, setReferralApplied] = useState(false);
  const [accountName, setAccountName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<BookingResult | null>(null);
  const [copied, setCopied] = useState(false);

  const course = courses.find((c) => c.slug === slug) || courses[0];

  useEffect(() => {
    fetch("/api/courses", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        if (Array.isArray(data.courses) && data.courses.length) setDbCourses(data.courses);
      })
      .catch(() => {});
  }, []);

  const dates = useMemo(() => {
    const out: { iso: string; day: string; label: string; full: string }[] = [];
    const now = new Date();
    for (let i = 1; out.length < 7; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      if (d.getDay() === 5) continue; // بنريّح الجمعة
      out.push({
        iso: d.toISOString().slice(0, 10),
        day: DAYS[d.getDay()],
        label: `${d.getDate()} ${MONTHS[d.getMonth()]}`,
        full: `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`,
      });
    }
    return out;
  }, []);

  const date = selectedDate || dates[0]?.full || "";
  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        const student = data.student;
        if (!student) return;
        setAccountName(student.fullName);
        setForm((current) => ({
          ...current,
          studentName: current.studentName || student.fullName,
          phone: current.phone || student.parentPhone,
          age: current.age || String(student.age),
        }));
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", onKey); };
  }, [onClose]);

  async function submit() {
    setErr("");
    if (form.studentName.trim().length < 2) return setErr("اكتب اسم الطالب من فضلك");
    if (form.phone.replace(/\D/g, "").length < 10) return setErr("رقم الموبايل شكله مش مظبوط، راجعه من فضلك");
    if (!form.age || Number(form.age) < 5 || Number(form.age) > 70) return setErr("اكتب السن بشكل صحيح");
    setBusy(true);
    try {
      const r = await fetch("/api/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, age: Number(form.age), courseSlug: slug, bookingType: type, preferredDate: date, preferredTime: time, referralCode }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "حصلت مشكلة");
      setDone(j.enrollment);
      try {
        const prev = JSON.parse(localStorage.getItem("yalla-bookings") || "[]");
        localStorage.setItem("yalla-bookings", JSON.stringify([{ id: j.enrollment.id, code: j.enrollment.code, phone: form.phone }, ...prev].slice(0, 5)));
      } catch {}
    } catch (e) {
      setErr(e instanceof Error ? e.message : "حصلت مشكلة، جرّب تاني");
    } finally { setBusy(false); }
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-5" role="dialog" aria-modal="true">
      <button aria-label="إغلاق" onClick={onClose} className="absolute inset-0 bg-[#0B0E14]/70 backdrop-blur-[2px]" />
      <div className="animate-pop relative max-h-[94vh] w-full max-w-[640px] overflow-y-auto rounded-t-[26px] border-2 border-[#0B0E14] bg-[#F5FAFF] shadow-[8px_8px_0_#0B0E14] sm:rounded-[26px]">
        {done ? (
          <div className="p-7 text-center sm:p-10">
            <div className="mx-auto grid h-20 w-20 place-items-center rounded-full border-2 border-[#0B0E14] bg-[#22ACE8] shadow-[4px_4px_0_#0B0E14]">
              <PartyPopper className="h-9 w-9" />
            </div>
            <h3 className="mt-5 text-3xl font-black">تم! حجزك وصلنا يا بطل</h3>
            <p className="mx-auto mt-2 max-w-md font-semibold leading-7 text-[#0B0E14]/65">
              {done.bookingType === "course"
                ? "الخطوة الأخيرة: حوّل على الرقم وارفع صورة التحويل ورقم المرسل، والكورس هيتفتح لحد ما نأكّد الدفع."
                : <>هنكلّمك على <span dir="ltr" className="font-extrabold text-[#0B0E14]">{done.phone}</span> في أقرب وقت عشان نأكّد المعاد ونبعتلك رابط الحصة.</>}
            </p>
            <div className="mt-6 rounded-2xl border-2 border-dashed border-[#0B0E14] bg-white p-5">
              <p className="text-xs font-extrabold tracking-wide text-[#0B0E14]/50">كود الحجز بتاعك — احتفظ بيه</p>
              <div className="mt-1.5 flex items-center justify-center gap-3">
                <span dir="ltr" className="font-mono text-3xl font-bold tracking-widest">{done.code}</span>
                <button
                  onClick={() => { navigator.clipboard?.writeText(done.code); setCopied(true); setTimeout(() => setCopied(false), 1600); }}
                  className="grid h-9 w-9 place-items-center rounded-lg border-2 border-[#0B0E14] bg-[#7FD4F7] shadow-[2px_2px_0_#0B0E14] transition hover:-translate-y-0.5"
                  aria-label="انسخ الكود"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
              <dl className="mt-5 space-y-2 text-start text-[15px] font-bold">
                <div className="flex justify-between gap-4 border-t-2 border-[#0B0E14]/8 pt-2.5"><dt className="text-[#0B0E14]/50">الطالب</dt><dd>{done.studentName} · {done.age} سنة</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-[#0B0E14]/50">الكورس</dt><dd>{done.courseTitle}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-[#0B0E14]/50">النوع</dt><dd>{done.bookingType === "trial" ? "حصة تجريبية مجانية" : "اشتراك في الكورس"}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-[#0B0E14]/50">المعاد المفضّل</dt><dd>{done.preferredDate} · {done.preferredTime}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-[#0B0E14]/50">المبلغ</dt><dd className="font-black">{done.price ? `${money(done.price)} ج.م` : "مجاني تماماً"}</dd></div>
              </dl>
            </div>
            {done.bookingType === "course" && (
              <div className="mt-6 text-start">
                <PaymentUpload
                  enrollmentId={done.id}
                  code={done.code}
                  phone={form.phone}
                  amount={done.price}
                  paymentStatus={(done.paymentStatus as "not_submitted" | "pending_review" | "confirmed" | "rejected") || "not_submitted"}
                  senderNumber={done.paymentSenderNumber || ""}
                />
              </div>
            )}
            <a href={`/invoice/enrollment/${done.id}`} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#0B0E14] bg-white py-3.5 text-lg font-black shadow-[4px_4px_0_#0B0E14] transition hover:-translate-y-0.5">
              عرض الفاتورة
            </a>
            <button onClick={onClose} className="mt-6 w-full rounded-2xl border-2 border-[#0B0E14] bg-[#0B0E14] py-3.5 text-lg font-black text-[#22ACE8] shadow-[4px_4px_0_#0B7BC4] transition hover:-translate-y-0.5">
              تمام، مستنيكم
            </button>
            <p className="mt-3 text-[13px] font-semibold text-[#0B0E14]/50">تقدر تتابع حالة حجزك في أي وقت من قسم «تابع حجزك» في آخر الصفحة.</p>
          </div>
        ) : (
          <>
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b-2 border-[#0B0E14] px-6 py-5" style={{ background: course.color }}>
              <div>
                <p className="font-mono text-[11px] font-bold tracking-[0.18em]" dir="ltr">{type === "trial" ? "FREE TRIAL · STEP " : "ENROLL · STEP "}{step}/2</p>
                <h3 className="mt-1 text-2xl font-black leading-8 sm:text-[28px]">
                  {step === 1 ? (type === "trial" ? "احجز حصتك التجريبية المجانية" : "اختار الكورس والمعاد") : "آخر خطوة: بياناتك"}
                </h3>
              </div>
              <button onClick={onClose} aria-label="إغلاق" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-[#0B0E14] bg-white shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 sm:p-7">
              {step === 1 ? (
                <div className="animate-pop">
                  <div className="grid grid-cols-2 gap-2 rounded-2xl border-2 border-[#0B0E14] bg-white p-1.5">
                    {([["trial", "حصة تجريبية", "مجاني · بدون أي التزام"], ["course", "اشتراك كامل", "احجز مكانك في الدفعة"]] as const).map(([v, t, s]) => (
                      <button key={v} onClick={() => setType(v)} className={`rounded-xl px-3 py-2.5 text-start transition ${type === v ? "bg-[#0B0E14] text-white" : "hover:bg-[#E4F4FD]"}`}>
                        <span className="block font-black">{t}</span>
                        <span className={`block text-[12px] font-bold ${type === v ? "text-[#22ACE8]" : "text-[#0B0E14]/50"}`}>{s}</span>
                      </button>
                    ))}
                  </div>

                  <label className={`${labelCls} mt-6`}>الكورس</label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {courses.map((c) => (
                      <button
                        key={c.slug}
                        onClick={() => setSlug(c.slug)}
                        className={`flex items-center gap-3 rounded-xl border-2 border-[#0B0E14] px-3 py-2.5 text-start transition ${slug === c.slug ? "bg-white shadow-[3px_3px_0_#0B0E14]" : "bg-white/50 opacity-70 hover:opacity-100"}`}
                      >
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border-2 border-[#0B0E14] font-mono text-[13px] font-bold" style={{ background: c.color }} dir="ltr">{c.glyph}</span>
                        <span className="min-w-0">
                          <span className="block truncate text-[14px] font-black leading-5">{c.title}</span>
                          <span className="block text-[12px] font-bold text-[#0B0E14]/50">{c.ageLabel} · {c.level}</span>
                        </span>
                        {slug === c.slug && <Check className="ms-auto h-5 w-5 shrink-0" />}
                      </button>
                    ))}
                  </div>

                  <label className={`${labelCls} mt-6 flex items-center gap-1.5`}><CalendarDays className="h-4 w-4" /> اليوم المناسب ليك</label>
                  <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1.5">
                    {dates.map((d) => (
                      <button key={d.iso} onClick={() => setSelectedDate(d.full)} className={`shrink-0 rounded-xl border-2 border-[#0B0E14] px-3.5 py-2 text-center transition ${date === d.full ? "bg-[#22ACE8] shadow-[3px_3px_0_#0B0E14]" : "bg-white hover:bg-[#E4F4FD]"}`}>
                        <span className="block text-[12px] font-extrabold text-[#0B0E14]/55">{d.day}</span>
                        <span className="block whitespace-nowrap font-black">{d.label}</span>
                      </button>
                    ))}
                  </div>

                  <label className={`${labelCls} mt-5`}>الساعة</label>
                  <div className="flex flex-wrap gap-2">
                    {TIMES.map((t) => (
                      <button key={t} onClick={() => setTime(t)} className={`rounded-full border-2 border-[#0B0E14] px-4 py-1.5 font-extrabold transition ${time === t ? "bg-[#0B0E14] text-[#22ACE8]" : "bg-white hover:bg-[#E4F4FD]"}`}>{t}</button>
                    ))}
                  </div>

                  <div className="mt-6 flex items-center justify-between rounded-2xl border-2 border-[#0B0E14] bg-white px-4 py-3.5">
                    <div className="text-[14px] font-bold leading-6">
                      <span className="font-black">{course.title}</span>
                      <span className="block text-[#0B0E14]/55">{course.weeks} أسابيع · {course.sessions} حصة مباشرة · {course.mins} دقيقة</span>
                      {type === "course" && <span className="block font-extrabold text-[#0B7BC4]">الدفع على {brand.paymentPhoneDisplay} — هترفع صورة التحويل بعد الحجز</span>}
                    </div>
                    <div className="text-end">
                      {type === "trial" ? (
                        <><span className="block text-xl font-black text-[#3E7A00]">مجاني</span><span className="text-[12px] font-bold text-[#0B0E14]/50">بدل {money(course.price)} ج.م</span></>
                      ) : (
                        <><span className="block text-xl font-black">{money(course.price)} ج.م</span><span className="text-[12px] font-bold text-[#0B0E14]/50 line-through">{money(course.oldPrice)} ج.م</span></>
                      )}
                    </div>
                  </div>

                  <button onClick={() => setStep(2)} className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#0B0E14] bg-[#0B7BC4] py-3.5 text-lg font-black text-white shadow-[4px_4px_0_#0B0E14] transition hover:-translate-y-0.5">
                    كمّل بياناتك <ArrowLeft className="h-5 w-5" />
                  </button>
                </div>
              ) : (
                <div className="animate-pop">
                  <div className="mb-5 rounded-xl border-2 border-[#0B0E14] px-4 py-3 text-[14px] font-extrabold" style={{ background: course.soft }}>
                    {course.title} · {type === "trial" ? "حصة تجريبية مجانية" : "اشتراك كامل"} · {date}، {time}
                  </div>
                  {accountName && <p className="mb-4 rounded-xl border border-[#22ACE8]/40 bg-[#22ACE8]/10 px-4 py-2.5 text-[14px] font-bold">أهلاً {accountName} — بيانات الطالب ورقم وليّ الأمر اتملوا تلقائياً من حسابك.</p>}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelCls}>اسم الطالب *</label>
                      <input className={inputCls} placeholder="مثال: آدم محمد" value={form.studentName} readOnly={!!accountName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} />
                    </div>
                    <div>
                      <label className={labelCls}>السن *</label>
                      <input className={inputCls} type="number" min={5} max={70} placeholder="12" value={form.age} readOnly={!!accountName} onChange={(e) => setForm({ ...form, age: e.target.value })} />
                    </div>
                    <div>
                      <label className={labelCls}>رقم موبايل وليّ الأمر / واتساب {accountName ? "(من الحساب)" : "*"}</label>
                      <input className={inputCls} dir="ltr" style={{ textAlign: "right" }} inputMode="tel" placeholder={brand.phoneDisplay} value={form.phone} readOnly={!!accountName} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                    </div>
                    <div>
                      <label className={labelCls}>اسم ولي الأمر <span className="font-bold text-[#0B0E14]/40">(اختياري)</span></label>
                      <input className={inputCls} placeholder="لو الطالب أقل من 18" value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelCls}>البريد الإلكتروني <span className="font-bold text-[#0B0E14]/40">(اختياري)</span></label>
                      <input className={inputCls} dir="ltr" style={{ textAlign: "right" }} type="email" placeholder="name@email.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelCls}>خبرته في البرمجة قد إيه؟</label>
                      <div className="flex flex-wrap gap-2">
                        {LEVELS.map((l) => (
                          <button key={l} type="button" onClick={() => setForm({ ...form, level: l })} className={`rounded-full border-2 border-[#0B0E14] px-3.5 py-1.5 text-[14px] font-extrabold transition ${form.level === l ? "bg-[#22ACE8] shadow-[2px_2px_0_#0B0E14]" : "bg-white hover:bg-[#E4F4FD]"}`}>{l}</button>
                        ))}
                      </div>
                    </div>
                    {type !== "trial" && (
                      <div className="sm:col-span-2">
                        <label className={labelCls} htmlFor="referral-code">كود صاحبك (اختياري) — خصم 10%</label>
                        <input
                          id="referral-code" dir="ltr" style={{ textAlign: "right" }} className={inputCls}
                          placeholder="مثال: ADAM0042" value={referralCode} maxLength={16}
                          onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                        />
                        <p className="mt-1 text-[12px] font-bold text-[#0B0E14]/45">
                          لو صاحبك مسجّل في يلا برمجة، اكتب كوده هنا وهو ياخد خصم 10% على الكورس.
                        </p>
                      </div>
                    )}
                    <div className="sm:col-span-2">
                      <label className={labelCls}>حابب تقولنا حاجة؟ <span className="font-bold text-[#0B0E14]/40">(اختياري)</span></label>
                      <textarea className={`${inputCls} min-h-[76px] resize-none`} placeholder="هدفك من الكورس، مواعيد تناسبك أكتر، أي سؤال في بالك…" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                    </div>
                  </div>

                  {err && <p className="mt-4 rounded-xl border-2 border-[#0B0E14] bg-[#FFD9D0] px-4 py-2.5 font-extrabold text-[#8F2408]">{err}</p>}

                  <div className="mt-6 flex gap-3">
                    <button onClick={() => setStep(1)} className="flex items-center gap-1.5 rounded-2xl border-2 border-[#0B0E14] bg-white px-5 py-3.5 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
                      <ArrowRight className="h-5 w-5" /> رجوع
                    </button>
                    <button onClick={submit} disabled={busy} className="flex flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-[#0B0E14] bg-[#22ACE8] py-3.5 text-lg font-black shadow-[4px_4px_0_#0B0E14] transition hover:-translate-y-0.5 disabled:opacity-60">
                      {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />}
                      {type === "trial" ? "أكّد الحصة المجانية" : "أكّد الاشتراك"}
                    </button>
                  </div>
                  <p className="mt-3 text-center text-[13px] font-semibold text-[#0B0E14]/50">
                    {type === "trial" ? "من غير أي بيانات دفع، ومن غير أي التزام بعد الحصة." : "مش هتدفع حاجة دلوقتي — هنكلّمك ونرتّب الدفع زي ما يناسبك، والتقسيط متاح."}
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
