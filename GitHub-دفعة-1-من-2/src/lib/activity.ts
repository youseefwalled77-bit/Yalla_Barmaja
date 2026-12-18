import "server-only";
import { db } from "@/db";
import { cairoDateKey, XP_LOGIN_BONUS, nextRank, rankForXp, badgesFor } from "@/lib/gamify";

function yesterdayKey(): string {
  const d = new Date(Date.now() - 24 * 60 * 60 * 1000);
  return cairoDateKey(d);
}

export type GamifyInfo = {
  xp: number;
  rank: ReturnType<typeof rankForXp>;
  nextRank: ReturnType<typeof nextRank>;
  streakCurrent: number;
  streakLongest: number;
  badges: ReturnType<typeof badgesFor>;
  xpGained: number;
  streakGained: boolean;
};

/**
 * Record "the student was active today" and award the daily login bonus once per day.
 * Returns the fresh gamification snapshot. Safe to call on every authenticated request.
 */
export async function touchActivity(studentId: number, bonusXp = XP_LOGIN_BONUS): Promise<GamifyInfo> {
  const student = await db.first("students", { id: studentId });
  if (!student) throw new Error("student not found");

  const today = cairoDateKey();
  let xp = student.xp;
  let streakCurrent = student.streakCurrent;
  let streakLongest = student.streakLongest;
  let xpGained = 0;
  let streakGained = false;

  if (student.lastActivityDate !== today) {
    if (student.lastActivityDate === yesterdayKey()) {
      streakCurrent += 1;
      streakGained = true;
    } else if (student.lastActivityDate) {
      streakCurrent = 1;
      streakGained = true;
    } else {
      streakCurrent = Math.max(1, streakCurrent);
      streakGained = true;
    }
    streakLongest = Math.max(streakLongest, streakCurrent);
    xp += bonusXp;
    xpGained = bonusXp;
    await db.update("students", { id: studentId }, { lastActivityDate: today, streakCurrent, streakLongest, xp });
  }

  const approvedProject = await db.first("studentProjects", { studentId, approved: true });
  const fresh = await db.first("students", { id: studentId });
  const s = fresh || student;
  return {
    xp: s.xp,
    rank: rankForXp(s.xp),
    nextRank: nextRank(s.xp),
    streakCurrent: s.streakCurrent,
    streakLongest: s.streakLongest,
    badges: badgesFor(s, Boolean(approvedProject)),
    xpGained,
    streakGained,
  };
}

/** Award XP for a completed lesson (called from the progress API). */
export async function awardLessonXp(studentId: number, lessonCount: number): Promise<GamifyInfo> {
  const student = await db.first("students", { id: studentId });
  if (!student) throw new Error("student not found");
  const today = cairoDateKey();
  let streakCurrent = student.streakCurrent;
  let streakLongest = student.streakLongest;
  if (student.lastActivityDate !== today) {
    streakCurrent = student.lastActivityDate === yesterdayKey() || !student.lastActivityDate ? streakCurrent + 1 : 1;
    streakLongest = Math.max(streakLongest, streakCurrent);
  }
  const xp = student.xp + 10;
  await db.update("students", { id: studentId }, { xp, streakCurrent, streakLongest, lastActivityDate: today });
  void lessonCount;
  const approvedProject = await db.first("studentProjects", { studentId, approved: true });
  const fresh = await db.first("students", { id: studentId });
  const s = fresh || student;
  return {
    xp: s.xp,
    rank: rankForXp(s.xp),
    nextRank: nextRank(s.xp),
    streakCurrent: s.streakCurrent,
    streakLongest: s.streakLongest,
    badges: badgesFor(s, Boolean(approvedProject)),
    xpGained: 10,
    streakGained: student.lastActivityDate !== today,
  };
}
