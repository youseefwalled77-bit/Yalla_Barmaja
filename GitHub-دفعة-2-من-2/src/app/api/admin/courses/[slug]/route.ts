import { NextResponse } from "next/server";
import { db } from "@/db";
import { ensureCourses } from "@/db/catalogue";
import { courses as coursesTable } from "@/db/schema";
import { rowToCourse } from "@/lib/course-map";
import { isAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string }> };

const TEXT_FIELDS = ["title", "english", "tagline", "description", "category", "age", "ageLabel", "level", "color", "soft", "glyph", "snippet", "nextStart"] as const;
const INT_FIELDS = ["weeks", "sessions", "mins", "price", "oldPrice", "reviews", "students", "seats", "sortOrder"] as const;

export async function PATCH(req: Request, { params }: Ctx) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  const { slug } = await params;
  await ensureCourses();
  const b = await req.json().catch(() => ({}));
  const updates: Partial<typeof coursesTable.$inferInsert> = { updatedAt: new Date() };

  for (const field of TEXT_FIELDS) {
    if (b[field] !== undefined) updates[field] = String(b[field]).slice(0, field === "description" ? 4000 : field === "tagline" ? 400 : 200);
  }
  for (const field of INT_FIELDS) {
    if (b[field] !== undefined) updates[field] = Math.max(0, Number(b[field]) || 0);
  }
  if (b.rating !== undefined) updates.rating = Math.min(5, Math.max(0, Number(b.rating) || 0));
  if (b.popular !== undefined) updates.popular = b.popular === true;
  if (b.isActive !== undefined) updates.isActive = b.isActive === true;
  if (Array.isArray(b.skills)) updates.skills = b.skills.map(String).slice(0, 12);
  if (Array.isArray(b.projects)) updates.projects = b.projects;
  if (Array.isArray(b.curriculum) && b.curriculum.length) updates.curriculum = b.curriculum;

  const [row] = await db.update("courses", { slug }, updates);
  if (!row) return NextResponse.json({ error: "الكورس مش موجود" }, { status: 404 });
  return NextResponse.json({ course: { ...rowToCourse(row), isActive: row.isActive, sortOrder: row.sortOrder } });
}

export async function DELETE(req: Request, { params }: Ctx) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  const { slug } = await params;
  await ensureCourses();
  await db.remove("courses", { slug });
  return NextResponse.json({ ok: true });
}
