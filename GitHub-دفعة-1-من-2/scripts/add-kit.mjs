import "dotenv/config";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
  const result = await pool.query(
    `INSERT INTO products (slug,title,type,subject,audience,description,pages,price,old_price,stock,color,glyph,is_active,sort_order)
     VALUES ('starter-kit','بوكس المبرمج الصغير','kit','هدية','7 سنة فأكتر',
     'بوكس فيه كتاب سكراتش أو بايثون + تيشيرت يلا برمجة + ستيكرات لابتوب + ميدالية بطل الكود. هدية مثالية لعيد الميلاد.',
     0,650,850,20,'#0B7BC4','🎁',true,99)
     ON CONFLICT (slug) DO NOTHING RETURNING id`,
  );
  console.log("starter kit rows added:", result.rowCount);
} finally {
  await pool.end();
}
