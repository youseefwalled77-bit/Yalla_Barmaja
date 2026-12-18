import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, BadgeCheck, CalendarDays, GraduationCap, QrCode } from "lucide-react";
import QRCode from "qrcode";
import { db } from "@/db";
import { courseBySlug } from "@/db/catalogue";
import { brand } from "@/lib/brand";
import { ThemeToggle } from "@/components/ThemeToggle";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  return { title: "تحقق من شهادة | يلا برمجة", robots: { index: false, follow: false } };
}

export default async function CertificatePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const cert = await db.first("certificates", { code: code.trim().toUpperCase() });
  if (!cert) notFound();
  const course = await courseBySlug(cert.courseSlug, true).catch(() => null);
  const verifyUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "https://yallaprogramming.com"}/cert/${cert.code}`;
  const qr = await QRCode.toDataURL(verifyUrl, { width: 200, margin: 1, color: { dark: "#0B0E14", light: "#ffffff" } });

  return (
    <main className="grid min-h-screen place-items-center bg-[#F5FAFF] px-4 py-12">
      <article className="w-full max-w-2xl overflow-hidden rounded-[28px] border-2 border-[#0B0E14] bg-white shadow-[8px_8px_0_#0B0E14]">
        <header className="flex flex-wrap items-center justify-between gap-4 bg-[#0B0E14] px-7 py-6 text-[#F5FAFF]">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={brand.logo} alt="" className="h-14 w-14 rounded-full" />
            <div>
              <p className="text-2xl font-black">{brand.name}</p>
              <p dir="ltr" className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#7FD4F7]">{brand.english}</p>
            </div>
          </div>
          <span className="flex items-center gap-2 rounded-full border border-[#22ACE8]/50 bg-[#22ACE8]/10 px-3.5 py-1.5 text-[13px] font-black text-[#7FD4F7]">
            <BadgeCheck className="h-4 w-4" /> شهادة موثّقة
          </span>
        </header>

        <div className="px-7 py-8 text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full border-2 border-[#0B0E14] bg-[#22ACE8] shadow-[3px_3px_0_#0B0E14]">
            <GraduationCap className="h-8 w-8" />
          </span>
          <p className="mt-5 text-[13px] font-extrabold tracking-[0.2em] text-[#0B0E14]/45">شهادة إتمام معتمدة</p>
          <h1 className="mt-2 text-4xl font-black">{cert.studentName}</h1>
          <p className="mt-3 text-lg font-bold leading-8 text-[#0B0E14]/65">
            أتمّ الكورس بنجاح «<span className="font-black text-[#0B0E14]">{cert.courseTitle}</span>»
            {course ? ` (${course.sessions} حصة مباشرة)` : ""}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt={`QR للتحقق من الشهادة ${cert.code}`} className="h-36 w-36 rounded-2xl border-2 border-[#0B0E14]/10 p-2" />
            <div className="space-y-2 text-start font-bold">
              <p className="flex items-center gap-2"><QrCode className="h-5 w-5 text-[#0B7BC4]" /> كود التحقق: <span dir="ltr" className="font-mono text-[#0B0E14]">{cert.code}</span></p>
              <p className="flex items-center gap-2"><CalendarDays className="h-5 w-5 text-[#0B7BC4]" /> تاريخ الإصدار: {new Intl.DateTimeFormat("ar-EG", { dateStyle: "long" }).format(new Date(cert.issuedAt))}</p>
              <p className="flex items-center gap-2"><Award className="h-5 w-5 text-[#0B7BC4]" /> الكورس: {cert.courseSlug}</p>
            </div>
          </div>

          <p className="mx-auto mt-7 max-w-md rounded-2xl bg-[#E4F4FD] px-5 py-4 text-[14px] font-bold leading-7 text-[#0B0E14]/70">
            أي حد يقدر يتأكد من صحة الشهادة دي بمسح الـ QR أو فتح الرابط: <span dir="ltr" className="break-all font-mono text-[12px]">{verifyUrl}</span>
          </p>
          <Link href="/" className="mt-6 inline-block rounded-2xl border-2 border-[#0B0E14] bg-[#22ACE8] px-6 py-3 font-black shadow-[3px_3px_0_#0B0E14]">
            الموقع الرئيسي
          </Link>
        </div>
      </article>
    </main>
  );
}
