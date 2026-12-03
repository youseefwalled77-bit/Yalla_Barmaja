"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Btn, Card, Field, inputCls } from "@/components/ui";
import { GRADES, TRACKS, isPrimary } from "@/lib/validate";

export default function RegisterPage() {
  const router = useRouter();
  const [grade, setGrade] = useState("");
  const [track, setTrack] = useState("");
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const primary = grade ? isPrimary(grade) : false;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrs({});
    setBusy(true);
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"),
        grade,
        track,
        studentPhone: fd.get("studentPhone") ?? "",
        guardianPhone: fd.get("guardianPhone"),
        password: fd.get("password"),
      }),
    });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) {
      setErrs(json.errors ?? { form: json.error ?? "حصل خطأ" });
      return;
    }
    setDone(true);
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-lg px-4 py-14">
        <Card>
          {done ? (
            <div className="py-6 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand text-3xl font-black text-onbrand">تم</div>
              <h1 className="mt-4 text-2xl font-black text-ink">حسابك اتعمل يا بطل</h1>
              <p className="mt-2 text-sm leading-relaxed text-mut">
                دلوقتي سجّل دخول واحجز حصتك المجانية — هتلاقي الباقات اللي على قد صفك وشعبتك.
              </p>
              <Btn className="mt-6 w-full" onClick={() => router.push("/login")}>يلا دخول</Btn>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-black text-ink">إنشاء حساب طالب</h1>
              <p className="mt-1 text-sm text-mut">خطوات قليلة وتبقى معانا</p>
              <form onSubmit={submit} className="mt-6 space-y-4">
                <Field label="الاسم رباعي" error={errs.name} hint="مثال: محمد أحمد سعيد علي">
                  <input name="name" className={inputCls} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="الصف" error={errs.grade}>
                    <select name="grade" value={grade} onChange={(e) => setGrade(e.target.value)} className={inputCls}>
                      <option value="" disabled>اختار صفك</option>
                      {GRADES.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="الشعبة" error={errs.track}>
                    <select name="track" value={track} onChange={(e) => setTrack(e.target.value)} className={inputCls}>
                      <option value="" disabled>عربي ولا لغات؟</option>
                      {TRACKS.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </Field>
                </div>
                {!primary && grade !== "" && (
                  <Field label="رقم الطالب (موبايل)" error={errs.studentPhone}>
                    <input name="studentPhone" dir="ltr" inputMode="tel" className={`${inputCls} text-end`} placeholder="01xxxxxxxxx" />
                  </Field>
                )}
                {primary && (
                  <p className="rounded-xl bg-brand/10 p-3 text-sm font-bold text-branddeep">
                    طالما في ابتدائي — مش هنطلب رقمك أنت، رقم ولي الأمر بس كفاية
                  </p>
                )}
                <Field label="رقم ولي الأمر" error={errs.guardianPhone}>
                  <input name="guardianPhone" dir="ltr" inputMode="tel" className={`${inputCls} text-end`} placeholder="01xxxxxxxxx" />
                </Field>
                <Field label="الباسورد" error={errs.password} hint="٦ حروف أو أرقام على الأقل">
                  <input name="password" type="password" dir="ltr" className={`${inputCls} text-end`} />
                </Field>
                {errs.form && <p role="alert" className="text-sm font-black text-red-500">{errs.form}</p>}
                <Btn type="submit" disabled={busy} className="w-full">{busy ? "ثانية..." : "أنشئ الحساب"}</Btn>
              </form>
              <p className="mt-5 text-center text-sm text-mut">
                عندك حساب؟{" "}
                <Link href="/login" className="font-black text-branddeep underline-offset-4 hover:underline">
                  سجّل دخول
                </Link>
              </p>
            </>
          )}
        </Card>
      </main>
      <Footer />
    </>
  );
}
