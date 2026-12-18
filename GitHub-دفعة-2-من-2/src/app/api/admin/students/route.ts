import { NextResponse } from "next/server";
import { db } from "@/db";
import { isAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });

  const [accounts, bookings] = await Promise.all([
    db.list("students", undefined, { order: [["createdAt", "desc"]] }),
    db.list("enrollments"),
  ]);
  const counts = new Map<number, { enrollmentsCount: number; confirmedCount: number }>();
  for (const booking of bookings) {
    if (booking.studentId === null) continue;
    const count = counts.get(booking.studentId) ?? { enrollmentsCount: 0, confirmedCount: 0 };
    count.enrollmentsCount++;
    if (booking.status === "confirmed") count.confirmedCount++;
    counts.set(booking.studentId, count);
  }
  const rows = accounts.map(({ id, fullName, studentPhone, parentPhone, age, status, bannedAt, banReason, createdAt }) => ({
    id, fullName, studentPhone, parentPhone, age, status, bannedAt, banReason, createdAt,
    ...(counts.get(id) ?? { enrollmentsCount: 0, confirmedCount: 0 }),
  }));

  return NextResponse.json({ students: rows }, { headers: { "Cache-Control": "no-store" } });
}
