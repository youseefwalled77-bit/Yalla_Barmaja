import { timingSafeEqual } from "node:crypto";

const attempts = new Map<string, { count: number; resetAt: number }>();

/** Explicit local-only switch; deliberately excluded from Firebase App Hosting. */
export function isPasswordlessPreview() {
  return process.env.ADMIN_PREVIEW_NO_PASSWORD === "true"
    && !process.env.ADMIN_PIN
    && process.env.DATA_BACKEND !== "firestore"
    && Boolean(process.env.DATABASE_URL);
}
const WINDOW_MS = 10 * 60 * 1000;
const MAX_FAILS = 10;

function clientKey(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

export function isAdmin(req: Request) {
  if (isPasswordlessPreview()) return true;

  const expected = process.env.ADMIN_PIN;
  const provided = req.headers.get("x-admin-pin");
  if (!expected) return false;

  const key = clientKey(req);
  const now = Date.now();
  const entry = attempts.get(key);
  if (entry && entry.resetAt > now && entry.count >= MAX_FAILS) return false;

  if (!provided) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(provided);
  const ok = a.length === b.length && timingSafeEqual(a, b);
  if (!ok) {
    const current = entry && entry.resetAt > now ? entry : { count: 0, resetAt: now + WINDOW_MS };
    current.count += 1;
    attempts.set(key, current);
  } else if (entry) {
    attempts.delete(key);
  }
  return ok;
}
