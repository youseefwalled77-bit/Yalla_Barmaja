import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Cairo } from "next/font/google";
import AuthProvider from "@/components/AuthProvider";
import "./globals.css";

const cairo = Cairo({ subsets: ["arabic", "latin"], variable: "--font-cairo", display: "swap" });

export const metadata: Metadata = {
  title: "يلا برمجه | برمجة وذكاء اصطناعي لطلاب مصر",
  description:
    "منصة يلا برمجه: حصص لايف على Google Meet في البرمجة والذكاء الاصطناعي لطلاب مصر من رابعة ابتدائي لثانية ثانوي، عربي ولغات، مع تقرير دوري لولي الأمر.",
};

/** الوضع الافتراضي Light دائماً حتى لو جهاز المستخدم Dark */
const themeScript = `(function(){try{var t=localStorage.getItem("yalla-theme");if(t==="dark"){document.documentElement.classList.add("dark");}}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
