import "dotenv/config";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
  const ids = await pool.query("SELECT id FROM students WHERE full_name = 'اختبار شامل'");
  const list = ids.rows.map((r) => r.id);
  if (list.length) {
    await pool.query("DELETE FROM enrollments WHERE student_id = ANY($1::int[])", [list]);
    await pool.query("DELETE FROM orders WHERE student_id = ANY($1::int[])", [list]);
    await pool.query("DELETE FROM student_projects WHERE student_id = ANY($1::int[])", [list]);
    await pool.query("DELETE FROM certificates WHERE student_id = ANY($1::int[])", [list]);
    await pool.query("DELETE FROM lesson_progress WHERE student_id = ANY($1::int[])", [list]);
    await pool.query("DELETE FROM students WHERE id = ANY($1::int[])", [list]);
  }
  await pool.query("DELETE FROM orders WHERE customer_name = 'خارج المحافظة' OR customer_name = 'اختبار شامل'");
  console.log("cleaned test students:", list.length);
} finally {
  await pool.end();
}
