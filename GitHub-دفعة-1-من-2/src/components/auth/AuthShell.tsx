import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpLeft, Code2, GraduationCap, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/chrome";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function AuthShell({
  children,
  kicker,
  title,
  description,
}: {
  children: ReactNode;
  kicker: string;
  title: string;
  description: string;
}) {
  return (
    <main className="grid-paper min-h-screen px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-7 flex items-center justify-between gap-4">
          <Logo />
          <Link href="/" className="flex items-center gap-1.5 rounded-full border-2 border-[#0B0E14] bg-white px-4 py-2 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
            للموقع <ArrowUpLeft className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid overflow-hidden rounded-[28px] border-2 border-[#0B0E14] bg-white shadow-[8px_8px_0_#0B0E14] lg:min-h-[630px] lg:grid-cols-2">
          <aside className="order-2 relative overflow-hidden bg-[#0B0E14] p-8 text-[#F5FAFF] sm:p-10 lg:order-1 lg:p-12">
            <div className="dots-light pointer-events-none absolute inset-0 opacity-70" />
            <div className="relative z-10 flex h-full flex-col">
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#22ACE8]/55 bg-[#22ACE8]/10 px-3 py-1.5 text-[13px] font-extrabold text-[#7FD4F7]">
                <Sparkles className="h-4 w-4" /> تعلّم وتابع تقدمك
              </span>
              <h2 className="mt-7 text-3xl font-black leading-tight sm:text-4xl">
                كل مشروع يبدأ<br />بـ <span className="text-[#22ACE8]">أول سطر كود.</span>
              </h2>
              <p className="mt-4 max-w-md font-semibold leading-8 text-white/65">
                حسابك بيجمع حجوزات الكورسات في مكان واحد، ويسهّل عليك حجز الحصة التجريبية ومتابعة موعدها.
              </p>

              <div className="my-8 rounded-2xl border border-white/15 bg-[#101D2E] p-5 font-mono text-[14px] leading-8" dir="ltr">
                <p className="text-white/40"># start learning</p>
                <p><span className="text-[#7FD4F7]">student</span> = <span className="text-[#22ACE8]">&quot;your_name&quot;</span></p>
                <p><span className="text-[#7FD4F7]">project</span> = build(<span className="text-[#22ACE8]">&quot;your_idea&quot;</span>)</p>
                <p>keep_learning<span className="animate-blink text-[#22ACE8]">▌</span></p>
              </div>

              <div className="mt-auto grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                {[
                  { Icon: ShieldCheck, t: "بياناتك محمية" },
                  { Icon: GraduationCap, t: "حجوزاتك في مكان واحد" },
                  { Icon: Code2, t: "مسار مناسب لسنّك" },
                ].map(({ Icon, t }) => (
                  <div key={t} className="flex items-center gap-2.5 rounded-xl border border-white/12 bg-white/5 px-3.5 py-3 font-bold text-white/75">
                    <Icon className="h-5 w-5 shrink-0 text-[#22ACE8]" /> {t}
                  </div>
                ))}
              </div>
            </div>
          </aside>

          <section className="order-1 p-6 sm:p-10 lg:order-2 lg:p-12">
            <span className="inline-flex rounded-full border-2 border-[#0B0E14] bg-[#22ACE8]/15 px-3.5 py-1 font-mono text-[11px] font-bold tracking-[0.12em]" dir="ltr">{kicker}</span>
            <h1 className="mt-4 text-3xl font-black leading-tight sm:text-[38px]">{title}</h1>
            <p className="mt-2 font-semibold leading-7 text-[#0B0E14]/60">{description}</p>
            <div className="mt-7">{children}</div>
          </section>
        </div>

        <p className="mt-5 text-center text-[13px] font-bold text-[#0B0E14]/45">
          بحسابك تقدر تسجّل في الدورات وتتواصل مع مدرّسي {" "}
          <Link href="/" className="text-[#0B7BC4] underline underline-offset-4">يلا برمجة</Link>
        </p>
      </div>
    </main>
  );
}
