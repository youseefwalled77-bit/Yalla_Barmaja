import { NextResponse } from "next/server";
import { db } from "@/db";
import { courseBySlug } from "@/db/catalogue";
import QRCode from "qrcode";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const cert = await db.first("certificates", { code: code.trim().toUpperCase() });
  if (!cert) return NextResponse.json({ error: "الشهادة مش موجودة أو الكود غلط" }, { status: 404 });

  const course = await courseBySlug(cert.courseSlug, true).catch(() => null);
  const origin = new URL(req.url).origin;
  const verifyUrl = `${origin}/cert/${cert.code}`;
  const qr = await QRCode.toDataURL(verifyUrl, { width: 220, margin: 1, color: { dark: "#0B0E14", light: "#ffffff" } });

  return NextResponse.json(
    {
      certificate: {
        code: cert.code,
        studentName: cert.studentName,
        courseTitle: cert.courseTitle,
        courseSlug: cert.courseSlug,
        sessions: course?.sessions ?? null,
        issuedAt: cert.issuedAt,
        verifyUrl,
        qrDataUrl: qr,
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
