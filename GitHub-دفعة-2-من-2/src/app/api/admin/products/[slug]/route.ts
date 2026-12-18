import { NextResponse } from "next/server";
import { db } from "@/db";
import { ensureProducts } from "@/db/catalogue";
import { products as productsTable } from "@/db/schema";
import { isAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  const { slug } = await params;
  await ensureProducts();
  const b = await req.json().catch(() => ({}));
  const updates: Partial<typeof productsTable.$inferInsert> = { updatedAt: new Date() };

  if (b.title !== undefined) updates.title = String(b.title).slice(0, 180);
  if (b.type !== undefined) updates.type = b.type === "notes" ? "notes" : "book";
  if (b.subject !== undefined) updates.subject = String(b.subject).slice(0, 80);
  if (b.audience !== undefined) updates.audience = String(b.audience).slice(0, 60);
  if (b.description !== undefined) updates.description = String(b.description).slice(0, 3000);
  if (b.color !== undefined) updates.color = String(b.color).slice(0, 20);
  if (b.glyph !== undefined) updates.glyph = String(b.glyph).slice(0, 12);
  for (const f of ["pages", "price", "oldPrice", "stock", "sortOrder"] as const) {
    if (b[f] !== undefined) updates[f] = Math.max(0, Number(b[f]) || 0);
  }
  if (b.isActive !== undefined) updates.isActive = b.isActive === true;

  const [row] = await db.update("products", { slug }, updates);
  if (!row) return NextResponse.json({ error: "المنتج مش موجود" }, { status: 404 });
  return NextResponse.json({ product: row });
}

export async function DELETE(req: Request, { params }: Ctx) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  const { slug } = await params;
  await ensureProducts();
  await db.remove("products", { slug });
  return NextResponse.json({ ok: true });
}
