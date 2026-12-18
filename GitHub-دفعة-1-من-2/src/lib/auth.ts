import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/db";

export const AUTH_COOKIE = "yalla_student_session";
const SESSION_DAYS = 30;

export type PublicStudent = {
  id: number;
  fullName: string;
  studentPhone: string;
  parentPhone: string;
  age: number;
  xp: number;
  streakCurrent: number;
  streakLongest: number;
  referralCode: string;
  referralsCount: number;
  createdAt: Date;
};

export function publicStudent(student: PublicStudent): PublicStudent {
  const { id, fullName, studentPhone, parentPhone, age, xp, streakCurrent, streakLongest, referralCode, referralsCount, createdAt } = student;
  return { id, fullName, studentPhone, parentPhone, age, xp, streakCurrent, streakLongest, referralCode, referralsCount, createdAt };
}

/** Keep the same digits for account creation and login; normalize common Egyptian formats. */
export function normalizePhone(value: unknown): string | null {
  const raw = String(value ?? "").trim();
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = `20${digits.slice(1)}`;
  else if (digits.length === 10 && /^(10|11|12|15)/.test(digits)) digits = `20${digits}`;
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
}

function tokenDigest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createStudentSession(studentId: number) {
  const now = new Date();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  // Expired credentials are never needed; clean them up opportunistically on sign-in.
  await db.remove("studentSessions", {}, { before: { field: "expiresAt", value: now }, limit: 50 });
  await db.insert("studentSessions", {
    studentId,
    tokenHash: tokenDigest(token),
    expiresAt,
  });

  const jar = await cookies();
  jar.set(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function getCurrentStudent(): Promise<PublicStudent | null> {
  const jar = await cookies();
  const token = jar.get(AUTH_COOKIE)?.value;
  if (!token) return null;

  const session = await db.first("studentSessions", { tokenHash: tokenDigest(token) });
  if (!session || session.expiresAt <= new Date()) return null;
  const student = await db.first("students", { id: session.studentId });
  return student?.status === "active" ? publicStudent(student) : null;
}

export async function removeCurrentStudentSession() {
  const jar = await cookies();
  const token = jar.get(AUTH_COOKIE)?.value;
  if (token) {
    await db.remove("studentSessions", { tokenHash: tokenDigest(token) });
  }
  jar.set(AUTH_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
  });
}
