"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowUpLeft, ChartNoAxesColumn, LogIn, Mail, Menu, MessageCircle, Phone, Sparkles, Trophy, UserRound, UserRoundPlus, X } from "lucide-react";
import { brand } from "@/lib/brand";
import BookingModal from "./BookingModal";
import { ThemeToggle } from "./ThemeToggle";

export function Logo({ dark = false, size = 48 }: { dark?: boolean; size?: number }) {
  const [first, ...rest] = brand.name.split(" ");
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label={`${brand.name} — الرئيسية`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={brand.logo}
        alt={`شعار ${brand.name}`}
        width={size}
        height={size}
        className={`shrink-0 rounded-full ${dark ? "ring-2 ring-white/25" : "ring-2 ring-[#0B0E14]/10"}`}
        style={{ width: size, height: size }}
      />
      <span className="leading-none">
        <span className={`block text-[22px] font-black tracking-tight ${dark ? "text-[#F5FAFF]" : "text-[#0B0E14]"}`}>
          {first} <span className="text-[#22ACE8]">{rest.join(" ")}</span>
        </span>
        <span className={`mt-0.5 block font-mono text-[9px] font-bold tracking-[0.28em] ${dark ? "text-white/50" : "text-[#0B0E14]/45"}`} dir="ltr">
          {brand.english}
        </span>
      </span>
    </Link>
  );
}

const LINKS = [
  { href: "/#courses", label: "الكورسات" },
  { href: "/store", label: "المتجر" },
  { href: "/#paths", label: "مسارات حسب السن" },
  { href: "/#instructor", label: "المدرّس" },
  { href: "/#how", label: "بنعلّم إزاي" },
  { href: "/#quiz", label: "اختبر نفسك" },
  { href: "/#prices", label: "الأسعار" },
  { href: "/#faq", label: "أسئلة شائعة" },
];

