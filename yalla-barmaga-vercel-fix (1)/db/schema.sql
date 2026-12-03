-- =============================================================
-- يلا برمجه — مخطط قاعدة البيانات (PostgreSQL)
-- البيئة الحالية: Next.js + Drizzle ORM (نفس الجداول بالظبط).
-- لو هتنقل على Supabase: نفّذ الملف ده هناك وفعّل RLS بالسياسات
-- الموضحة في التعليقات تحت كل جدول (المنطق نفسه المنفوذ خادمياً هنا).
-- =============================================================

create table if not exists users (
  id serial primary key,
  role text not null default 'student',          -- student | teacher | admin
  name text not null,
  grade text,
  track text,                                     -- عربي | لغات
  student_phone text unique,                      -- فاضي لطلاب الابتدائي
  guardian_phone text,                            -- بيتكرر للأخوة
  password_hash text not null,                    -- scrypt salt:hash — مفيش نص أبداً
  created_at timestamptz not null default now()
);
-- RLS: الطالب يشوف صفه بس؛ المدرس/الأدمن حسب جدول teachers/role.

create table if not exists auth_sessions (
  id serial primary key,
  token text not null unique,
  user_id integer not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists teachers (
  id serial primary key,
  user_id integer references users(id) on delete cascade,
  title text not null,
  bio text not null default '',
  photo text,
  sort_order integer not null default 0
);

create table if not exists packages (
  id serial primary key,
  title text not null,
  description text not null default '',
  grade text not null,
  track text not null,
  price integer not null,
  weeks integer not null,
  sessions_count integer not null,
  teacher_id integer references teachers(id) on delete set null,
  active boolean not null default true
);
-- RLS: الطالب يقرأ الباقات النشطة اللي grade/track بتوعه بس (منفوذ في /api و /student).

create table if not exists package_slots (
  id serial primary key,
  package_id integer not null references packages(id) on delete cascade,
  day text not null,
  time text not null,
  capacity integer not null,
  active boolean not null default true
);

create table if not exists trial_bookings (
  id serial primary key,
  student_id integer not null references users(id) on delete cascade,
  slot_id integer not null references package_slots(id) on delete cascade,
  status text not null default 'reserved',        -- reserved | attended | absent | canceled
  created_at timestamptz not null default now()
);

create table if not exists subscriptions (
  id serial primary key,
  student_id integer not null references users(id) on delete cascade,
  package_id integer not null references packages(id) on delete cascade,
  slot_id integer not null references package_slots(id) on delete cascade,
  receipt_path text,
  status text not null default 'pending',         -- pending | approved | rejected
  created_at timestamptz not null default now()
);
-- RLS: الطالب يشوف طلباته بس؛ الأدمن كله؛ الطالب ميقدرش يغيّر status بنفسه.

create table if not exists class_sessions (
  id serial primary key,
  slot_id integer not null references package_slots(id) on delete cascade,
  date text not null,
  meet_link text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists attendance (
  id serial primary key,
  session_id integer not null references class_sessions(id) on delete cascade,
  student_id integer not null references users(id) on delete cascade,
  present boolean not null default true,
  unique (session_id, student_id)
);

create table if not exists reports (
  id serial primary key,
  student_id integer not null references users(id) on delete cascade,
  teacher_id integer references teachers(id) on delete set null,
  month text not null,                            -- YYYY-MM
  interaction integer not null default 0,
  homework integer not null default 0,
  exam integer not null default 0,
  notes text not null default '',
  unique (student_id, month)
);
-- RLS: ولي الأمر (نفس guardian_phone) يقرأ تقارير ابنه بس — قراءة فقط.

create table if not exists files (
  id serial primary key,
  package_id integer not null references packages(id) on delete cascade,
  name text not null,
  path text not null,
  created_at timestamptz not null default now()
);
-- التحميل بروابط موقعة مؤقتة + فحص اشتراك مقبول في الباقة (معادل Signed URLs).

create table if not exists books (
  id serial primary key,
  title text not null,
  description text not null default '',
  grade text not null,
  track text not null,
  price integer not null,
  stock integer not null default 0,
  cover text,                                     -- مسار صورة داخل /public/books (اختياري)
  active boolean not null default true
);

create table if not exists orders (
  id serial primary key,
  student_id integer references users(id) on delete set null,
  name text not null,
  phone text not null,
  address text not null,
  governorate text not null,
  status text not null default 'new',             -- new | confirmed | shipped | delivered | canceled
  created_at timestamptz not null default now()
);

create table if not exists order_items (
  id serial primary key,
  order_id integer not null references orders(id) on delete cascade,
  book_id integer not null references books(id) on delete restrict,
  qty integer not null,
  price integer not null
);

create table if not exists courses (
  id serial primary key,
  title text not null,
  description text not null default '',
  status text not null default 'coming_soon'
);

create table if not exists settings (
  key text primary key,                           -- whatsapp | bank_info
  value text not null default ''
);

-- =============================================================
-- قفل السعة: الحجز بيتم جوّه ترانزاكشن بينادي الدالة دي،
-- فمستحيل معادين يعدّوا عدد الأماكن حتى مع طلبات متزامنة.
-- =============================================================
create or replace function assert_slot_capacity(p_slot integer) returns void
language plpgsql as $$
declare
  cap integer;
  taken integer;
begin
  select capacity into cap from package_slots where id = p_slot for update;
  if not found then raise exception 'slot not found'; end if;
  taken :=
    (select count(*) from trial_bookings where slot_id = p_slot and status in ('reserved','attended')) +
    (select count(*) from subscriptions where slot_id = p_slot and status in ('pending','approved'));
  if taken >= cap then raise exception 'slot full'; end if;
end; $$;

create index if not exists idx_trial_slot on trial_bookings (slot_id, status);
create index if not exists idx_subs_slot on subscriptions (slot_id, status);
create index if not exists idx_subs_student on subscriptions (student_id);
create index if not exists idx_reports_student on reports (student_id);
