import { NextResponse } from "next/server";
import { publishedCourses } from "@/db/catalogue";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ courses: await publishedCourses() }, { headers: { "Cache-Control": "no-store" } });
}
