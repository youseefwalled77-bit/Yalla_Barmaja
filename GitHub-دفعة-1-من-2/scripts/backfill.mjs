import "dotenv/config";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
  for (const col of ["xp", "streak_current", "streak_longest", "referrals_count"]) {
    await pool.query(`ALTER TABLE students ADD COLUMN IF NOT EXISTS ${col} integer DEFAULT 0`);
  }
  await pool.query(`ALTER TABLE students ADD COLUMN IF NOT EXISTS last_activity_date varchar(10) DEFAULT ''`);
  await pool.query(`ALTER TABLE students ADD COLUMN IF NOT EXISTS referral_code varchar(16)`);
  await pool.query(`UPDATE students SET referral_code = CONCAT('OLD', id::text) WHERE referral_code IS NULL OR referral_code = ''`);
  await pool.query(`UPDATE students SET xp = 0 WHERE xp IS NULL`);
  await pool.query(`UPDATE students SET streak_current = 0 WHERE streak_current IS NULL`);
  await pool.query(`UPDATE students SET streak_longest = 0 WHERE streak_longest IS NULL`);
  await pool.query(`UPDATE students SET referrals_count = 0 WHERE referrals_count IS NULL`);
  console.log("backfill ok", (await pool.query("SELECT id, referral_code FROM students")).rows);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
