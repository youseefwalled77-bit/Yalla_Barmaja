import { NextResponse } from "next/server";
import { db } from "@/db";
import { ensureCourses } from "@/db/catalogue";
import { isDuplicate } from "@/db/model";
import { courses as staticCourses } from "@/lib/courses";
import { rowToCourse } from "@/lib/course-map";
import { isAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  await ensureCourses();
  const rows = await db.list("courses", undefined, { order: [["sortOrder", "asc"], ["id", "asc"]] });
  return NextResponse.json({
    courses: rows.map((row) => ({ ...rowToCourse(row), isActive: row.isActive, sortOrder: row.sortOrder })),
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  try {
    await ensureCourses();
    const b = await req.json();
    const slug = String(b.slug || "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
    const title = String(b.title || "").trim();
    if (!slug || title.length < 2) return NextResponse.json({ error: "اكتب slug واسم الكورس" }, { status: 400 });

    const base = staticCourses[0];
    const [row] = await db.insert("courses", {
        slug,
        title,
        english: String(b.english || title).slice(0, 120),
        tagline: String(b.tagline || "").slice(0, 400),
        description: String(b.description || "").slice(0, 4000),
        category: String(b.category || "أساسيات").slice(0, 60),
        age: String(b.age || "11-14").slice(0, 20),
        ageLabel: String(b.ageLabel || "").slice(0, 60),
        level: String(b.level || "من الصفر").slice(0, 60),
        weeks: Math.max(1, Number(b.weeks) || base.weeks),
        sessions: Math.max(1, Number(b.sessions) || base.sessions),
        mins: Math.max(15, Number(b.mins) || base.mins),
        price: Math.max(0, Number(b.price) || 0),
        oldPrice: Math.max(0, Number(b.oldPrice) || 0),
        rating: Math.min(5, Math.max(0, Number(b.rating) || 4.8)),
        reviews: Math.max(0, Number(b.reviews) || 0),
        students: Math.max(0, Number(b.students) || 0),
        seats: Math.max(0, Number(b.seats) || 5),
        color: String(b.color || "#22ACE8").slice(0, 20),
        soft: String(b.soft || "#D9F0FC").slice(0, 40),
        glyph: String(b.glyph || "Py").slice(0, 12),
        snippet: String(b.snippet || "").slice(0, 160),
        skills: Array.isArray(b.skills) ? b.skills.map(String).slice(0, 12) : base.skills,
        projects: Array.isArray(b.projects) ? b.projects : base.projects,
        curriculum: Array.isArray(b.curriculum) && b.curriculum.length ? b.curriculum : base.curriculum,
        instructor: base.instructor,
        nextStart: String(b.nextStart || "قريباً").slice(0, 60),
        popular: b.popular === true,
        isActive: b.isActive !== false,
        sortOrder: Number(b.sortOrder) || 99,
    });
    return NextResponse.json({ course: { ...rowToCourse(row), isActive: row.isActive, sortOrder: row.sortOrder } }, { status: 201 });
  } catch (error) {
    if (isDuplicate(error)) return NextResponse.json({ error: "الـ slug ده مستخدم بالفعل" }, { status: 409 });
    return NextResponse.json({ error: "حصلت مشكلة وإحنا بنضيف الكورس" }, { status: 500 });
  }
}
