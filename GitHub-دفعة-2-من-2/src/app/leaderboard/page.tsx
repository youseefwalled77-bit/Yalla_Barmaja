import type { Metadata } from "next";
import Link from "next/link";
import { Flame, Medal, Trophy } from "lucide-react";
import { db } from "@/db";
import { rankForXp } from "@/lib/gamify";
import { Footer, Header } from "@/components/chrome";

export const dynamic = "force-dynamic";
const WEEK_START = () => Date.now() - 7 * 24 * 60 * 60 * 1000;

export const metadata: Metadata = {
  title: "لوحة المتصدرين | يلا برمجة",
  description: "أبطال الأسبوع وأعلى الطلاب نقاط XP في يلا برمجة",
};

export default async function LeaderboardPage() {
  const students = await db.list("students", { status: "active" }, { order: [["xp", "desc"]], limit: 10 });
  const weekAgo = new Date(WEEK_START());
  const progress = await db.list("lessonProgress");
  const weeklyCount = new Map<number, number>();
  for (const row of progress) if (row.completedAt >= weekAgo) weeklyCount.set(row.studentId, (weeklyCount.get(row.studentId) || 0) + 1);
  const weeklyRows = [...weeklyCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  const weekly = [] as { name: string; weeklyLessons: number; rank: ReturnType<typeof rankForXp>; xp: number }[];
  for (const [studentId, count] of weeklyRows) {
    const s = await db.first("students", { id: studentId });
    if (s && s.status === "active") weekly.push({ name: s.fullName.split(" ")[0], weeklyLessons: count, rank: rankForXp(s.xp), xp: s.xp });
  }

  const top = students.map((s, i) => ({ position: i + 1, name: s.fullName.split(" ")[0], xp: s.xp, rank: rankForXp(s.xp), streak: s.streakCurrent }));

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#F5FAFF]">
        <section className="border-b-2 border-[#0B0E14] bg-[#0B0E14] text-[#F5FAFF]">
          <div className="dots-light">
            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#22ACE8]/40 bg-[#22ACE8]/10 px-3.5 py-1.5 text-[13px] font-extrabold text-[#7FD4F7]">
                <Trophy className="h-4 w-4" /> LEADERBOARD
              </span>
              <h1 className="mt-5 text-4xl font-black sm:text-5xl">لوحة <span className="text-[#22ACE8]">المتصدرين</span> 🏆</h1>
              <p className="mt-3 max-w-2xl font-semibold leading-8 text-white/60">
                كل حصة تخلّصها = 10 نقاط XP. اللي في التوب 10، وأبطال الأسبوع اللي خلّصوا أكبر عدد حصص.
              </p>
            </div>
          </div>
        </section>

        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2">
          <section className="rounded-[26px] border-2 border-[#0B0E14] bg-white p-6 shadow-[6px_6px_0_#0B0E14]">
            <h2 className="flex items-center gap-2 text-2xl font-black"><Medal className="h-6 w-6 text-[#0B7BC4]" /> التوب 10 — كل الوقت</h2>
            <ol className="mt-5 space-y-2.5">
              {top.length === 0 && <li className="rounded-xl bg-[#F5FAFF] px-4 py-6 text-center font-bold text-[#0B0E14]/55">لسه مفيش بيانات — كون أول بطل!</li>}
              {top.map((row) => (
                <li key={row.position} className={`flex items-center gap-4 rounded-2xl border-2 px-4 py-3 ${row.position <= 3 ? "border-[#0B0E14] bg-[#FFF0C4]" : "border-[#0B0E14]/12 bg-[#F5FAFF]"}`}>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-[#0B0E14] font-mono text-lg font-black" style={{ background: row.position === 1 ? "#FFD166" : row.position === 2 ? "#D9F0FC" : row.position === 3 ? "#FFE1D3" : "#E4F4FD" }}>
                    {row.position}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-lg font-black">{row.name}</span>
                    <span className="text-[13px] font-bold text-[#0B0E14]/50">{row.rank.emoji} {row.rank.name}</span>
                  </span>
                  <span className="flex items-center gap-1 font-black text-[#0B7BC4]"><Flame className="h-4 w-4" /> {row.streak}</span>
                  <span className="font-mono text-lg font-black">{row.xp} XP</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-[26px] border-2 border-[#0B0E14] bg-white p-6 shadow-[6px_6px_0_#0B0E14]">
            <h2 className="flex items-center gap-2 text-2xl font-black"><Flame className="h-6 w-6 text-[#0B7BC4]" /> أبطال الأسبوع 🔥</h2>
            <p className="mt-1 text-[14px] font-bold text-[#0B0E14]/50">الأكثر إتماماً للحصص آخر 7 أيام</p>
            <ol className="mt-5 space-y-2.5">
              {weekly.length === 0 && <li className="rounded-xl bg-[#F5FAFF] px-4 py-6 text-center font-bold text-[#0B0E14]/55">لسه مفيش — ابدأ أنت!</li>}
              {weekly.map((row, i) => (
                <li key={i} className="flex items-center gap-4 rounded-2xl border-2 border-[#0B0E14]/12 bg-[#F5FAFF] px-4 py-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] font-mono text-lg font-black text-[#0B0E14]">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-lg font-black">{row.name}</span>
                    <span className="text-[13px] font-bold text-[#0B0E14]/50">{row.rank.emoji} {row.rank.name} · {row.xp} XP</span>
                  </span>
                  <span className="font-black text-[#0B7BC4]">{row.weeklyLessons} حصة</span>
                </li>
              ))}
            </ol>
            <Link href="/register" className="mt-6 block rounded-2xl border-2 border-[#0B0E14] bg-[#22ACE8] py-3.5 text-center text-lg font-black shadow-[4px_4px_0_#0B0E14] transition hover:-translate-y-0.5">
              أنشئ حسابك وابدأ تنافس
            </Link>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
