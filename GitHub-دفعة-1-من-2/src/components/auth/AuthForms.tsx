"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, LoaderCircle, LockKeyhole, Phone, UserRound, UsersRound } from "lucide-react";

const field = "w-full rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-3 text-base font-semibold outline-none placeholder:font-medium placeholder:text-[#0B0E14]/35 focus:shadow-[3px_3px_0_#0B0E14] transition-shadow";
const label = "mb-1.5 block text-[14px] font-extrabold";
const errorBox = "mt-4 rounded-xl border-2 border-[#0B0E14] bg-[#FFE1E3] px-4 py-3 font-bold leading-6 text-[#941E35]";

function PasswordInput({
  id, value, onChange, autoComplete, placeholder,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <LockKeyhole className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#0B0E14]/40" />
      <input
        id={id}
        className={`${field} ps-11 pe-12`}
        dir="ltr"
        style={{ textAlign: "right" }}
        type={visible ? "text" : "password"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder || "8 أحرف على الأقل"}
        required
        minLength={8}
        maxLength={72}
      />
      <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"} className="absolute end-3.5 top-1/2 grid -translate-y-1/2 place-items-center text-[#0B0E14]/50 hover:text-[#0B0E14]">
        {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
      </button>
    </div>
  );
}

export function LoginForm() {
  const router = useRouter();
  const [studentPhone, setStudentPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentPhone, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذّر تسجيل الدخول");
      try { window.dispatchEvent(new Event("yalla-auth-change")); } catch {}
      router.replace("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "حصلت مشكلة، جرّب تاني");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <div>
        <label className={label} htmlFor="login-student-phone">رقم موبايل الطالب</label>
        <div className="relative">
          <Phone className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#0B0E14]/40" />
          <input id="login-student-phone" className={`${field} ps-11`} dir="ltr" style={{ textAlign: "right" }} type="tel" inputMode="tel" autoComplete="username" placeholder="01xxxxxxxxx" value={studentPhone} onChange={(e) => setStudentPhone(e.target.value)} required />
        </div>
      </div>
      <div className="mt-5">
        <label className={label} htmlFor="login-password">كلمة المرور</label>
        <PasswordInput id="login-password" value={password} onChange={setPassword} autoComplete="current-password" placeholder="اكتب كلمة المرور" />
      </div>

      {error && <p role="alert" className={errorBox}>{error}</p>}
      <button disabled={busy} className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#0B0E14] bg-[#0B0E14] py-3.5 text-lg font-black text-[#22ACE8] shadow-[4px_4px_0_#22ACE8] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60">
        {busy ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <ArrowLeft className="h-5 w-5" />}
        {busy ? "بنسجّل دخولك..." : "دخول إلى حسابي"}
      </button>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5 text-center font-bold text-[#0B0E14]/60">
        <span>لسه معندكش حساب؟</span>
        <Link href="/register" className="font-black text-[#0B7BC4] underline decoration-2 underline-offset-4">إنشاء حساب طالب جديد</Link>
      </div>
      <div className="mt-5 rounded-xl border border-[#0B0E14]/10 bg-[#F5FAFF] px-4 py-3 text-[13px] font-semibold leading-6 text-[#0B0E14]/55">
        الدخول برقم الطالب اللي اتسجّل بيه الحساب، مش برقم وليّ الأمر.
      </div>
    </form>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [form, setForm] = useState({ fullName: "", studentPhone: "", parentPhone: "", age: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const update = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (form.password.length < 8) return setError("كلمة المرور لازم تكون 8 أحرف على الأقل");
    if (form.password !== form.confirmPassword) return setError("كلمتا المرور مش متطابقتين — راجعهما وجرب تاني");
    setBusy(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: form.fullName,
          studentPhone: form.studentPhone,
          parentPhone: form.parentPhone,
          age: Number(form.age),
          password: form.password,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذّر إنشاء الحساب");
      try { window.dispatchEvent(new Event("yalla-auth-change")); } catch {}
      router.replace("/account");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "حصلت مشكلة، جرّب تاني");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <div>
        <label className={label} htmlFor="register-name">اسم الطالب بالكامل</label>
        <div className="relative">
          <UserRound className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#0B0E14]/40" />
          <input id="register-name" className={`${field} ps-11`} autoComplete="name" autoFocus maxLength={120} placeholder="الاسم رباعي" value={form.fullName} onChange={(e) => update("fullName", e.target.value)} required minLength={2} />
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="register-student-phone">رقم موبايل الطالب</label>
          <div className="relative">
            <Phone className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#0B0E14]/40" />
            <input id="register-student-phone" className={`${field} ps-11`} dir="ltr" style={{ textAlign: "right" }} type="tel" inputMode="tel" autoComplete="tel" placeholder="01xxxxxxxxx" value={form.studentPhone} onChange={(e) => update("studentPhone", e.target.value)} required />
          </div>
        </div>
        <div>
          <label className={label} htmlFor="register-parent-phone">رقم موبايل ولي الأمر</label>
          <div className="relative">
            <UsersRound className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#0B0E14]/40" />
            <input id="register-parent-phone" className={`${field} ps-11`} dir="ltr" style={{ textAlign: "right" }} type="tel" inputMode="tel" autoComplete="tel" placeholder="01xxxxxxxxx" value={form.parentPhone} onChange={(e) => update("parentPhone", e.target.value)} required />
          </div>
        </div>
      </div>

      <div className="mt-4">
        <label className={label} htmlFor="register-age">سن الطالب</label>
        <div className="relative">
          <span className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-[#0B0E14]/40">🎂</span>
          <input id="register-age" className={`${field} ps-11`} type="number" inputMode="numeric" min={5} max={70} placeholder="مثال: 12" value={form.age} onChange={(e) => update("age", e.target.value)} required />
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="register-password">كلمة المرور</label>
          <PasswordInput id="register-password" value={form.password} onChange={(value) => update("password", value)} autoComplete="new-password" />
        </div>
        <div>
          <label className={label} htmlFor="register-confirm-password">تأكيد كلمة المرور</label>
          <PasswordInput id="register-confirm-password" value={form.confirmPassword} onChange={(value) => update("confirmPassword", value)} autoComplete="new-password" placeholder="اكتبها مرة كمان" />
        </div>
      </div>

      {error && <p role="alert" className={errorBox}>{error}</p>}
      <button disabled={busy} className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#0B0E14] bg-[#22ACE8] py-3.5 text-lg font-black text-[#0B0E14] shadow-[4px_4px_0_#0B0E14] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60">
        {busy ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <ArrowLeft className="h-5 w-5" />}
        {busy ? "بنعمل حسابك..." : "أنشئ حساب الطالب"}
      </button>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5 text-center font-bold text-[#0B0E14]/60">
        <span>عندك حساب بالفعل؟</span>
        <Link href="/login" className="font-black text-[#0B7BC4] underline decoration-2 underline-offset-4">سجّل دخولك</Link>
      </div>
    </form>
  );
}
