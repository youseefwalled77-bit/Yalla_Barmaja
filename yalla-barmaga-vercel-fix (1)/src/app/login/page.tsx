"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Btn, Card, ErrorBox, Field, inputCls } from "@/components/ui";
import { SUPPORT_WA, waUrl } from "@/lib/site";

type Account = { id: number; name: string; role: string; grade: string | null };

export default function LoginPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [guardianChoice, setGuardianChoice] = useState<{ id: number; name: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function go(role: string) {
    router.push(role === "admin" ? "/admin" : role === "teacher" ? "/teach" : "/student");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, password }),
    });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "حصل خطأ");
      return;
    }
    if (json.needSelect) {
      setAccounts(json.accounts);
      return;
    }
    await refresh();
    if (json.viaGuardian) setGuardianChoice({ id: json.user.id, name: json.user.name });
    else go(json.user.role);
  }

  async function choose(id: number) {
    setError("");
    setBusy(true);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, password, accountId: id }),
    });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "حصل خطأ");
      return;
    }
    await refresh();
    if (json.viaGuardian) setGuardianChoice({ id: json.user.id, name: json.user.name });
    else go(json.user.role);
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-md px-4 py-16">
        <Card>
          <h1 className="text-2xl font-black text-ink">تسجيل الدخول</h1>
          <p className="mt-1 text-sm text-mut">برقم الطالب أو رقم ولي الأمر — والباسورد.</p>

          {!accounts && !guardianChoice && (
            <form onSubmit={submit} className="mt-6 space-y-4">
              <Field label="رقم الموبايل">
                <input value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" inputMode="tel" className={`${inputCls} text-end`} placeholder="01xxxxxxxxx" />
              </Field>
              <Field label="الباسورد">
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" className={`${inputCls} text-end`} />
              </Field>
              {error && <ErrorBox text={error} />}
              <Btn type="submit" disabled={busy} className="w-full">{busy ? "ثانية..." : "ادخل"}</Btn>
              <a
                href={waUrl(SUPPORT_WA, "السلام عليكم، نسيت كلمة المرور وعايز أعملها Reset")}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center text-sm font-black text-branddeep underline-offset-4 hover:underline"
              >
                نسيت الباسورد؟ ابعتلنا واتساب والأدمن يعملك Reset
              </a>
            </form>
          )}

          {accounts && (
            <div className="mt-6 space-y-3">
              <p className="text-sm font-bold text-mut">في أكتر من حساب على الرقم ده — اختار حسابك:</p>
              {accounts.map((a) => (
                <button
                  key={a.id}
                  onClick={() => choose(a.id)}
                  disabled={busy}
                  className="w-full rounded-xl border-2 border-line bg-panel2 px-4 py-3 text-start font-black text-ink transition hover:border-brand"
                >
                  {a.name}
                  <span className="ms-2 text-xs font-bold text-mut">
                    {a.role === "student" ? `طالب — ${a.grade ?? ""}` : a.role === "teacher" ? "مدرس" : "أدمن"}
                  </span>
                </button>
              ))}
            </div>
          )}

          {guardianChoice && (
            <div className="mt-6 space-y-3">
              <p className="text-sm font-bold text-mut">
                دخلت برقم ولي الأمر — عايز تعمل إيه دلوقتي؟
              </p>
              <Btn className="w-full" onClick={() => go("student")}>دخول الطالب ({guardianChoice.name})</Btn>
              <Btn variant="ghost" className="w-full" onClick={() => router.push("/parent")}>تقارير ولي الأمر</Btn>
            </div>
          )}

          <p className="mt-6 text-center text-sm text-mut">
            أول مرة؟{" "}
            <Link href="/register" className="font-black text-branddeep underline-offset-4 hover:underline">
              أنشئ حسابك
            </Link>
          </p>
        </Card>
      </main>
      <Footer />
    </>
  );
}
