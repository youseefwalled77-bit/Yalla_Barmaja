import { NextResponse } from "next/server";
import { db } from "@/db";
import { isAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  const rows = await db.list("studentProjects", undefined, { order: [["approved", "asc"], ["createdAt", "desc"]] });
  const result = await Promise.all(
    rows.map(async (row) => {
      const student = await db.first("students", { id: row.studentId });
      return { ...row, authorName: student?.fullName || "—", authorPhone: student?.studentPhone || "" };
    }),
  );
  return NextResponse.json({ projects: result }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  try {
    const body = await req.json();
    const id = Number(body.id);
    if (!Number.isInteger(id)) return NextResponse.json({ error: "id غير صحيح" }, { status: 400 });
    const changes: Record<string, unknown> = {};
    if (typeof body.approved === "boolean") changes.approved = body.approved;
    if (typeof body.featured === "boolean") changes.featured = body.featured;
    if (!Object.keys(changes).length) return NextResponse.json({ error: "مفيش تغيير" }, { status: 400 });
    const [row] = await db.update("studentProjects", { id }, changes);
    if (!row) return NextResponse.json({ error: "المشروع مش موجود" }, { status: 404 });

    // shields: approving a project grants the "project-star" badge via +25 XP
    if (changes.approved === true) {
      const student = await db.first("students", { id: row.studentId });
      if (student) await db.update("students", { id: row.studentId }, { xp: student.xp + 25 });
    }
    return NextResponse.json({ project: row });
  } catch {
    return NextResponse.json({ error: "حصلت مشكلة" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const id = Number(body.id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "id غير صحيح" }, { status: 400 });
  await db.remove("studentProjects", { id });
  return NextResponse.json({ ok: true });
}
