"use client";

import { useEffect, useState } from "react";

const LINES = [
  { t: "def يلا_برمجه():", c: "text-branddeep" },
  { t: "    طالب = جديد('بطل مصر 🇪')", c: "text-ink" },
  { t: "    طالب.احضر_لايف()", c: "text-ink" },
  { t: "    ولي_الأمر.استلم_التقرير()", c: "text-ink" },
  { t: "    return 'مستقبل مشرق'", c: "text-green-500" },
];

/** نافذة كود بتكتب نفسها — خفيفة على المتصفح وبتوقف مع reduced-motion */
export default function CodeWindow() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCount(LINES.length);
      return;
    }
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setCount(i % (LINES.length + 2));
    }, 900);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-panel shadow-xl shadow-brand/10">
      <div className="flex items-center gap-2 border-b border-line bg-panel2 px-4 py-2.5">
        <span className="h-3 w-3 rounded-full bg-red-400/80" />
        <span className="h-3 w-3 rounded-full bg-yellow-400/80" />
        <span className="h-3 w-3 rounded-full bg-green-400/80" />
        <span className="ms-2 font-mono text-xs text-mut" dir="ltr">yalla.py</span>
      </div>
      <div className="space-y-2 p-5 font-mono text-sm leading-relaxed" dir="ltr">
        {LINES.slice(0, Math.min(count, LINES.length)).map((l, i) => (
          <p key={i} className={`${l.c} ${i === Math.min(count, LINES.length) - 1 ? "caret-line" : ""}`}>
            {l.t}
          </p>
        ))}
        {count === 0 && <p className="caret-line text-mut">&nbsp;</p>}
      </div>
    </div>
  );
}
