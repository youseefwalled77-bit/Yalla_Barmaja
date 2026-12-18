export const XP_PER_LESSON = 10;
export const XP_LOGIN_BONUS = 5;
export const XP_REFERRAL = 100;

export type Rank = { id: number; name: string; emoji: string; minXp: number; color: string };

export const RANKS: Rank[] = [
  { id: 0, name: "مستكشف الكود", emoji: "🧭", minXp: 0, color: "#7FD4F7" },
  { id: 1, name: "صانع الألعاب", emoji: "🎮", minXp: 100, color: "#22ACE8" },
  { id: 2, name: "معلم بايثون", emoji: "🐍", minXp: 300, color: "#0B7BC4" },
  { id: 3, name: "المهندس الصغير", emoji: "🛠️", minXp: 600, color: "#4C7DFF" },
  { id: 4, name: "بطل الكود", emoji: "🏆", minXp: 1000, color: "#FFD166" },
];

export function rankForXp(xp: number): Rank {
  let current = RANKS[0];
  for (const rank of RANKS) if (xp >= rank.minXp) current = rank;
  return current;
}

export function nextRank(xp: number): Rank | null {
  const current = rankForXp(xp);
  return RANKS.find((r) => r.minXp > current.minXp) || null;
}

export const BADGES = [
  { id: "first-lesson", name: "أول حصة", emoji: "🌱", desc: "خلص أول حصة في الكورس", test: (s: { xp: number }) => s.xp >= XP_PER_LESSON },
  { id: "streak-3", name: "نار 3 أيام", emoji: "🔥", desc: "3 أيام متتالية من النشاط", test: (s: { streakLongest: number }) => s.streakLongest >= 3 },
  { id: "streak-7", name: "أسبوع كامل", emoji: "⚡", desc: "7 أيام متتالية من النشاط", test: (s: { streakLongest: number }) => s.streakLongest >= 7 },
  { id: "half-course", name: "نص الطريق", emoji: "🛤️", desc: "50 XP أو أكتر", test: (s: { xp: number }) => s.xp >= 50 },
  { id: "century", name: "المئة", emoji: "💯", desc: "وصل لـ 100 XP", test: (s: { xp: number }) => s.xp >= 100 },
  { id: "referrer", name: "صديق المنصة", emoji: "🤝", desc: "جاب صاحب على المنصة", test: (s: { referralsCount: number }) => s.referralsCount >= 1 },
  { id: "project-star", name: "نجم المعرض", emoji: "⭐", desc: "مشروع معتمد في المعرض", test: () => false }, // set by projects API
];

export function badgesFor(student: { xp: number; streakLongest: number; referralsCount: number }, hasApprovedProject = false) {
  return BADGES.filter((b) => (b.id === "project-star" ? hasApprovedProject : b.test(student))).map((b) => ({ id: b.id, name: b.name, emoji: b.emoji, desc: b.desc }));
}

/** Local date as YYYY-MM-DD (Africa/Cairo) */
export function cairoDateKey(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function makeReferralCode(fullName: string, idHint: number) {
  const base = fullName
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z]/g, "")
    .slice(0, 4)
    .toUpperCase() || "YLA";
  return `${base}${String(idHint).padStart(4, "0")}`.slice(0, 12);
}
