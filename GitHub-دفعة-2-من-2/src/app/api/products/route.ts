import { NextResponse } from "next/server";
import { publishedProducts } from "@/db/catalogue";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ products: await publishedProducts() }, { headers: { "Cache-Control": "no-store" } });
}
