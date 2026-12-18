"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Banknote, BookOpenCheck, Inbox, Loader2, Package, Plus, Trash2 } from "lucide-react";
import { money } from "@/lib/courses";
import { brand } from "@/lib/brand";
import { paymentLabels, type PaymentStatus } from "@/lib/payment";
import { GOVERNORATE, productTypeLabel } from "@/lib/store";

const inputCls = "w-full rounded-xl border-2 border-[#0B0E14] bg-white px-3.5 py-2.5 text-[15px] font-semibold outline-none placeholder:text-[#0B0E14]/35 focus:shadow-[3px_3px_0_#0B0E14]";
const labelCls = "mb-1.5 block text-[13px] font-extrabold";

type OrderItem = { id: number; productTitle: string; price: number; quantity: number };
type OrderRow = {
  id: number; code: string; customerName: string; phone: string; city: string; address: string; notes: string;
  subtotal: number; deliveryFee: number; total: number; status: string;
  paymentStatus: PaymentStatus; paymentSenderNumber: string; paymentSubmittedAt: string | null; paymentNote: string;
  createdAt: string; items: OrderItem[];
};
type ProductRow = {
  id: number; slug: string; title: string; type: string; subject: string; audience: string; description: string;
  pages: number; price: number; oldPrice: number; stock: number; color: string; glyph: string;
  isActive: boolean; sortOrder: number;
};

const ORDER_STATUSES = [
  { v: "new", t: "جديد", c: "#7FD4F7" },
  { v: "contacted", t: "تم التواصل", c: "#7ED3F7" },
  { v: "confirmed", t: "مؤكّد", c: "#22ACE8" },
  { v: "delivered", t: "تم التوصيل", c: "#9BE0FF" },
  { v: "cancelled", t: "ملغي", c: "#4C7DFF" },
];
const ost = (v: string) => ORDER_STATUSES.find((s) => s.v === v) || ORDER_STATUSES[0];
const when = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso)) : "—";

