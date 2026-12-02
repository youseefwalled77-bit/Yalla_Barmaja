/** ثوابت الموقع: رقم الدعم + قواعد حصص Google Meet */

/** رقم الدعم الرسمي (واتساب ومكالمات) */
export const SUPPORT_PHONE = "01037708275";
/** نفس الرقم بصيغة wa.me الدولية */
export const SUPPORT_WA = "201037708275";

/** القيمة التجريبية القديمة اللي ممكن تكون لسه متخزنة في جدول settings */
const OLD_TEST_WA = "201001234567";

/** رقم واتساب الدعم: قيمة الإعدادات لو الأدمن غيّرها، وإلا الرقم الرسمي */
export function supportWa(settingValue?: string | null): string {
  const v = (settingValue ?? "").replace(/\D/g, "");
  return v && v !== OLD_TEST_WA ? v : SUPPORT_WA;
}

export function waUrl(wa: string, text?: string): string {
  return `https://wa.me/${wa}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** مدة الحصة بالدقايق (الجدول مفيهوش وقت نهاية، فبنفترض المدة دي) */
export const SESSION_MINUTES = 90;
/** زرار "ادخل الحصة" بيتفتح قبل الميعاد بالمدة دي */
export const JOIN_EARLY_MINUTES = 15;

/** لينك Google Meet صحيح فقط (https + meet.google.com) — بيمنع javascript: وأي دومين تاني */
export const MEET_RE = /^https:\/\/meet\.google\.com\/[a-z0-9?=&_.\-/]+$/i;

export function isValidMeetLink(v: string): boolean {
  return v.length <= 200 && MEET_RE.test(v);
}

/** تحويل (تاريخ YYYY-MM-DD + ساعة HH:MM بتوقيت القاهرة) إلى milliseconds epoch */
export function cairoToEpoch(date: string, time: string): number {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Cairo",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(guess));
  const g = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"));
  return guess - (asUtc - guess);
}

/** نافذة دخول الحصة: [البداية - 15 دقيقة ، البداية + مدة الحصة] */
export function joinWindow(date: string, time: string) {
  const start = cairoToEpoch(date, time);
  return {
    start,
    opensAt: start - JOIN_EARLY_MINUTES * 60_000,
    endsAt: start + SESSION_MINUTES * 60_000,
  };
}
