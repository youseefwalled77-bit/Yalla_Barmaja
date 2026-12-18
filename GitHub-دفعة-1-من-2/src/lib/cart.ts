export type CartItem = { slug: string; quantity: number };

const KEY = "yalla-cart";

export function readCart(): CartItem[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((i) => i && typeof i.slug === "string")
      .map((i) => ({ slug: i.slug, quantity: Math.max(1, Math.min(20, Number(i.quantity) || 1)) }));
  } catch {
    return [];
  }
}

export function writeCart(items: CartItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {}
  window.dispatchEvent(new Event("yalla-cart-change"));
}

export function cartCount(items: CartItem[]) {
  return items.reduce((a, i) => a + i.quantity, 0);
}
