"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import { useAuth } from "./AuthProvider";

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const dashHref = user?.role === "admin" ? "/admin" : user?.role === "teacher" ? "/teach" : user ? "/student" : "/login";
  const dashLabel = user?.role === "admin" ? "لوحة الأدمن" : user?.role === "teacher" ? "لوحة المدرس" : user ? "لوحتي" : "";

  const links = [
    { href: "/", label: "الرئيسية" },
    { href: "/teacher", label: "المدرس" },
    { href: "/books", label: "الكتب" },
    { href: "/courses", label: "الكورسات" },
  ];

  return (
    <header
      className={`sticky top-0 z-50 transition ${
        scrolled || open ? "border-b border-line bg-bg/90 backdrop-blur-md" : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-3">
          <Logo size={46} />
          <span className="text-xl font-black leading-none">
            يلا <span className="text-branddeep">برمجه</span>
            <span className="mt-0.5 block font-mono text-[10px] tracking-widest text-mut" dir="ltr">
              {"</>"} YALLA CODE
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-xl px-4 py-2 text-sm font-black transition ${
                pathname === l.href ? "bg-brand/10 text-branddeep" : "text-mut hover:text-branddeep"
              }`}
            >
              {l.label}
            </Link>
          ))}
          <ThemeToggle />
          {user ? (
            <>
              <Link href={dashHref} className="rounded-xl bg-brand px-4 py-2 text-sm font-black text-onbrand transition hover:bg-branddeep">
                {dashLabel}
              </Link>
              {user.role === "student" && (
                <Link href="/parent" className="rounded-xl border-2 border-line px-4 py-2 text-sm font-black text-mut transition hover:border-brand hover:text-branddeep">
                  تقارير ولي الأمر
                </Link>
              )}
              <button onClick={logout} className="rounded-xl border-2 border-line px-4 py-2 text-sm font-black text-mut transition hover:border-red-400 hover:text-red-500">
                خروج
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-xl border-2 border-brand/50 px-4 py-2 text-sm font-black text-branddeep transition hover:bg-brand/10">
                دخول
              </Link>
              <Link href="/register" className="rounded-xl bg-brand px-4 py-2 text-sm font-black text-onbrand transition hover:bg-branddeep">
                إنشاء حساب
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button aria-label="القائمة" onClick={() => setOpen((v) => !v)} className="flex h-10 w-10 flex-col items-center justify-center gap-1.5">
            <span className={`h-0.5 w-6 bg-branddeep transition ${open ? "translate-y-2 rotate-45" : ""}`} />
            <span className={`h-0.5 w-6 bg-branddeep transition ${open ? "opacity-0" : ""}`} />
            <span className={`h-0.5 w-6 bg-branddeep transition ${open ? "-translate-y-2 -rotate-45" : ""}`} />
          </button>
        </div>
      </div>

      {open && (
        <nav className="flex flex-col gap-1 border-t border-line px-4 py-3 md:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 font-black text-ink hover:bg-brand/10">
              {l.label}
            </Link>
          ))}
          {user ? (
            <>
              <Link href={dashHref} onClick={() => setOpen(false)} className="rounded-xl bg-brand px-3 py-3 text-center font-black text-onbrand">
                {dashLabel}
              </Link>
              {user.role === "student" && (
                <Link href="/parent" onClick={() => setOpen(false)} className="rounded-xl border-2 border-line px-3 py-3 text-center font-black text-mut">
                  تقارير ولي الأمر
                </Link>
              )}
              <button onClick={() => { setOpen(false); logout(); }} className="rounded-xl border-2 border-red-400/40 px-3 py-3 text-center font-black text-red-500">
                خروج
              </button>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Link href="/login" onClick={() => setOpen(false)} className="rounded-xl border-2 border-brand/50 px-3 py-3 text-center font-black text-branddeep">
                دخول
              </Link>
              <Link href="/register" onClick={() => setOpen(false)} className="rounded-xl bg-brand px-3 py-3 text-center font-black text-onbrand">
                إنشاء حساب
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
