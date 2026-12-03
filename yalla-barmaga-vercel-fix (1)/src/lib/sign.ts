import { createHmac, timingSafeEqual } from "crypto";

const SECRET = process.env.FILE_SIGN_SECRET ?? "dev-only-secret-change-me";

export function signPath(path: string, expiresAt: number): string {
  return createHmac("sha256", SECRET).update(`${path}:${expiresAt}`).digest("hex");
}

export function verifySign(path: string, expiresAt: number, sig: string): boolean {
  if (expiresAt < Date.now()) return false;
  const expected = Buffer.from(signPath(path, expiresAt), "hex");
  const got = Buffer.from(sig, "hex");
  return expected.length === got.length && timingSafeEqual(expected, got);
}

/** توقيع قيمة عامة (بنستخدمه لتمييز جلسة ولي الأمر عن جلسة الطالب) */
export function signValue(value: string): string {
  return createHmac("sha256", SECRET).update(`v:${value}`).digest("hex");
}
