import { db } from "@/db";
import { courseToRow, rowToCourse } from "@/lib/course-map";
import { courses as defaults } from "@/lib/courses";
import { seedProducts, starterKit, type Product } from "@/lib/store";

let coursesReady: Promise<void> | undefined;
let productsReady: Promise<void> | undefined;

export function ensureCourses() {
  return coursesReady ??= db.seed("courses", defaults.map(courseToRow)).catch((error) => {
    coursesReady = undefined;
    throw error;
  });
}

export function ensureProducts() {
  return productsReady ??= db.seed("products", [...seedProducts, starterKit].map((product, sortOrder) => ({ ...product, sortOrder }))).catch((error) => {
    productsReady = undefined;
    throw error;
  });
}

export async function courseBySlug(slug: string, activeOnly = false) {
  await ensureCourses();
  const row = await db.first("courses", { slug });
  if (!row || (activeOnly && !row.isActive)) return null;
  return rowToCourse(row);
}

export async function publishedCourses() {
  await ensureCourses();
  const rows = await db.list("courses", { isActive: true }, { order: [["sortOrder", "asc"], ["id", "asc"]] });
  return rows.map(rowToCourse);
}

export async function publishedProducts(): Promise<Product[]> {
  await ensureProducts();
  const rows = await db.list("products", { isActive: true }, { order: [["sortOrder", "asc"], ["id", "asc"]] });
  return rows.map(({ slug, title, type, subject, audience, description, pages, price, oldPrice, stock, color, glyph }) => ({
    slug, title, type: type === "notes" ? "notes" : type === "kit" ? "kit" : "book", subject, audience, description, pages, price, oldPrice, stock, color, glyph,
  }));
}
