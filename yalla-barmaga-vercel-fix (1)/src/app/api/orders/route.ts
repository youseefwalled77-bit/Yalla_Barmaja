import { NextResponse } from "next/server";
import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { books, orderItems, orders } from "@/db/schema";
import { currentUserId, clientIp, rateLimit } from "@/lib/auth";
import { EG_PHONE, GOVERNORATES } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!rateLimit(`order:${clientIp(req)}`, 5, 60_000))
    return NextResponse.json({ error: "طلبات كتير أوي — استنى شوية" }, { status: 429 });

  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "الطلب مش مظبوط" }, { status: 400 });
  }

  const name = String(b.name ?? "").trim();
  const phone = String(b.phone ?? "").trim();
  const address = String(b.address ?? "").trim();
  const governorate = String(b.governorate ?? "").trim();
  const items = Array.isArray(b.items) ? (b.items as { bookId: number; qty: number }[]) : [];

  const errs: Record<string, string> = {};
  if (name.length < 4) errs.name = "اكتب اسمك الكامل";
  if (!EG_PHONE.test(phone)) errs.phone = "رقم موبايل مصري صحيح لو سمحت";
  if (address.length < 10) errs.address = "اكتب عنوان واضح (شارع، رقم، علامة)";
  if (!(GOVERNORATES as readonly string[]).includes(governorate)) errs.governorate = "اختار محافظتك";
  if (items.length === 0) errs.form = "السلة فاضية — ضيف كتاب الأول";
  if (Object.keys(errs).length) return NextResponse.json({ errors: errs }, { status: 400 });

  const bookIds = items.map((i) => Number(i.bookId));
  const dbBooks = await db.select().from(books).where(inArray(books.id, bookIds));
  for (const it of items) {
    const bk = dbBooks.find((x) => x.id === Number(it.bookId));
    const qty = Number(it.qty);
    if (!bk || !bk.active) return NextResponse.json({ errors: { form: "في كتاب مش متاح في السلة" } }, { status: 400 });
    if (!Number.isInteger(qty) || qty < 1 || qty > bk.stock)
      return NextResponse.json({ errors: { form: `الكمية مش متاحة لكتاب «${bk.title}»` } }, { status: 400 });
  }

  const userId = await currentUserId();
  try {
    const orderId = await db.transaction(async (tx) => {
      // خصم المخزون ذرّيًا: لو الكمية خلصت بين الفحص والتأكيد الطلب بيتلغي بالكامل
      for (const it of items) {
        const done = await tx
          .update(books)
          .set({ stock: sql`${books.stock} - ${Number(it.qty)}` })
          .where(and(eq(books.id, Number(it.bookId)), gte(books.stock, Number(it.qty))))
          .returning({ id: books.id });
        if (done.length === 0) throw new Error("OUT_OF_STOCK");
      }
      const [order] = await tx
        .insert(orders)
        .values({ studentId: userId, name, phone, address, governorate, status: "new" })
        .returning({ id: orders.id });
      await tx.insert(orderItems).values(
        items.map((it) => {
          const bk = dbBooks.find((x) => x.id === Number(it.bookId))!;
          return { orderId: order.id, bookId: bk.id, qty: Number(it.qty), price: bk.price };
        }),
      );
      return order.id;
    });
    return NextResponse.json({ ok: true, id: orderId });
  } catch (e) {
    if (e instanceof Error && e.message === "OUT_OF_STOCK")
      return NextResponse.json({ errors: { form: "الكمية خلصت لواحد من الكتب — راجع السلة وجرب تاني" } }, { status: 409 });
    return NextResponse.json({ errors: { form: "حصل خطأ وإحنا بنسجل الطلب — جرب تاني" } }, { status: 500 });
  }
}
