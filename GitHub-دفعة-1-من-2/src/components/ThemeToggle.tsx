"use client";

import { Moon, Sun } from "lucide-react";

type Props = {
  className?: string;
};

export function ThemeToggle({ className = "" }: Props) {
  function toggle() {
    const dark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("yalla-theme", dark ? "dark" : "light");
    } catch {
      // ignore storage errors (private mode / blocked storage)
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="تبديل المظهر (فاتح/داكن)"
      title="تبديل المظهر"
      className={
        className ||
        "grid h-11 w-11 place-items-center rounded-xl border-2 border-[#0B0E14] bg-white shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5"
      }
    >
      <Sun className="hidden h-5 w-5 dark:block" />
      <Moon className="h-5 w-5 dark:hidden" />
    </button>
  );
}
