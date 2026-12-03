"use client";

import { useState } from "react";

/**
 * اللوجو الرسمي من public/logo.png زي ما هو بدون إعادة رسم.
 * خلفيته غامقة،所以在 الوضع الفاتح بيتعرض جوه بادج دايري غامق عشان يبان حلو.
 * لو الملف مش موجود في البيئة بيرجع لعلامة SVG مطابقة للأصل.
 */
export default function Logo({ size = 48 }: { size?: number }) {
  const [failed, setFailed] = useState(false);

  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#03070f] ring-2 ring-brand/40"
      style={{ width: size, height: size }}
    >
      {!failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/logo.png"
          alt="شعار يلا برمجه"
          width={size}
          height={size}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <svg viewBox="0 0 64 64" fill="none" width={size * 0.92} height={size * 0.92} aria-label="شعار يلا برمجه">
          <circle cx="32" cy="32" r="28.5" stroke="#00AEFF" strokeWidth="3" />
          <path d="M 47.5 9.5 A 28.5 28.5 0 0 1 59.5 26" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          <path d="M 5.4 22.5 A 28.5 28.5 0 0 0 5.4 41.5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M 13 15 L 9.5 12.5 M 11.5 21 L 7 20 M 13 26.5 L 9.5 28.5" stroke="#00AEFF" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M 51 15 L 54.5 12.5 M 52.5 21 L 57 20 M 51 26.5 L 54.5 28.5" stroke="#00AEFF" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="19.5" y="13.5" width="25" height="16.5" rx="2.5" stroke="#fff" strokeWidth="2.6" fill="#0c1622" />
          <path d="M 27.5 18 L 23.5 22 L 27.5 26" stroke="#00AEFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 36.5 18 L 40.5 22 L 36.5 26" stroke="#00AEFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 33.5 17 L 30.5 27" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="12.5" y="33.5" width="39" height="4" rx="2" fill="#00AEFF" />
          <path d="M 17 30 H 47 L 51 35.5 H 13 Z" fill="#fff" />
          <path d="M 24 45 L 20 48.5 L 24 52 M 40 45 L 44 48.5 L 40 52 M 28.5 48.5 H 35.5" stroke="#00AEFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
}
