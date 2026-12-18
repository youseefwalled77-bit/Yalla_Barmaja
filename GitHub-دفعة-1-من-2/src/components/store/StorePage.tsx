"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpenCheck, Check, LoaderCircle, MapPin, Minus, Plus, Search, ShoppingCart, Trash2, Truck, X } from "lucide-react";
import { Footer, Header } from "@/components/chrome";
import { money } from "@/lib/courses";
import { DELIVERY_FEE, GOVERNORATE, SOUTH_SINAI_CITIES, productTypeLabel, type Product } from "@/lib/store";
import { cartCount, readCart, writeCart, type CartItem } from "@/lib/cart";

export default function StorePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "book" | "notes">("all");
  const [q, setQ] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [addedSlug, setAddedSlug] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
    setCart(readCart());
    fetch("/api/products", { cache: "no-store" })
      .then(async (r) => {
        const data = await r.json();
        setProducts(data.products || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    const onChange = () => setCart(readCart());
    window.addEventListener("yalla-cart-change", onChange);
    return () => window.removeEventListener("yalla-cart-change", onChange);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const bySlug = useMemo(() => new Map(products.map((p) => [p.slug, p])), [products]);
  const list = products.filter((p) => {
    if (filter !== "all" && p.type !== filter) return false;
    if (q.trim() && !`${p.title} ${p.subject} ${p.description}`.toLowerCase().includes(q.trim().toLowerCase())) return false;
    return true;
  });
  const cartDetailed = cart.map((i) => ({ ...i, product: bySlug.get(i.slug) })).filter((i) => i.product);
  const cartTotal = cartDetailed.reduce((a, i) => a + (i.product!.price * i.quantity), 0);

  function addToCart(slug: string) {
    const next = [...cart];
    const found = next.find((i) => i.slug === slug);
    if (found) found.quantity = Math.min(20, found.quantity + 1);
    else next.push({ slug, quantity: 1 });
    writeCart(next);
    setAddedSlug(slug);
    setTimeout(() => setAddedSlug(""), 1500);
  }
  function setQty(slug: string, qty: number) {
    if (qty <= 0) writeCart(cart.filter((i) => i.slug !== slug));
    else writeCart(cart.map((i) => (i.slug === slug ? { ...i, quantity: Math.min(20, qty) } : i)));
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#F5FAFF]">
        <section className="border-b-2 border-[#0B0E14] bg-[#0B0E14] text-[#F5FAFF]">
          <div className="dots-light">
            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#22ACE8]/40 bg-[#22ACE8]/10 px-3.5 py-1.5 text-[13px] font-extrabold text-[#7FD4F7]">
                <BookOpenCheck className="h-4 w-4" /> متجر يلا برمجة
              </span>
              <h1 className="mt-5 text-4xl font-black leading-tight sm:text-5xl">كتب وملازم <span className="text-[#22ACE8]">توصلك لحد البيت</span></h1>
              <p className="mt-3 max-w-2xl font-semibold leading-8 text-white/60">
                كتب وملازم مرافقة للكورسات، بتتلخص فيها الدروس وبتتدرّب عليها بين الحصص. الدفع بالتحويل على نفس الرقم، والتوصيل داخل محافظة جنوب سيناء.
              </p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <span className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 font-extrabold"><Truck className="h-4.5 w-4.5 text-[#22ACE8]" /> التوصيل: {GOVERNORATE} فقط · {money(DELIVERY_FEE)} ج.م</span>
                <span className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 font-extrabold"><MapPin className="h-4.5 w-4.5 text-[#22ACE8]" /> {SOUTH_SINAI_CITIES.slice(0, 4).join("، ")}…</span>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-12">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
              <Search className="absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#0B0E14]/40" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوّر في الكتب والملازم…" className="w-full rounded-full border-2 border-[#0B0E14] bg-white py-2.5 ps-11 pe-4 font-bold outline-none focus:shadow-[3px_3px_0_#0B0E14]" />
            </div>
            <div className="flex gap-2">
              {([["all", "الكل"], ["book", "كتب"], ["notes", "ملازم"]] as const).map(([v, t]) => (
                <button key={v} onClick={() => setFilter(v)} className={`rounded-full border-2 border-[#0B0E14] px-4 py-2 font-black transition ${filter === v ? "bg-[#0B0E14] text-[#22ACE8]" : "bg-white hover:bg-[#E4F4FD]"}`}>{t}</button>
              ))}
            </div>
            <button onClick={() => setCartOpen(true)} className="ms-auto flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-5 py-2.5 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
              <ShoppingCart className="h-5 w-5" /> السلة ({cartCount(cart)})
            </button>
          </div>

          {loading ? (
            <div className="grid place-items-center py-24"><LoaderCircle className="h-10 w-10 animate-spin text-[#0B7BC4]" /></div>
          ) : !list.length ? (
            <div className="mt-10 rounded-[24px] border-2 border-dashed border-[#0B0E14]/40 bg-white/70 px-6 py-16 text-center">
              <BookOpenCheck className="mx-auto h-11 w-11 text-[#0B0E14]/35" />
              <h3 className="mt-4 text-2xl font-black">مش لاقيين منتجات بالبحث ده</h3>
              <p className="mt-2 font-bold text-[#0B0E14]/60">جرّب كلمة تانية أو صفّي الفلتر.</p>
            </div>
          ) : (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {list.map((p) => (
                <article key={p.slug} className="flex flex-col overflow-hidden rounded-[22px] border-2 border-[#0B0E14] bg-white shadow-[4px_4px_0_#0B0E14] transition hover:-translate-y-1">
                  <div className="dots relative flex h-36 items-center justify-center border-b-2 border-[#0B0E14]" style={{ background: p.color }}>
                    <span className="font-mono text-5xl font-bold" dir="ltr">{p.glyph}</span>
                    <span className="absolute top-3 start-3 rounded-full border-2 border-[#0B0E14] bg-white px-2.5 py-0.5 text-[12px] font-black">{productTypeLabel(p.type)}</span>
                    <span className={`absolute top-3 end-3 rounded-full border-2 border-[#0B0E14] px-2.5 py-0.5 text-[12px] font-black ${p.stock > 0 ? "bg-[#D9F0FC]" : "bg-[#FFD9D0] text-[#8F2408]"}`}>{p.stock > 0 ? `متاح ${p.stock}` : "نفدت الكمية"}</span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-[13px] font-black text-[#0B7BC4]">{p.subject} · {p.audience} · {p.pages} صفحة</p>
                    <h3 className="mt-1.5 text-lg font-black leading-7">{p.title}</h3>
                    <p className="mt-1.5 line-clamp-3 font-semibold leading-6.5 text-[14px] text-[#0B0E14]/60">{p.description}</p>
                    <div className="mt-auto flex items-end justify-between pt-4">
                      <div>
                        {p.oldPrice > p.price && <span className="block text-[13px] font-bold text-[#0B0E14]/40 line-through">{money(p.oldPrice)} ج.م</span>}
                        <span className="text-2xl font-black">{money(p.price)} <span className="text-[14px]">ج.م</span></span>
                      </div>
                    </div>
                    <button
                      onClick={() => addToCart(p.slug)}
                      disabled={p.stock <= 0}
                      className={`mt-3 flex items-center justify-center gap-2 rounded-xl border-2 border-[#0B0E14] py-2.5 font-black transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 ${addedSlug === p.slug ? "bg-[#0B0E14] text-[#22ACE8]" : "bg-[#22ACE8] shadow-[3px_3px_0_#0B0E14]"}`}
                    >
                      {addedSlug === p.slug ? <><Check className="h-5 w-5" /> اتضافت</> : <><ShoppingCart className="h-5 w-5" /> أضف للسلة</>}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />

      {cartOpen && (
        <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true">
          <button aria-label="إغلاق السلة" onClick={() => setCartOpen(false)} className="absolute inset-0 bg-[#0B0E14]/60" />
          <aside className="animate-pop absolute inset-y-0 end-0 flex w-full max-w-md flex-col border-s-2 border-[#0B0E14] bg-[#F5FAFF] shadow-2xl">
            <div className="flex items-center justify-between border-b-2 border-[#0B0E14] px-6 py-5">
              <h2 className="flex items-center gap-2 text-2xl font-black"><ShoppingCart className="h-6 w-6" /> سلة الشراء</h2>
              <button onClick={() => setCartOpen(false)} aria-label="إغلاق" className="grid h-10 w-10 place-items-center rounded-xl border-2 border-[#0B0E14] bg-white shadow-[2px_2px_0_#0B0E14]"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {!cartDetailed.length ? (
                <div className="py-14 text-center">
                  <ShoppingCart className="mx-auto h-11 w-11 text-[#0B0E14]/30" />
                  <p className="mt-4 text-xl font-black">السلة فاضية</p>
                  <p className="mt-1 font-bold text-[#0B0E14]/55">أضف كتاب أو ملزمة وابدأ الطلب.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cartDetailed.map(({ product, quantity }) => (
                    <div key={product!.slug} className="flex items-center gap-3 rounded-2xl border-2 border-[#0B0E14] bg-white p-4">
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border-2 border-[#0B0E14] font-mono font-bold" style={{ background: product!.color }} dir="ltr">{product!.glyph}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-black">{product!.title}</p>
                        <p className="text-[13px] font-bold text-[#0B0E14]/50">{money(product!.price)} ج.م · {productTypeLabel(product!.type)}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => setQty(product!.slug, quantity - 1)} aria-label="تقليل" className="grid h-8 w-8 place-items-center rounded-lg border-2 border-[#0B0E14] bg-white"><Minus className="h-4 w-4" /></button>
                        <span className="w-6 text-center font-mono font-bold">{quantity}</span>
                        <button onClick={() => setQty(product!.slug, quantity + 1)} aria-label="زيادة" className="grid h-8 w-8 place-items-center rounded-lg border-2 border-[#0B0E14] bg-white"><Plus className="h-4 w-4" /></button>
                      </div>
                      <button onClick={() => setQty(product!.slug, 0)} aria-label="حذف" className="grid h-8 w-8 place-items-center rounded-lg text-[#8F2408] hover:bg-[#FFD9D0]"><Trash2 className="h-4.5 w-4.5" /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {cartDetailed.length > 0 && (
              <div className="border-t-2 border-[#0B0E14] px-6 py-5">
                <div className="space-y-1.5 font-bold">
                  <p className="flex justify-between"><span className="text-[#0B0E14]/55">المجموع الفرعي</span><span>{money(cartTotal)} ج.م</span></p>
                  <p className="flex justify-between"><span className="text-[#0B0E14]/55">التوصيل ({GOVERNORATE})</span><span>{money(DELIVERY_FEE)} ج.م</span></p>
                  <p className="flex justify-between border-t-2 border-dashed border-[#0B0E14]/15 pt-2 text-lg font-black"><span>الإجمالي</span><span>{money(cartTotal + DELIVERY_FEE)} ج.م</span></p>
                </div>
                <Link href="/store/checkout" className="mt-4 flex items-center justify-center gap-2 rounded-2xl border-2 border-[#0B0E14] bg-[#22ACE8] py-3.5 text-lg font-black shadow-[4px_4px_0_#0B0E14] transition hover:-translate-y-0.5">
                  إتمام الطلب <ArrowLeft className="h-5 w-5" />
                </Link>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
