import { NextResponse } from "next/server";
import { db } from "@/db";
import { rankForXp } from "@/lib/gamify";

export const dynamic = "force-dynamic";

export async function GET() {
  const students = await db.list("students", { status: "active" }, { order: [["xp", "desc"]], limit: 10 });
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const recentProgress = await db.list("lessonProgress", undefined, { before: { field: "completedAt", value: new Date(Date.now() + 86400000) } });
  const weeklyCount = new Map<number, number>();
  for (const row of recentProgress) {
    if (row.completedAt >= weekAgo) weeklyCount.set(row.studentId, (weeklyCount.get(row.studentId) || 0) + 1);
  }
  const weekly = [...weeklyCount.entries()]
    .map(([studentId, count]) => ({ studentId, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);
  const weeklyWithNames = await Promise.all(
    weekly.map(async (w) => {
      const s = await db.first("students", { id: w.studentId });
      return s && s.status === "active"
        ? { name: s.fullName.split(" ")[0], xp: s.xp, rank: rankForXp(s.xp), weeklyLessons: w.count }
        : null;
    }),
  );

  return NextResponse.json(
    {
      top: students.map((s, i) => ({
        position: i + 1,
        name: s.fullName.split(" ")[0],
        xp: s.xp,
        rank: rankForXp(s.xp),
        streak: s.streakCurrent,
      })),
      weekly: weeklyWithNames.filter(Boolean),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
