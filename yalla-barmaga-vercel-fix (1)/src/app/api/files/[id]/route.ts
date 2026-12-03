import { NextResponse } from "next/server";
import { createReadStream, existsSync, statSync } from "fs";
import path from "path";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { files, packages, subscriptions, teachers } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { verifySign } from "@/lib/sign";

export const dynamic = "force-dynamic";
const UPLOAD_ROOT = path.join(process.cwd(), "var", "uploads");

/** تحميل ملف باقة — للمشتركين المقبولين في الباقة أو مدرس/أدمن الباقة، وبتوقيع مؤقت */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const url = new URL(req.url);
  const exp = Number(url.searchParams.get("exp") ?? 0);
  const sig = url.searchParams.get("sig") ?? "";
  const filePath = `files/${id}`;
  if (!verifySign(filePath, exp, sig))
    return NextResponse.json({ error: "الرابط انتهت صلاحيته أو مش صحيح" }, { status: 403 });

  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "سجّل دخول الأول" }, { status: 401 });

  const fileId = Number(id);
  const [file] = await db.select().from(files).where(eq(files.id, fileId)).limit(1);
  if (!file) return NextResponse.json({ error: "الملف مش موجود" }, { status: 404 });

  let allowed = false;
  if (user.role === "admin") allowed = true;
  else if (user.role === "teacher") {
    const [t] = await db.select({ id: teachers.id }).from(teachers).where(eq(teachers.userId, user.id)).limit(1);
    if (t) {
      const [pk] = await db
        .select({ teacherId: packages.teacherId })
        .from(packages)
        .where(eq(packages.id, file.packageId))
        .limit(1);
      allowed = !!pk && pk.teacherId === t.id;
    }
  } else {
    const [sub] = await db
      .select({ id: subscriptions.id })
      .from(subscriptions)
      .where(and(eq(subscriptions.studentId, user.id), eq(subscriptions.packageId, file.packageId), eq(subscriptions.status, "approved")))
      .limit(1);
    allowed = !!sub;
  }
  if (!allowed) return NextResponse.json({ error: "الملف ده للمشتركين في الباقة بس" }, { status: 403 });

  const abs = path.join(UPLOAD_ROOT, file.path);
  if (!abs.startsWith(UPLOAD_ROOT) || !existsSync(abs))
    return NextResponse.json({ error: "الملف مش موجود على السيرفر" }, { status: 404 });

  const stat = statSync(abs);
  const stream = createReadStream(abs);
  const body = new ReadableStream({
    start(controller) {
      stream.on("data", (chunk) => controller.enqueue(chunk));
      stream.on("end", () => controller.close());
      stream.on("error", () => controller.close());
    },
  });
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(stat.size),
      "Content-Disposition": `inline; filename="${encodeURIComponent(file.name)}"`,
    },
  });
}
