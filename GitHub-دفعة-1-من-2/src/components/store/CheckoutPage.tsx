"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, LoaderCircle, MapPin, ShoppingCart, Trash2, Truck } from "lucide-react";
import { Footer, Header } from "@/components/chrome";
import { money } from "@/lib/courses";
import { DELIVERY_FEE, GOVERNORATE, SOUTH_SINAI_CITIES, productTypeLabel, type Product } from "@/lib/store";
import { readCart, writeCart, type CartItem } from "@/lib/cart";
import PaymentUpload from "@/components/student/PaymentUpload";

type OrderResult = {
  id: number;
  code: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentStatus: "not_submitted" | "pending_review" | "confirmed" | "rejected";
  paymentSenderNumber: string;
};

const inputCls = "w-full rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-3 font-semibold outline-none placeholder:text-[#0B0E14]/35 focus:shadow-[3px_3px_0_#0B0E14]";
const labelCls = "mb-1.5 block text-[14px] font-extrabold";

export default function CheckoutPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ customerName: "", phone: "", city: SOUTH_SINAI_CITIES[0], address: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<OrderResult | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
    setCart(readCart());
    Promise.all([
      fetch("/api/products", { cache: "no-store" }).then((r) => r.json()).catch(() => ({ products: [] })),
      fetch("/api/auth/me", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([p, me]) => {
      setProducts(p.products || []);
      if (me?.student) {
        setForm((f) => ({ ...f, customerName: me.student.fullName || f.customerName, phone: me.student.parentPhone || f.phone }));
      }
    }).finally(() => setLoading(false));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const bySlug = useMemo(() => new Map(products.map((p) => [p.slug, p])), [products]);
  const detailed = cart.map((i) => ({ ...i, product: bySlug.get(i.slug) })).filter((i) => i.product);
  const subtotal = detailed.reduce((a, i) => a + i.product!.price * i.quantity, 0);

  async function submit() {
    setError("");
    if (form.customerName.trim().length < 2) return setError("اكتب اسم المستلم");
    if (form.phone.replace(/\D/g, "").length < 10) return setError("اكتب رقم موبايل صحيح");
    if (!SOUTH_SINAI_CITIES.includes(form.city)) return setError("التوصيل متاح لمحافظة جنوب سيناء فقط");
    if (form.address.trim().length < 5) return setError("اكتب العنوان بالتفصيل");
    if (!detailed.length) return setError("السلة فاضية");
    setBusy(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, items: detailed.map((i) => ({ slug: i.slug, quantity: i.quantity })) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذّر إنشاء الطلب");
      setOrder(data.order);
      try {
        const prev = JSON.parse(localStorage.getItem("yalla-orders") || "[]");
        localStorage.setItem("yalla-orders", JSON.stringify([{ id: data.order.id, code: data.order.code, phone: form.phone }, ...prev].slice(0, 5)));
      } catch {}
      writeCart([]);
      setCart([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "حصلت مشكلة، جرّب تاني");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#F5FAFF]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-12">
          <Link href="/store" className="inline-flex items-center gap-2 font-black text-[#0B7BC4]"><ArrowRight className="h-5 w-5" /> رجوع للمتجر</Link>
          <h1 className="mt-4 text-4xl font-black">إتمام الطلب</h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 font-bold text-[#0B0E14]/60">
            <Truck className="h-5 w-5 text-[#0B7BC4]" /> التوصيل متاح داخل محافظة {GOVERNORATE} فقط، برسوم {money(DELIVERY_FEE)} ج.م.
          </p>

          {order ? (
            <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_420px]">
              <div className="rounded-[26px] border-2 border-[#0B0E14] bg-white p-7 shadow-[6px_6px_0_#0B0E14] sm:p-9">
                <span className="grid h-16 w-16 place-items-center rounded-full border-2 border-[#0B0E14] bg-[#22ACE8]"><Check className="h-8 w-8" strokeWidth={3} /></span>
                <h2 className="mt-5 text-3xl font-black">طلبك اتسجّل بنجاح</h2>
                <p className="mt-2 font-semibold leading-7 text-[#0B0E14]/60">
                  كود الطلب <span dir="ltr" className="font-mono font-black text-[#0B0E14]">{order.code}</span>. حوّل الإجمالي على الرقم وارفع صورة التحويل ورقم المرسل، وهنجهّز طلبك للتوصيل داخل {order.city}.
                </p>
                <dl className="mt-6 space-y-2 rounded-2xl bg-[#F5FAFF] p-5 font-bold">
                  <div className="flex justify-between gap-4"><dt className="text-[#0B0E14]/55">المستلم</dt><dd>{order.customerName}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-[#0B0E14]/55">المدينة</dt><dd>{order.city} — {GOVERNORATE}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-[#0B0E14]/55">المجموع الفرعي</dt><dd>{money(order.subtotal)} ج.م</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-[#0B0E14]/55">التوصيل</dt><dd>{money(order.deliveryFee)} ج.م</dd></div>
                  <div className="flex justify-between gap-4 border-t-2 border-dashed border-[#0B0E14]/12 pt-2 text-lg font-black"><dt>الإجمالي</dt><dd className="text-[#0B7BC4]">{money(order.total)} ج.م</dd></div>
                </dl>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href={`/invoice/order/${order.id}`} className="flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-5 py-3 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
                    عرض الفاتورة <ArrowLeft className="h-4 w-4" />
                  </Link>
                  <Link href="/store" className="rounded-xl border-2 border-[#0B0E14] bg-white px-5 py-3 font-black transition hover:bg-[#E4F4FD]">كمّل تسوّق</Link>
                </div>
              </div>
              <aside className="h-fit">
                <PaymentUpload
                  enrollmentId={order.id}
                  apiUrl={`/api/orders/${order.id}/payment`}
                  code={order.code}
                  phone={form.phone}
                  amount={order.total}
                  paymentStatus={order.paymentStatus}
                  senderNumber={order.paymentSenderNumber}
                />
              </aside>
            </div>
          ) : loading ? (
            <div className="grid place-items-center py-24"><LoaderCircle className="h-10 w-10 animate-spin text-[#0B7BC4]" /></div>
          ) : !detailed.length ? (
            <div className="mt-8 rounded-[24px] border-2 border-dashed border-[#0B0E14]/40 bg-white/70 px-6 py-16 text-center">
              <ShoppingCart className="mx-auto h-11 w-11 text-[#0B0E14]/35" />
              <h2 className="mt-4 text-2xl font-black">السلة فاضية</h2>
              <p className="mt-2 font-bold text-[#0B0E14]/60">أضف كتب أو ملازم من المتجر الأول.</p>
              <Link href="/store" className="mt-6 inline-block rounded-2xl border-2 border-[#0B0E14] bg-[#22ACE8] px-6 py-3 font-black shadow-[4px_4px_0_#0B0E14]">تصفح المتجر</Link>
            </div>
          ) : (
            <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_420px]">
              <section className="rounded-[26px] border-2 border-[#0B0E14] bg-white p-7 shadow-[6px_6px_0_#0B0E14]">
                <h2 className="flex items-center gap-2 text-2xl font-black"><MapPin className="h-6 w-6 text-[#0B7BC4]" /> بيانات التوصيل</h2>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>اسم المستلم *</label>
                    <input className={inputCls} value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="الاسم بالكامل" />
                  </div>
                  <div>
                    <label className={labelCls}>رقم الموبايل *</label>
                    <input className={inputCls} dir="ltr" style={{ textAlign: "right" }} inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01xxxxxxxxx" />
                  </div>
                  <div>
                    <label className={labelCls}>المحافظة</label>
                    <input className={`${inputCls} bg-[#E4F4FD] font-black`} value={GOVERNORATE} readOnly />
                  </div>
                  <div>
                    <label className={labelCls}>المدينة *</label>
                    <select className={inputCls} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}>
                      {SOUTH_SINAI_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>العنوان بالتفصيل *</label>
                    <textarea className={`${inputCls} min-h-[84px] resize-none`} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="الحي، الشارع، علامة مميزة قريبة…" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>ملحوظات التوصيل (اختياري)</label>
                    <input className={inputCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="معاد مناسب للاستلام…" />
                  </div>
                </div>
                <p className="mt-4 flex items-center gap-2 rounded-xl bg-[#E4F4FD] px-4 py-3 font-bold text-[#0B0E14]/70">
                  <Truck className="h-5 w-5 shrink-0 text-[#0B7BC4]" /> التوصيل داخل {GOVERNORATE} فقط. لو العنوان برّه المحافظة، مش هنقدر ننفّذ الطلب.
                </p>
                {error && <p role="alert" className="mt-4 rounded-xl border-2 border-[#0B0E14] bg-[#FFE1E3] px-4 py-3 font-bold text-[#941E35]">{error}</p>}
                <button onClick={submit} disabled={busy} className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#0B0E14] bg-[#22ACE8] py-4 text-lg font-black shadow-[4px_4px_0_#0B0E14] transition hover:-translate-y-0.5 disabled:opacity-60">
                  {busy ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" strokeWidth={3} />}
                  {busy ? "بنعمل الطلب..." : "تأكيد الطلب"}
                </button>
                <p className="mt-3 text-center text-[13px] font-bold text-[#0B0E14]/50">بعد تأكيد الطلب هتظهر بيانات التحويل ورفع إثبات الدفع.</p>
              </section>

              <aside className="rounded-[26px] border-2 border-[#0B0E14] bg-white p-6 shadow-[6px_6px_0_#0B0E14] lg:sticky lg:top-24">
                <h2 className="text-xl font-black">ملخص الطلب</h2>
                <div className="mt-4 space-y-3">
                  {detailed.map(({ product, quantity }) => (
                    <div key={product!.slug} className="flex items-center gap-3">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border-2 border-[#0B0E14] font-mono text-sm font-bold" style={{ background: product!.color }} dir="ltr">{product!.glyph}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-black">{product!.title}</p>
                        <p className="text-[13px] font-bold text-[#0B0E14]/50">{productTypeLabel(product!.type)} × {quantity}</p>
                      </div>
                      <span className="font-black">{money(product!.price * quantity)} ج.م</span>
                    </div>
                  ))}
                </div>
                <div className="mt-5 space-y-1.5 border-t-2 border-dashed border-[#0B0E14]/12 pt-4 font-bold">
                  <p className="flex justify-between"><span className="text-[#0B0E14]/55">المجموع الفرعي</span><span>{money(subtotal)} ج.م</span></p>
                  <p className="flex justify-between"><span className="text-[#0B0E14]/55">التوصيل ({GOVERNORATE})</span><span>{money(DELIVERY_FEE)} ج.م</span></p>
                  <p className="flex justify-between pt-1 text-lg font-black"><span>الإجمالي</span><span className="text-[#0B7BC4]">{money(subtotal + DELIVERY_FEE)} ج.م</span></p>
                </div>
                <button onClick={() => { writeCart([]); setCart([]); }} className="mt-4 flex items-center gap-1.5 font-black text-[#8F2408] underline decoration-2 underline-offset-4">
                  <Trash2 className="h-4 w-4" /> تفريغ السلة
                </button>
              </aside>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
