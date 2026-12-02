import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  books,
  courses,
  orderItems,
  orders,
  packageSlots,
  packages,
  settings,
  subscriptions,
  teachers,
  users,
} from "@/db/schema";
import { hashPassword, requireRole } from "@/lib/auth";
import { DAYS, EG_PHONE, GRADES, TRACKS } from "@/lib/validate";

export const dynamic = "force-dynamic";

const ORDER_STATUSES = ["new", "confirmed", "shipped", "delivered", "canceled"];

export async function POST(req: Request) {
  const admin = await requireRole("admin");
  if (!admin) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });

  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "الطلب مش مظبوط" }, { status: 400 });
  }
  const action = String(b.action ?? "");
  const id = Number(b.id);

  switch (action) {
    case "student_update": {
      const grade = String(b.grade ?? "");
      const track = String(b.track ?? "");
      if (!(GRADES as readonly string[]).includes(grade) || !(TRACKS as readonly string[]).includes(track))
        return NextResponse.json({ error: "صف أو شعبة غلط" }, { status: 400 });
      await db.update(users).set({ grade, track }).where(eq(users.id, id));
      return NextResponse.json({ ok: true });
    }
    case "password_reset": {
      const password = String(b.password ?? "");
      if (password.length < 6) return NextResponse.json({ error: "الباسورد لازم ٦ خانات على الأقل" }, { status: 400 });
      const [target] = await db.select({ id: users.id, role: users.role }).from(users).where(eq(users.id, id)).limit(1);
      if (!target || target.role === "admin") return NextResponse.json({ error: "الحساب مش موجود" }, { status: 404 });
      await db.update(users).set({ passwordHash: hashPassword(password) }).where(eq(users.id, id));
      // إبطال كل جلسات الحساب القديمة بعد تغيير الباسورد
      await db.execute(sql`delete from auth_sessions where user_id = ${id}`);
      return NextResponse.json({ ok: true });
    }
    case "teacher_create": {
      const name = String(b.name ?? "").trim();
      const phone = String(b.phone ?? "").trim();
      const password = String(b.password ?? "");
      const title = String(b.title ?? "").trim() || "مدرس برمجة وذكاء اصطناعي";
      if (name.length < 4 || !EG_PHONE.test(phone) || password.length < 6)
        return NextResponse.json({ error: "بيانات المدرس مش كاملة (اسم، رقم مصري، باسورد ٦+)" }, { status: 400 });
      const [u] = await db
        .insert(users)
        .values({ role: "teacher", name, studentPhone: phone, passwordHash: hashPassword(password) })
        .returning({ id: users.id });
      await db.insert(teachers).values({ userId: u.id, title });
      return NextResponse.json({ ok: true });
    }
    case "package_save": {
      const title = String(b.title ?? "").trim();
      const grade = String(b.grade ?? "");
      const track = String(b.track ?? "");
      const price = Number(b.price);
      const weeks = Number(b.weeks);
      const sessionsCount = Number(b.sessionsCount);
      const teacherId = b.teacherId ? Number(b.teacherId) : null;
      if (title.length < 3 || !(GRADES as readonly string[]).includes(grade) || !(TRACKS as readonly string[]).includes(track))
        return NextResponse.json({ error: "بيانات الباقة مش مظبوطة" }, { status: 400 });
      if (!Number.isInteger(price) || price < 0 || !Number.isInteger(weeks) || weeks < 1 || !Number.isInteger(sessionsCount) || sessionsCount < 1)
        return NextResponse.json({ error: "سعر/مدد/حصص غلط" }, { status: 400 });
      const data = { title, grade, track, price, weeks, sessionsCount, teacherId, active: b.active !== false };
      if (id) await db.update(packages).set(data).where(eq(packages.id, id));
      else await db.insert(packages).values(data);
      return NextResponse.json({ ok: true });
    }
    case "slot_save": {
      const packageId = Number(b.packageId);
      const day = String(b.day ?? "");
      const time = String(b.time ?? "").trim();
      const capacity = Number(b.capacity);
      if (!(DAYS as readonly string[]).includes(day) || !/^\d{2}:\d{2}$/.test(time) || !Number.isInteger(capacity) || capacity < 1)
        return NextResponse.json({ error: "يوم/موعد/أماكن غلط" }, { status: 400 });
      const data = { packageId, day, time, capacity, active: b.active !== false };
      if (id) await db.update(packageSlots).set(data).where(eq(packageSlots.id, id));
      else await db.insert(packageSlots).values(data);
      return NextResponse.json({ ok: true });
    }
    case "subscription_review": {
      const status = b.approve === true ? "approved" : "rejected";
      const [s] = await db.select().from(subscriptions).where(eq(subscriptions.id, id)).limit(1);
      if (!s) return NextResponse.json({ error: "الطلب مش موجود" }, { status: 404 });
      await db.update(subscriptions).set({ status }).where(eq(subscriptions.id, id));
      return NextResponse.json({ ok: true });
    }
    case "order_status": {
      const status = String(b.status ?? "");
      if (!ORDER_STATUSES.includes(status)) return NextResponse.json({ error: "حالة غلط" }, { status: 400 });
      const [o] = await db.select({ status: orders.status }).from(orders).where(eq(orders.id, id)).limit(1);
      if (!o) return NextResponse.json({ error: "الطلب مش موجود" }, { status: 404 });
      if (o.status === "canceled" && status !== "canceled")
        return NextResponse.json({ error: "الطلب الملغي مينفعش يتفعّل تاني — اطلب من العميل طلب جديد" }, { status: 400 });
      await db.transaction(async (tx) => {
        await tx.update(orders).set({ status }).where(eq(orders.id, id));
        // الإلغاء بيرجّع الكميات للمخزون
        if (status === "canceled" && o.status !== "canceled") {
          const its = await tx.select().from(orderItems).where(eq(orderItems.orderId, id));
          for (const it of its) await tx.update(books).set({ stock: sql`${books.stock} + ${it.qty}` }).where(eq(books.id, it.bookId));
        }
      });
      return NextResponse.json({ ok: true });
    }
    case "book_save": {
      const title = String(b.title ?? "").trim();
      const grade = String(b.grade ?? "");
      const track = String(b.track ?? "");
      const price = Number(b.price);
      const stock = Number(b.stock);
      const description = String(b.description ?? "").trim();
      const coverRaw = String(b.cover ?? "").trim();
      // الغلاف لازم يكون صورة جوه /public/books (مسار داخلي بس — مفيش روابط خارجية)
      if (coverRaw && !/^\/books\/[a-zA-Z0-9_.-]+\.(jpg|jpeg|png|webp)$/.test(coverRaw))
        return NextResponse.json({ error: "مسار الغلاف لازم يبقى زي /books/اسم.jpg" }, { status: 400 });
      const cover = coverRaw || null;
      if (title.length < 3 || !(GRADES as readonly string[]).includes(grade) || !(TRACKS as readonly string[]).includes(track))
        return NextResponse.json({ error: "بيانات الكتاب مش مظبوطة" }, { status: 400 });
      if (!Number.isInteger(price) || price < 0 || !Number.isInteger(stock) || stock < 0)
        return NextResponse.json({ error: "سعر/مخزون غلط" }, { status: 400 });
      const data = { title, grade, track, price, stock, description, cover, active: b.active !== false };
      if (id) await db.update(books).set(data).where(eq(books.id, id));
      else await db.insert(books).values(data);
      return NextResponse.json({ ok: true });
    }
    case "course_save": {
      const title = String(b.title ?? "").trim();
      if (title.length < 3) return NextResponse.json({ error: "عنوان الكورس قصير" }, { status: 400 });
      if (id) await db.update(courses).set({ title, description: String(b.description ?? "") }).where(eq(courses.id, id));
      else await db.insert(courses).values({ title, description: String(b.description ?? "") });
      return NextResponse.json({ ok: true });
    }
    case "settings_set": {
      const key = String(b.key ?? "");
      const value = String(b.value ?? "");
      if (!["whatsapp", "bank_info"].includes(key)) return NextResponse.json({ error: "مفتاح غلط" }, { status: 400 });
      await db
        .insert(settings)
        .values({ key, value })
        .onConflictDoUpdate({ target: settings.key, set: { value } });
      return NextResponse.json({ ok: true });
    }
    default:
      return NextResponse.json({ error: "إجراء مش معروف" }, { status: 400 });
  }
}

export async function GET(req: Request) {
  const admin = await requireRole("admin");
  if (!admin) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  const url = new URL(req.url);
  if (url.searchParams.get("orders") === "full") {
    const os = await db.select().from(orders);
    const items = os.length ? await db.select().from(orderItems) : [];
    return NextResponse.json({ orders: os, items });
  }
  return NextResponse.json({ ok: true });
}
