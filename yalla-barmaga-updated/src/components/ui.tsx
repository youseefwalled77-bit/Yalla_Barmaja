"use client";

import type { ReactNode } from "react";

export function Btn({
  children,
  onClick,
  type = "button",
  variant = "primary",
  disabled,
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "primary" | "ghost" | "danger";
  disabled?: boolean;
  className?: string;
}) {
  const base =
    "rounded-xl px-6 py-3 text-base font-black transition active:scale-[0.98] disabled:opacity-50";
  const styles = {
    primary: "bg-brand text-onbrand hover:bg-branddeep shadow-lg shadow-brand/25",
    ghost: "border-2 border-brand/50 text-branddeep hover:bg-brand/10",
    danger: "border-2 border-red-400/50 text-red-500 hover:bg-red-400/10",
  }[variant];
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`${base} ${styles} ${className}`}>
      {children}
    </button>
  );
}

export function Field({
  label,
  error,
  children,
  hint,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-bold text-ink">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-mut">{hint}</span>}
      {error && (
        <span role="alert" className="mt-1 block text-xs font-bold text-red-500">
          {error}
        </span>
      )}
    </label>
  );
}

export const inputCls =
  "w-full rounded-xl border-2 border-line bg-panel px-4 py-3 text-ink placeholder:text-mut/60 outline-none transition focus:border-brand";

export function Badge({ children, tone = "brand" }: { children: ReactNode; tone?: "brand" | "mut" | "ok" | "warn" | "bad" }) {
  const tones = {
    brand: "border-brand/40 bg-brand/10 text-branddeep",
    mut: "border-line bg-panel2 text-mut",
    ok: "border-green-500/40 bg-green-500/10 text-green-600 dark:text-green-400",
    warn: "border-yellow-500/40 bg-yellow-500/10 text-yellow-600 dark:text-yellow-400",
    bad: "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400",
  }[tone];
  return (
    <span className={`inline-block rounded-full border px-3 py-1 text-xs font-bold ${tones}`}>{children}</span>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-line bg-panel p-6 ${className}`}>{children}</div>
  );
}

export function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-line bg-panel/50 p-10 text-center text-mut">
      {text}
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex items-center justify-center gap-2 p-10 text-mut" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
      بيحمّل...
    </div>
  );
}

export function ErrorBox({ text }: { text: string }) {
  return (
    <div role="alert" className="rounded-2xl border-2 border-red-400/50 bg-red-400/10 p-5 text-center font-bold text-red-500">
      {text}
    </div>
  );
}

export function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: { key: string; label: string }[];
  active: string;
  onChange: (k: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {tabs.map((tb) => (
        <button
          key={tb.key}
          onClick={() => onChange(tb.key)}
          className={`rounded-xl px-4 py-2.5 text-sm font-black transition ${
            active === tb.key ? "bg-brand text-onbrand shadow-md shadow-brand/25" : "border-2 border-line text-mut hover:border-brand/50 hover:text-branddeep"
          }`}
        >
          {tb.label}
        </button>
      ))}
    </div>
  );
}

export function Code({ children }: { children: ReactNode }) {
  return (
    <span className="font-mono text-branddeep" dir="ltr">
      {children}
    </span>
  );
}
