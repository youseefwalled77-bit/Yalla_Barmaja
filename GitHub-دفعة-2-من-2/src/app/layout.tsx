import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Cairo, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800", "900", "1000"],
  variable: "--font-cairo",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "يلا برمجة | أكاديمية عربية لتعليم البرمجة بالمشاريع",
  description:
    "حصص برمجة مباشرة بالعربي بمجموعات صغيرة، من سكراتش وبايثون للأطفال لحد الذكاء الاصطناعي واحتراف تطوير الويب. احجز حصتك التجريبية المجانية دلوقتي.",
  keywords: ["تعليم برمجة", "برمجة أطفال", "بايثون", "سكراتش", "ذكاء اصطناعي", "كورسات برمجة عربي"],
  openGraph: {
    title: "يلا برمجة — مش هتحفظ كود، هتبني بيه",
    description: "أكاديمية عربية لتعليم البرمجة بالمشاريع الحقيقية. الحصة التجريبية الأولى مجانية.",
    type: "website",
    locale: "ar_EG",
  },
};

export const viewport: Viewport = {
  themeColor: "#0B0E14",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning className={`${cairo.variable} ${mono.variable}`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('yalla-theme');if(t==='dark'){document.documentElement.classList.add('dark')}else{document.documentElement.classList.remove('dark')}}catch(e){}",
          }}
        />
      </head>
      <body className="bg-[#F5FAFF] font-sans text-[#0B0E14] antialiased">{children}</body>
    </html>
  );
}
