import { existsSync } from "fs";
import path from "path";

/** كاش بسيط عشان منعملش existsSync مع كل request */
let cache: { teacher: boolean; logo: boolean; at: number } | null = null;

export function assetFlags() {
  if (cache && Date.now() - cache.at < 60_000) return cache;
  const pub = path.join(process.cwd(), "public");
  cache = {
    teacher: existsSync(path.join(pub, "teacher.jpg")) || existsSync(path.join(pub, "teacher.png")),
    logo: existsSync(path.join(pub, "logo.png")),
    at: Date.now(),
  };
  return cache;
}

export function teacherPhoto(): string | null {
  const f = assetFlags();
  if (f.teacher) return existsSync(path.join(process.cwd(), "public", "teacher.jpg")) ? "/teacher.jpg" : "/teacher.png";
  return null;
}
