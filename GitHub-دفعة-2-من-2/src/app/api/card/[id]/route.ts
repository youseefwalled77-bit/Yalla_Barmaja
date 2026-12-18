import { NextResponse } from "next/server";
import { db } from "@/db";
import { getCurrentStudent } from "@/lib/auth";
import { rankForXp } from "@/lib/gamify";
import { brand } from "@/lib/brand";

export const dynamic = "force-dynamic";

function esc(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const studentId = Number(id);
  if (!Number.isInteger(studentId)) return NextResponse.json({ error: "id غير صحيح" }, { status: 400 });

  const current = await getCurrentStudent();
  if (!current || current.id !== studentId) {
    return NextResponse.json({ error: "الكارت ده متاح لصاحب الحساب بس" }, { status: 401 });
  }
  const student = await db.first("students", { id: studentId });
  if (!student) return NextResponse.json({ error: "مش موجود" }, { status: 404 });

  const rank = rankForXp(student.xp);
  const origin = new URL(req.url).origin;
  const logoUrl = `${origin}/images/logo.png`;
  const firstName = student.fullName.split(" ")[0];
  const idNo = `YLA-${String(student.id).padStart(5, "0")}`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="640" height="400" viewBox="0 0 640 400" direction="rtl">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0B0E14"/>
      <stop offset="1" stop-color="#10233A"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#22ACE8"/>
      <stop offset="1" stop-color="#7FD4F7"/>
    </linearGradient>
  </defs>
  <rect width="640" height="400" rx="28" fill="url(#bg)"/>
  <circle cx="560" cy="60" r="150" fill="#22ACE8" opacity="0.12"/>
  <circle cx="60" cy="360" r="110" fill="#22ACE8" opacity="0.10"/>
  <rect x="24" y="24" width="592" height="352" rx="22" fill="none" stroke="#22ACE8" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="10 8"/>
  <image xlink:href="${logoUrl}" href="${logoUrl}" x="500" y="36" width="92" height="92" style="border-radius:46px"/>
  <text x="36" y="66" font-family="Tajawal, Cairo, Arial, sans-serif" font-size="30" font-weight="900" fill="#FFFFFF" text-anchor="start">${esc(brand.name)}</text>
  <text x="36" y="94" font-family="monospace" font-size="13" letter-spacing="3" fill="#7FD4F7" text-anchor="start" direction="ltr">${esc(brand.english)}</text>
  <text x="36" y="150" font-family="Tajawal, Cairo, Arial, sans-serif" font-size="15" fill="#9FB6CC" text-anchor="start">STUDENT ID CARD</text>
  <text x="36" y="205" font-family="Tajawal, Cairo, Arial, sans-serif" font-size="44" font-weight="900" fill="#FFFFFF" text-anchor="start">${esc(firstName)}</text>
  <text x="36" y="238" font-family="Tajawal, Cairo, Arial, sans-serif" font-size="20" fill="#C9DCF0" text-anchor="start">${esc(student.fullName)}</text>
  <rect x="36" y="262" width="220" height="44" rx="12" fill="url(#accent)"/>
  <text x="146" y="291" font-family="Tajawal, Cairo, Arial, sans-serif" font-size="20" font-weight="800" fill="#0B0E14" text-anchor="middle">${esc(rank.emoji)} ${esc(rank.name)}</text>
  <text x="36" y="348" font-family="monospace" font-size="18" fill="#7FD4F7" text-anchor="start" direction="ltr">${esc(idNo)}</text>
  <text x="36" y="374" font-family="Tajawal, Cairo, Arial, sans-serif" font-size="15" fill="#9FB6CC" text-anchor="start">XP ${student.xp} · 🔥 ${student.streakCurrent} يوم · كودك: ${esc(student.referralCode)}</text>
</svg>`;

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Content-Disposition": `attachment; filename="yalla-card-${studentId}.svg"`,
      "Cache-Control": "private, no-store",
    },
  });
}
