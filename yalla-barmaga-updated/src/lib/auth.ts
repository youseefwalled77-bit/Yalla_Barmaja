import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { signValue } from "@/lib/sign";

const COOKIE = "yalla_session";
const GUARDIAN_COOKIE = "yalla_guardian";
const SESSION_DAYS = 30;

export type SessionUser = {
  id: number;
  role: string;
  name: string;
  grade: string | null;
  track: string | null;
  studentPhone: string | null;
  guardianPhone: string | null;
};

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

export async function createSession(userId: number, viaGuardian = false) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.execute(
    sql`insert into auth_sessions (token, user_id, expires_at) values (${token}, ${userId}, ${expiresAt})`,
  );
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
    secure: process.env.NODE_ENV === "production",
  });
  // علامة موقّعة بتقول إن الدخول كان برقم ولي الأمر (مربوطة بتوكن الجلسة نفسه)
  if (viaGuardian) {
    store.set(GUARDIAN_COOKIE, signValue(token), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_DAYS * 24 * 60 * 60,
      secure: process.env.NODE_ENV === "production",
    });
  } else {
    store.delete(GUARDIAN_COOKIE);
  }
}

/** هل الجلسة الحالية دخلت برقم ولي الأمر؟ (التوقيع بيمنع تزويرها من المتصفح) */
export async function isGuardianSession(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  const mark = store.get(GUARDIAN_COOKIE)?.value;
  if (!token || !mark) return false;
  const a = Buffer.from(mark, "hex");
  const b = Buffer.from(signValue(token), "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function currentUserId(): Promise<number | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  const rows = await db.execute(
    sql`select user_id, expires_at from auth_sessions where token = ${token} limit 1`,
  );
  const row = rows.rows[0] as { user_id: number; expires_at: string } | undefined;
  if (!row || new Date(row.expires_at).getTime() < Date.now()) return null;
  return Number(row.user_id);
}

export async function currentUser(): Promise<SessionUser | null> {
  const id = await currentUserId();
  if (id === null) return null;
  const [u] = await db
    .select({
      id: users.id,
      role: users.role,
      name: users.name,
      grade: users.grade,
      track: users.track,
      studentPhone: users.studentPhone,
      guardianPhone: users.guardianPhone,
    })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  return u ?? null;
}

export async function requireRole(...roles: string[]) {
  const user = await currentUser();
  return user && roles.includes(user.role) ? user : null;
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await db.execute(sql`delete from auth_sessions where token = ${token}`);
  store.delete(COOKIE);
  store.delete(GUARDIAN_COOKIE);
}

/** Rate limiter بسيط في الذاكرة لحماية نقاط الدخول العامة */
const buckets = new Map<string, { count: number; resetAt: number }>();
export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (b.count >= max) return false;
  b.count += 1;
  return true;
}
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return fwd ? fwd.split(",")[0].trim() : req.headers.get("x-real-ip") ?? "unknown";
}