export function OrdersAdmin({ pin }: { pin: string }) {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [proofs, setProofs] = useState<Record<number, { url: string } | null>>({});
  const [proofLoading, setProofLoading] = useState<Record<number, boolean>>({});
  const headers = { "Content-Type": "application/json", "x-admin-pin": pin };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/orders", { headers: { "x-admin-pin": pin }, cache: "no-store" });
      const data = await r.json();
      setOrders(data.orders || []);
    } catch {} finally { setLoading(false); }
  }, [pin]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function patch(id: number, body: Record<string, string>) {
    const r = await fetch(`/api/orders/${id}`, { method: "PATCH", headers, body: JSON.stringify(body) });
    const data = await r.json();
    if (r.ok) setOrders((os) => os.map((o) => (o.id === id ? { ...o, ...data.order, items: o.items } : o)));
  }
  async function remove(id: number, code: string) {
    if (!confirm(`تمسح الطلب ${code} نهائياً؟`)) return;
    setOrders((os) => os.filter((o) => o.id !== id));
    await fetch(`/api/orders/${id}`, { method: "DELETE", headers });
  }
  async function loadProof(id: number) {
    if (proofs[id] !== undefined || proofLoading[id]) return;
    setProofLoading((c) => ({ ...c, [id]: true }));
    try {
      const r = await fetch(`/api/orders/${id}/payment`, { headers: { "x-admin-pin": pin }, cache: "no-store" });
      if (!r.ok) { setProofs((c) => ({ ...c, [id]: null })); return; }
      const data = await r.json();
      setProofs((c) => ({ ...c, [id]: { url: `data:${data.proof.mime};base64,${data.proof.data}` } }));
    } catch {
      setProofs((c) => ({ ...c, [id]: null }));
    } finally {
      setProofLoading((c) => ({ ...c, [id]: false }));
    }
  }

  if (loading) return <div className="grid place-items-center py-20"><Loader2 className="h-9 w-9 animate-spin" /></div>;
  if (!orders.length) {
    return (
      <div className="mt-6 rounded-[24px] border-2 border-dashed border-[#0B0E14]/40 bg-white/70 px-6 py-16 text-center">
        <Package className="mx-auto h-11 w-11 text-[#0B0E14]/35" />
        <h3 className="mt-4 text-2xl font-black">لسه مفيش طلبات متجر</h3>
        <p className="mt-2 font-bold text-[#0B0E14]/60">طلبات الكتب والملازم هتظهر هنا مع إثباتات الدفع.</p>
      </div>
    );
  }

  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-2">
      {orders.map((o) => (
        <article key={o.id} className="rounded-[22px] border-2 border-[#0B0E14] bg-white p-6 shadow-[4px_4px_0_#0B0E14]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p dir="ltr" className="text-start font-mono text-[12px] font-bold text-[#0B7BC4]">{o.code} · <span dir="rtl">{when(o.createdAt)}</span></p>
              <h3 className="mt-1 text-xl font-black">{o.customerName}</h3>
              <p className="font-bold text-[#0B0E14]/55">{o.city} — {GOVERNORATE} · <span dir="ltr" className="font-mono">{o.phone}</span></p>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <span className="rounded-full border-2 border-[#0B0E14] px-3 py-1 text-[13px] font-black" style={{ background: ost(o.status).c }}>{ost(o.status).t}</span>
              <span className="rounded-full border-2 border-[#0B0E14] px-3 py-1 text-[13px] font-black" style={{ background: paymentLabels[o.paymentStatus]?.color || "#E4F4FD" }}>{paymentLabels[o.paymentStatus]?.label || o.paymentStatus}</span>
            </div>
          </div>

          <div className="mt-4 space-y-1.5 rounded-2xl bg-[#F5FAFF] p-4 font-bold">
            {o.items.map((i) => (
              <p key={i.id} className="flex justify-between gap-3"><span>{i.productTitle} × {i.quantity}</span><span>{money(i.price * i.quantity)} ج.م</span></p>
            ))}
            <p className="flex justify-between gap-3 text-[#0B0E14]/55"><span>التوصيل</span><span>{money(o.deliveryFee)} ج.م</span></p>
            <p className="flex justify-between gap-3 border-t-2 border-dashed border-[#0B0E14]/12 pt-2 font-black"><span>الإجمالي</span><span>{money(o.total)} ج.م</span></p>
          </div>
          <p className="mt-3 font-bold leading-6 text-[#0B0E14]/55">العنوان: {o.address}{o.notes ? ` · ${o.notes}` : ""}</p>
          <p className="font-bold text-[#0B0E14]/55">المرسل: <span dir="ltr" className="font-mono">{o.paymentSenderNumber || "—"}</span>{o.paymentSubmittedAt ? ` · اترفع ${when(o.paymentSubmittedAt)}` : ""}</p>

          <div className="mt-4">
            {proofLoading[o.id] ? (
              <p className="flex items-center gap-2 font-bold text-[#0B0E14]/55"><Loader2 className="h-5 w-5 animate-spin" /> بنحمّل الصورة...</p>
            ) : proofs[o.id] ? (
              <div className="overflow-hidden rounded-2xl border-2 border-[#0B0E14] bg-[#0B0E14]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={proofs[o.id]!.url} alt={`صورة تحويل طلب ${o.code}`} className="max-h-64 w-full object-contain" />
              </div>
            ) : (
              <button onClick={() => loadProof(o.id)} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#0B0E14]/30 bg-[#F5FAFF] px-4 py-3.5 font-black transition hover:border-[#0B7BC4]">
                <Banknote className="h-5 w-5 text-[#0B7BC4]" /> عرض صورة التحويل
              </button>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={() => patch(o.id, { paymentStatus: "confirmed" })} className="flex-1 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-4 py-2.5 font-black shadow-[2px_2px_0_#0B0E14] transition hover:-translate-y-0.5">تأكيد الدفع</button>
            <button onClick={() => patch(o.id, { paymentStatus: "rejected" })} className="rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-2.5 font-black transition hover:bg-[#FFE1E3]">رفض الدفع</button>
            <button onClick={() => patch(o.id, { status: "delivered" })} className="rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-2.5 font-black transition hover:bg-[#E4F4FD]">تم التوصيل</button>
            <Link href={`/invoice/order/${o.id}`} className="rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-2.5 font-black transition hover:bg-[#E4F4FD]">الفاتورة</Link>
            <button onClick={() => remove(o.id, o.code)} aria-label="مسح الطلب" className="grid h-10 w-10 place-items-center rounded-xl border-2 border-[#0B0E14] bg-white text-[#0B7BC4] transition hover:bg-[#FFD9D0]"><Trash2 className="h-4.5 w-4.5" /></button>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {ORDER_STATUSES.map((s) => (
              <button key={s.v} onClick={() => patch(o.id, { status: s.v })} className={`rounded-full border-2 border-[#0B0E14] px-3 py-1 text-[13px] font-black ${o.status === s.v ? "shadow-[2px_2px_0_#0B0E14]" : "bg-white opacity-60 hover:opacity-100"}`} style={o.status === s.v ? { background: s.c } : undefined}>
                {s.t}
              </button>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}

export function ProductsAdmin({ pin }: { pin: string }) {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const headers = { "Content-Type": "application/json", "x-admin-pin": pin };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/admin/products", { headers: { "x-admin-pin": pin }, cache: "no-store" });
      const data = await r.json();
      setProducts(data.products || []);
    } catch {} finally { setLoading(false); }
  }, [pin]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function save(slug: string, patch: Partial<ProductRow>) {
    const r = await fetch(`/api/admin/products/${slug}`, { method: "PATCH", headers, body: JSON.stringify(patch) });
    const data = await r.json();
    if (!r.ok) return alert(data.error || "حصلت مشكلة");
    setProducts((ps) => ps.map((p) => (p.slug === slug ? data.product : p)));
  }
  async function create() {
    const title = prompt("اسم المنتج الجديد:");
    if (!title) return;
    const slug = prompt("الـ slug (إنجليزي، مثال: python-notes-2):");
    if (!slug) return;
    const type = confirm("تمام = ملزمة، إلغاء = كتاب") ? "notes" : "book";
    const price = Number(prompt("السعر بالجنيه:", "150") || 0);
    const r = await fetch("/api/admin/products", { method: "POST", headers, body: JSON.stringify({ slug, title, type, price }) });
    const data = await r.json();
    if (!r.ok) return alert(data.error || "حصلت مشكلة");
    setProducts((ps) => [...ps, data.product]);
  }
  async function remove(slug: string, title: string) {
    if (!confirm(`تمسح «${title}» نهائياً؟`)) return;
    setProducts((ps) => ps.filter((p) => p.slug !== slug));
    await fetch(`/api/admin/products/${slug}`, { method: "DELETE", headers });
  }

  if (loading) return <div className="grid place-items-center py-20"><Loader2 className="h-9 w-9 animate-spin" /></div>;

  return (
    <div className="mt-6">
      <div className="flex justify-end">
        <button onClick={create} className="flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-4.5 py-2.5 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
          <Plus className="h-5 w-5" /> منتج جديد
        </button>
      </div>
      <div className="mt-5 grid gap-5">
        {products.map((p) => (
          <article key={p.slug} className={`rounded-[22px] border-2 border-[#0B0E14] bg-white p-6 shadow-[4px_4px_0_#0B0E14] ${p.isActive ? "" : "opacity-65"}`}>
            <div className="flex flex-wrap items-center gap-4">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border-2 border-[#0B0E14] font-mono text-lg font-bold" style={{ background: p.color }} dir="ltr">{p.glyph}</span>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-xl font-black">{p.title} <span className="font-mono text-[12px] font-bold text-[#0B0E14]/40" dir="ltr">{p.slug}</span></h3>
                <p className="font-bold text-[#0B0E14]/55">{productTypeLabel(p.type)} · {p.subject} · {p.audience}</p>
              </div>
              <div className="text-end">
                <p className="text-2xl font-black">{money(p.price)} ج.م</p>
                <p className="text-[13px] font-bold text-[#0B0E14]/50">المخزون: {p.stock}</p>
              </div>
              <span className={`rounded-full border-2 border-[#0B0E14] px-3 py-1 text-[13px] font-black ${p.isActive ? "bg-[#D9F0FC]" : "bg-[#FFD9D0] text-[#8F2408]"}`}>{p.isActive ? "ظاهر في المتجر" : "مخفي"}</span>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div><label className={labelCls}>السعر</label><input type="number" className={inputCls} defaultValue={p.price} key={`p-${p.price}`} onBlur={(e) => save(p.slug, { price: Number(e.target.value) || 0 })} /></div>
              <div><label className={labelCls}>السعر قبل الخصم</label><input type="number" className={inputCls} defaultValue={p.oldPrice} key={`o-${p.oldPrice}`} onBlur={(e) => save(p.slug, { oldPrice: Number(e.target.value) || 0 })} /></div>
              <div><label className={labelCls}>المخزون</label><input type="number" className={inputCls} defaultValue={p.stock} key={`st-${p.stock}`} onBlur={(e) => save(p.slug, { stock: Number(e.target.value) || 0 })} /></div>
              <div><label className={labelCls}>عدد الصفحات</label><input type="number" className={inputCls} defaultValue={p.pages} key={`pg-${p.pages}`} onBlur={(e) => save(p.slug, { pages: Number(e.target.value) || 0 })} /></div>
              <div className="sm:col-span-2"><label className={labelCls}>اسم المنتج</label><input className={inputCls} defaultValue={p.title} key={`t-${p.title}`} onBlur={(e) => save(p.slug, { title: e.target.value })} /></div>
              <div><label className={labelCls}>النوع</label>
                <select className={inputCls} value={p.type} onChange={(e) => save(p.slug, { type: e.target.value })}>
                  <option value="book">كتاب</option>
                  <option value="notes">ملزمة</option>
                </select>
              </div>
              <div><label className={labelCls}>المادة</label><input className={inputCls} defaultValue={p.subject} key={`sb-${p.subject}`} onBlur={(e) => save(p.slug, { subject: e.target.value })} /></div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => save(p.slug, { isActive: !p.isActive })} className={`rounded-xl border-2 border-[#0B0E14] px-4 py-2.5 font-black transition hover:-translate-y-0.5 ${p.isActive ? "bg-white" : "bg-[#22ACE8] shadow-[2px_2px_0_#0B0E14]"}`}>
                {p.isActive ? "إخفاء من المتجر" : "إظهار في المتجر"}
              </button>
              <Link href="/store" className="rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-2.5 font-black transition hover:bg-[#E4F4FD]">معاينة المتجر</Link>
              <button onClick={() => remove(p.slug, p.title)} className="ms-auto flex items-center gap-1.5 rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-2.5 font-black text-[#0B7BC4] transition hover:bg-[#FFD9D0]">
                <Trash2 className="h-4.5 w-4.5" /> مسح المنتج
              </button>
            </div>
          </article>
        ))}
        {!products.length && (
          <div className="rounded-[24px] border-2 border-dashed border-[#0B0E14]/40 bg-white/70 px-6 py-16 text-center">
            <BookOpenCheck className="mx-auto h-11 w-11 text-[#0B0E14]/35" />
            <h3 className="mt-4 text-2xl font-black">مفيش منتجات</h3>
            <p className="mt-2 font-bold text-[#0B0E14]/60">اضغط «منتج جديد» عشان تضيف أول منتج.</p>
          </div>
        )}
      </div>
      <p className="mt-4 flex items-center gap-2 font-bold text-[#0B0E14]/50"><Inbox className="h-4.5 w-4.5" /> رقم استلام التحويلات: <span dir="ltr" className="font-mono">{brand.paymentPhoneDisplay}</span> — التوصيل داخل {GOVERNORATE} فقط.</p>
    </div>
  );
}
