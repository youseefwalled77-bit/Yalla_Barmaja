import { NextResponse } from "next/server";
import { removeCurrentStudentSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  await removeCurrentStudentSession();
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
