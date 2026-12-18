import "dotenv/config";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
  await pool.query(`ALTER TABLE students ADD CONSTRAINT students_referral_code_unique UNIQUE (referral_code)`);
  console.log("constraint added");
} catch (error) {
  if (error.code === "42710") console.log("constraint already exists");
  else { console.error(error.message); process.exitCode = 1; }
} finally {
  await pool.end();
}