export function Header() {
  const [openPathname, setOpenPathname] = useState<string | null>(null);
  const [booking, setBooking] = useState(false);
  const [studentName, setStudentName] = useState<string | null>(null);
  const pathname = usePathname();
  const open = openPathname === pathname;
  const setOpen = useCallback((value: boolean) => setOpenPathname(value ? pathname : null), [pathname]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch("/api/auth/me", { cache: "no-store" });
        if (!active) return;
        if (!response.ok) {
          setStudentName(null);
          return;
        }
        const data = await response.json();
        if (active) setStudentName(data.student?.fullName || null);
      } catch {
        if (active) setStudentName(null);
      }
    };
    void load();
    const onAuth = () => void load();
    window.addEventListener("yalla-auth-change", onAuth);
    return () => {
      active = false;
      window.removeEventListener("yalla-auth-change", onAuth);
    };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  return (
    <>
      <div className="bg-[#0B0E14] px-4 py-2.5 text-center text-[13px] font-bold text-[#F5FAFF]">
        <Sparkles className="mb-0.5 ms-1 inline h-4 w-4 text-[#22ACE8]" />
        <span className="mx-1">{brand.announcement}</span>
        <button onClick={() => setBooking(true)} className="ms-2 inline font-black text-[#7FD4F7] underline decoration-2 underline-offset-4 hover:text-[#22ACE8]">
          احجز مكانك
        </button>
      </div>
      <header className="sticky top-0 z-50 border-b-2 border-[#0B0E14] bg-[#F5FAFF]/95 backdrop-blur">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-0.5 xl:flex" aria-label="التنقل الرئيسي">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-full px-2.5 py-2 text-[14px] font-extrabold transition hover:bg-[#E4F4FD] 2xl:px-3.5 2xl:text-[15px]">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <a href={`tel:${brand.phone}`} dir="ltr" className="hidden items-center gap-1.5 font-mono text-[13px] font-bold 2xl:flex">
              <Phone className="h-4 w-4" /> {brand.phoneDisplay}
            </a>
            <button
              onClick={() => setBooking(true)}
              className="hidden items-center gap-1.5 rounded-full border-2 border-[#0B0E14] bg-[#0B7BC4] px-4 py-2.5 font-black text-white shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5 hover:shadow-[5px_5px_0_#0B0E14] lg:inline-flex"
            >
              حصة مجانية <ArrowUpLeft className="h-4 w-4" />
            </button>
            <Link
              href={studentName ? "/account" : "/login"}
              className="hidden items-center gap-1.5 rounded-full border-2 border-[#0B0E14] bg-white px-3.5 py-2.5 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5 lg:inline-flex"
            >
              {studentName ? <UserRound className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
              {studentName ? "حسابي" : "دخول"}
            </Link>
            {studentName && (
              <Link href="/account" className="hidden items-center gap-1.5 rounded-full border-2 border-[#0B0E14] bg-[#22ACE8] px-3.5 py-2.5 font-black text-[#0B0E14] shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5 xl:inline-flex">
                <ChartNoAxesColumn className="h-4 w-4" /> تقدمي
              </Link>
            )}
            {!studentName && (
              <Link
                href="/register"
                className="hidden items-center gap-1.5 rounded-full border-2 border-[#0B0E14] bg-[#22ACE8] px-3.5 py-2.5 font-black text-[#0B0E14] shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5 lg:inline-flex"
              >
                <UserRoundPlus className="h-4 w-4" /> حساب جديد
              </Link>
            )}
            <ThemeToggle />
            <Link href="/leaderboard" aria-label="لوحة المتصدرين" title="لوحة المتصدرين" className="hidden h-11 w-11 place-items-center rounded-xl border-2 border-[#0B0E14] bg-white shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5 md:grid">
              <Trophy className="h-5 w-5" />
            </Link>
            <button onClick={() => setOpen(!open)} aria-label={open ? "إغلاق القائمة" : "فتح القائمة"} aria-expanded={open} aria-controls="mobile-nav" className="grid h-11 w-11 place-items-center rounded-xl border-2 border-[#0B0E14] bg-white shadow-[3px_3px_0_#0B0E14] xl:hidden">
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {open && (
          <nav id="mobile-nav" className="animate-pop border-t-2 border-[#0B0E14] bg-[#F5FAFF] px-4 py-4 xl:hidden">
            <div className="grid gap-1">
              {LINKS.map((l) => (
                <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 text-lg font-extrabold hover:bg-[#E4F4FD]">
                  {l.label}
                </Link>
              ))}
              <Link href={studentName ? "/account" : "/login"} onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-xl bg-[#E4F4FD] px-4 py-3 text-lg font-black">
                <UserRound className="h-5 w-5" /> {studentName ? `حساب ${studentName.split(" ")[0]}` : "تسجيل الدخول"}
              </Link>
              {studentName && <Link href="/account" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-xl px-4 py-3 text-lg font-black hover:bg-[#E4F4FD]"><ChartNoAxesColumn className="h-5 w-5" /> تقدمي في الكورسات</Link>}
              {!studentName && <Link href="/register" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-xl px-4 py-3 text-lg font-black hover:bg-[#E4F4FD]"><UserRoundPlus className="h-5 w-5" /> إنشاء حساب طالب جديد</Link>}
              <Link href="/leaderboard" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-xl px-4 py-3 text-lg font-black hover:bg-[#E4F4FD]"><Trophy className="h-5 w-5" /> لوحة المتصدرين</Link>
              <Link href="/projects" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-xl px-4 py-3 text-lg font-black hover:bg-[#E4F4FD]"><Sparkles className="h-5 w-5" /> معرض المشاريع</Link>
              <button
                onClick={() => { setOpen(false); setBooking(true); }}
                className="mt-2 rounded-2xl border-2 border-[#0B0E14] bg-[#0B7BC4] py-3.5 text-lg font-black text-white shadow-[4px_4px_0_#0B0E14]"
              >
                احجز حصة تجريبية مجانية
              </button>
            </div>
          </nav>
        )}
      </header>
      {booking && <BookingModal onClose={() => setBooking(false)} />}
    </>
  );
}

export function Footer() {
  const year = 2026;
  const socials = [
    { key: "facebook", label: "فيسبوك", href: brand.socials.facebook, text: "f" },
    { key: "instagram", label: "إنستجرام", href: brand.socials.instagram, text: "ig" },
    { key: "youtube", label: "يوتيوب", href: brand.socials.youtube, text: "yt" },
  ].filter((item) => item.href);

  return (
    <footer className="border-t-2 border-[#0B0E14] bg-[#0B0E14] text-[#F5FAFF]">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo dark />
          <p className="mt-5 max-w-sm font-semibold leading-8 text-white/60">
            أكاديمية عربية أونلاين لتعليم البرمجة بالمشاريع العملية. تعلّم خطوة بخطوة، وتواصل مباشر مع المدرّس ومتابعة للأهل.
          </p>
          <div className="mt-6 flex gap-2.5">
            {socials.map((item) => (
              <a key={item.key} href={item.href} target="_blank" rel="noopener noreferrer" aria-label={item.label} dir="ltr" className="grid h-11 w-11 place-items-center rounded-xl border-2 border-white/25 font-mono text-sm font-bold transition hover:-translate-y-0.5 hover:border-[#22ACE8] hover:bg-[#22ACE8] hover:text-[#0B0E14]">
                {item.text}
              </a>
            ))}
            {brand.whatsapp && (
              <a href={brand.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="واتساب" className="grid h-11 w-11 place-items-center rounded-xl border-2 border-white/25 transition hover:-translate-y-0.5 hover:border-[#22ACE8] hover:bg-[#22ACE8] hover:text-[#0B0E14]">
                <MessageCircle className="h-5 w-5" />
              </a>
            )}
          </div>
        </div>
        <div>
          <h4 className="font-black text-[#22ACE8]">الكورسات</h4>
          <ul className="mt-4 space-y-2.5 font-bold text-white/65">
            {[
              ["scratch-stars", "سكراتش للأطفال"],
              ["python-from-zero", "بايثون من الصفر"],
              ["roblox-game-dev", "ألعاب Roblox"],
              ["ai-explorers", "الذكاء الاصطناعي"],
              ["frontend-pro", "احتراف الواجهات"],
            ].map(([s, t]) => (
              <li key={s}><Link className="transition hover:text-white" href={`/courses/${s}`}>{t}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="font-black text-[#22ACE8]">الأكاديمية</h4>
          <ul className="mt-4 space-y-2.5 font-bold text-white/65">
            <li><Link className="hover:text-white" href="/#instructor">المدرّس</Link></li>
            <li><Link className="hover:text-white" href="/#how">بنعلّم إزاي</Link></li>
            <li><Link className="hover:text-white" href="/#prices">الأسعار والباقات</Link></li>
            <li><Link className="hover:text-white" href="/#track">تابع حجزك</Link></li>
            <li><Link className="hover:text-white" href="/store">متجر الكتب والملازم</Link></li>
            <li><Link className="hover:text-white" href="/projects">معرض مشاريع الطلاب</Link></li>
            <li><Link className="hover:text-white" href="/leaderboard">لوحة المتصدرين</Link></li>
            <li><Link className="hover:text-white" href="/login">دخول الطالب</Link></li>
            <li><Link className="hover:text-white" href="/register">إنشاء حساب طالب</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-black text-[#22ACE8]">كلّمنا</h4>
          <ul className="mt-4 space-y-3 font-bold text-white/65">
            <li className="flex items-center gap-2.5"><Phone className="h-4.5 w-4.5 shrink-0 text-[#7FD4F7]" /><a href={`tel:${brand.phone}`} dir="ltr" className="font-mono text-sm hover:text-white">{brand.phoneDisplay}</a></li>
            <li className="flex items-center gap-2.5"><Mail className="h-4.5 w-4.5 shrink-0 text-[#7FD4F7]" /><a href={`mailto:${brand.email}`} dir="ltr" className="font-mono text-sm hover:text-white">{brand.email}</a></li>
            <li className="leading-7">حصص مباشرة أونلاين من أي مكان، يومياً ما عدا الجمعة، من 4 عصراً لحد 10 مساءً بتوقيت القاهرة.</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/12">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-[13px] font-bold text-white/45 sm:px-6">
          <p>© {year} {brand.name}. كل الحقوق محفوظة.</p>
          <p dir="ltr" className="font-mono tracking-wider">while (alive) {"{"} keep_coding() {"}"}</p>
        </div>
      </div>
    </footer>
  );
}
