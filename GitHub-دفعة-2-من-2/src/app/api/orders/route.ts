import { NextResponse } from "next/server";
import { db } from "@/db";
import { ensureProducts } from "@/db/catalogue";
import { isDuplicate, type Insert } from "@/db/model";
import { getCurrentStudent, normalizePhone } from "@/lib/auth";
import { brand } from "@/lib/brand";
import { isAdmin } from "@/lib/admin";
import { DELIVERY_FEE, SOUTH_SINAI_CITIES } from "@/lib/store";

export const dynamic = "force-dynamic";

function makeCode() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `ORD-${s}`;
}

export async function GET(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  const rows = await db.list("orders", undefined, { order: [["createdAt", "desc"]] });
  const items = await db.list("orderItems");
  const byOrder = new Map<number, typeof items>();
  for (const item of items) {
    const list = byOrder.get(item.orderId) || [];
    list.push(item);
    byOrder.set(item.orderId, list);
  }
  return NextResponse.json(
    { orders: rows.map((o) => ({ ...o, items: byOrder.get(o.id) || [] })) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: Request) {
  try {
    const b = await req.json();
    const account = await getCurrentStudent();
    const customerName = account?.fullName || String(b.customerName || "").trim();
    const phone = normalizePhone(b.phone) || (account ? normalizePhone(account.parentPhone) : null);
    const city = String(b.city || "").trim();
    const address = String(b.address || "").trim().slice(0, 800);
    const notes = String(b.notes || "").trim().slice(0, 800);
    const rawItems: { slug: string; quantity: number }[] = Array.isArray(b.items) ? b.items : [];

    if (customerName.length < 2) return NextResponse.json({ error: "اكتب اسم المستلم" }, { status: 400 });
    if (!phone) return NextResponse.json({ error: "اكتب رقم موبايل صحيح للتواصل والتوصيل" }, { status: 400 });
    if (!SOUTH_SINAI_CITIES.includes(city)) {
      return NextResponse.json({ error: "التوصيل متاح لمحافظة جنوب سيناء فقط" }, { status: 400 });
    }
    if (address.length < 5) return NextResponse.json({ error: "اكتب العنوان بالتفصيل" }, { status: 400 });
    if (!rawItems.length) return NextResponse.json({ error: "السلة فاضية" }, { status: 400 });

    await ensureProducts();
    const quantities = new Map<string, number>();
    for (const item of rawItems) {
      if (typeof item?.slug !== "string" || !item.slug || !Number.isSafeInteger(Number(item.quantity)) || Number(item.quantity) < 1) {
        return NextResponse.json({ error: "راجع المنتجات والكميات في السلة" }, { status: 400 });
      }
      quantities.set(item.slug, Math.min(20, (quantities.get(item.slug) ?? 0) + Number(item.quantity)));
    }

    for (let attempt = 0; ; attempt++) {
      try {
        return await db.transaction(async (tx) => {
          let subtotal = 0;
          const lines: Omit<Insert<"orderItems">, "orderId">[] = [];
          const reservations: { id: number; stock: number }[] = [];
          for (const [slug, quantity] of quantities) {
            const product = await tx.first("products", { slug, isActive: true });
            if (!product) return NextResponse.json({ error: "في منتج مش متاح حالياً، حدّث السلة" }, { status: 400 });
            if (product.stock < quantity) return NextResponse.json({ error: `الكمية المتاحة من «${product.title}» : ${product.stock} فقط` }, { status: 400 });
            subtotal += product.price * quantity;
            lines.push({ productId: product.id, productTitle: product.title, price: product.price, quantity });
            reservations.push({ id: product.id, stock: product.stock - quantity });
          }
          const [order] = await tx.insert("orders", {
            code: makeCode(), studentId: account?.id ?? null, customerName: customerName.slice(0, 120), phone, city,
            address, notes, subtotal, deliveryFee: DELIVERY_FEE, total: subtotal + DELIVERY_FEE,
            paymentRecipientNumber: brand.paymentPhone,
          });
          await tx.insert("orderItems", lines.map((line) => ({ ...line, orderId: order.id })));
          for (const { id, stock } of reservations) await tx.update("products", { id }, { stock });
          return NextResponse.json({ order: { ...order, items: lines } }, { status: 201, headers: { "Cache-Control": "no-store" } });
        });
      } catch (error) {
        if (!isDuplicate(error) || attempt === 3) throw error;
      }
    }
  } catch {
    return NextResponse.json({ error: "حصلت مشكلة وإحنا بنعمل الطلب، جرّب تاني" }, { status: 500 });
  }
}
