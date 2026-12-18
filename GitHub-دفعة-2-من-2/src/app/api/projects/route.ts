import { NextResponse } from "next/server";
import { db } from "@/db";
import { getCurrentStudent } from "@/lib/auth";

export const dynamic = "force-dynamic";

const KINDS = ["game", "website", "app", "robot"];

export async function GET() {
  const rows = await db.list("studentProjects", { approved: true }, { order: [["featured", "desc"], ["createdAt", "desc"]] });
  const result = await Promise.all(
    rows.map(async (row) => {
      const student = await db.first("students", { id: row.studentId });
      return {
        id: row.id,
        title: row.title,
        kind: row.kind,
        description: row.description,
        url: row.url,
        featured: row.featured,
        createdAt: row.createdAt,
        author: student?.status === "active" ? student.fullName.split(" ")[0] : "طالب",
        authorAge: student?.age ?? null,
      };
    }),
  );
  return NextResponse.json({ projects: result }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const student = await getCurrentStudent();
  if (!student) return NextResponse.json({ error: "سجّل دخولك عشان تضيف مشروعك" }, { status: 401 });

  try {
    const body = await req.json();
    const title = String(body.title || "").trim().slice(0, 160);
    const kind = KINDS.includes(String(body.kind)) ? String(body.kind) : "game";
    const description = String(body.description || "").trim().slice(0, 1000);
    let url = String(body.url || "").trim().slice(0, 500);
    if (url && !/^https?:\/\//i.test(url)) url = `https://${url}`;
    if (title.length < 3) return NextResponse.json({ error: "اكتب اسم المشروع (3 حروف على الأقل)" }, { status: 400 });
    if (url && !/^https:\/\//i.test(url)) return NextResponse.json({ error: "الرابط لازم يبدأ بـ https://" }, { status: 400 });

    const [row] = await db.insert("studentProjects", {
      studentId: student.id,
      title,
      kind,
      description,
      url,
      approved: false,
    });
    return NextResponse.json({ project: row, message: "بعتنا مشروعك للمراجعة، وهيظهر في المعرض بعد موافقة الإدارة ✅" }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "حصلت مشكلة وإحنا بنسجل المشروع" }, { status: 500 });
  }
}
