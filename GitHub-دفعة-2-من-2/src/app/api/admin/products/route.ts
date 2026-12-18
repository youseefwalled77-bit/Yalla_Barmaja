import { NextResponse } from "next/server";
import { db } from "@/db";
import { ensureProducts } from "@/db/catalogue";
import { isDuplicate } from "@/db/model";
import { isAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  await ensureProducts();
  const rows = await db.list("products", undefined, { order: [["sortOrder", "asc"], ["id", "asc"]] });
  return NextResponse.json({ products: rows }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (!isAdmin(req)) return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  try {
    await ensureProducts();
    const b = await req.json();
    const slug = String(b.slug || "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
    const title = String(b.title || "").trim();
    if (!slug || title.length < 2) return NextResponse.json({ error: "اكتب slug واسم المنتج" }, { status: 400 });
    const [row] = await db.insert("products", {
        slug,
        title,
        type: b.type === "notes" ? "notes" : "book",
        subject: String(b.subject || "").slice(0, 80),
        audience: String(b.audience || "").slice(0, 60),
        description: String(b.description || "").slice(0, 3000),
        pages: Math.max(0, Number(b.pages) || 0),
        price: Math.max(0, Number(b.price) || 0),
        oldPrice: Math.max(0, Number(b.oldPrice) || 0),
        stock: Math.max(0, Number(b.stock) || 0),
        color: String(b.color || "#22ACE8").slice(0, 20),
        glyph: String(b.glyph || "ك").slice(0, 12),
        isActive: b.isActive !== false,
        sortOrder: Number(b.sortOrder) || 99,
    });
    return NextResponse.json({ product: row }, { status: 201 });
  } catch (error) {
    if (isDuplicate(error)) return NextResponse.json({ error: "الـ slug ده مستخدم بالفعل" }, { status: 409 });
    return NextResponse.json({ error: "حصلت مشكلة وإحنا بنضيف المنتج" }, { status: 500 });
  }
}
