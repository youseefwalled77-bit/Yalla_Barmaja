"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, LoaderCircle, LockKeyhole, Printer, ReceiptText } from "lucide-react";
import { brand } from "@/lib/brand";
import { money } from "@/lib/courses";
import { paymentLabels, type PaymentStatus } from "@/lib/payment";
import { ThemeToggle } from "@/components/ThemeToggle";

type Invoice = {
  kind: "course" | "order";
  number: string;
  issuedAt: string;
  buyer: string;
  buyerPhone: string;
  city?: string;
  address?: string;
  items: { title: string; quantity: number; price: number }[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  bookingCode: string;
  bookingType?: string;
  paymentStatus: PaymentStatus;
  paymentRecipient: string;
  paymentSender: string;
  paymentNote: string;
  status: string;
};

const orderStatusLabels: Record<string, string> = {
  new: "جديد",
  contacted: "تم التواصل",
  confirmed: "مؤكّد",
  delivered: "تم التوصيل",
  cancelled: "ملغي",
};

export default function InvoiceView({ kind, id }: { kind: "enrollment" | "order"; id: string }) {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const headers: Record<string, string> = {};
        try {
          const pin = sessionStorage.getItem("yalla-admin");
          if (pin) headers["x-admin-pin"] = pin;
        } catch {}
        let query = "";
        try {
          const saved = JSON.parse(localStorage.getItem(kind === "order" ? "yalla-orders" : "yalla-bookings") || "[]");
          const match = saved.find((x: { id?: number }) => Number(x.id) === Number(id)) || saved[0];
          if (match?.code && match?.phone) query = `?code=${encodeURIComponent(match.code)}&phone=${encodeURIComponent(match.phone)}`;
        } catch {}
        const response = await fetch(`/api/invoices/${kind}/${id}${query}`, { headers, cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "تعذّر تحميل الفاتورة");
        if (active) setInvoice(data.invoice);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "حصلت مشكلة");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [kind, id]);

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#F5FAFF]">
        <div className="text-center">
          <LoaderCircle className="mx-auto h-10 w-10 animate-spin text-[#0B7BC4]" />
          <p className="mt-4 text-xl font-black">بنجهّز الفاتورة...</p>
        </div>
      </main>
    );
  }

  if (error || !invoice) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#F5FAFF] px-4">
        <div className="w-full max-w-md rounded-[24px] border-2 border-[#0B0E14] bg-white p-8 text-center shadow-[6px_6px_0_#0B0E14]">
          <LockKeyhole className="mx-auto h-11 w-11 text-[#0B7BC4]" />
          <h1 className="mt-4 text-2xl font-black">مش قادرين نعرض الفاتورة</h1>
          <p className="mt-2 font-semibold leading-7 text-[#0B0E14]/60">{error || "الفاتورة مش موجودة"}</p>
          <Link href="/account" className="mt-6 inline-flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-5 py-3 font-black shadow-[3px_3px_0_#0B0E14]">
            <ArrowRight className="h-4 w-4" /> رجوع لحسابي
          </Link>
        </div>
      </main>
    );
  }

  const pay = paymentLabels[invoice.paymentStatus] || paymentLabels.not_submitted;
  const issued = new Intl.DateTimeFormat("ar-EG", { dateStyle: "full", timeStyle: "short" }).format(new Date(invoice.issuedAt));

  return (
    <main className="min-h-screen bg-[#F5FAFF] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link href={invoice.kind === "order" ? "/store" : "/account"} className="flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-2.5 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
            <ArrowRight className="h-4 w-4" /> رجوع
          </Link>
          <button onClick={() => window.print()} className="flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-5 py-2.5 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
            <Printer className="h-5 w-5" /> اطبع الفاتورة
          </button>
        </div>

        <article className="invoice-card overflow-hidden rounded-[26px] border-2 border-[#0B0E14] bg-white shadow-[7px_7px_0_#0B0E14]">
          <header className="flex flex-wrap items-center justify-between gap-4 bg-[#0B0E14] px-7 py-6 text-[#F5FAFF]">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={brand.logo} alt="" className="h-14 w-14 rounded-full" />
              <div>
                <p className="text-2xl font-black">{brand.name}</p>
                <p className="font-mono text-[11px] font-bold tracking-[0.2em] text-[#7FD4F7]" dir="ltr">{brand.english}</p>
              </div>
            </div>
            <div className="text-end">
              <p className="flex items-center justify-end gap-2 font-black text-[#7FD4F7]"><ReceiptText className="h-5 w-5" /> فاتورة {invoice.kind === "order" ? "طلب متجر" : "اشتراك كورس"}</p>
              <p dir="ltr" className="mt-1 font-mono text-lg font-bold">{invoice.number}</p>
            </div>
          </header>

          <div className="px-7 py-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-[#F5FAFF] p-4">
                <p className="text-[13px] font-extrabold text-[#0B0E14]/50">العميل</p>
                <p className="mt-1 text-lg font-black">{invoice.buyer}</p>
                <p dir="ltr" className="text-start font-mono font-bold text-[#0B0E14]/60">{invoice.buyerPhone}</p>
                {invoice.kind === "order" && (
                  <p className="mt-1 font-bold leading-6 text-[#0B0E14]/60">التوصيل: {invoice.city} — {invoice.address}</p>
                )}
              </div>
              <div className="rounded-2xl bg-[#F5FAFF] p-4">
                <p className="text-[13px] font-extrabold text-[#0B0E14]/50">تفاصيل الفاتورة</p>
                <p className="mt-1 font-bold">التاريخ: {issued}</p>
                <p className="font-bold">كود {invoice.kind === "order" ? "الطلب" : "الحجز"}: <span dir="ltr" className="font-mono">{invoice.bookingCode}</span></p>
                <p className="font-bold">الحالة: {orderStatusLabels[invoice.status] || invoice.status}</p>
              </div>
            </div>

            <div className="mt-6 overflow-hidden rounded-2xl border-2 border-[#0B0E14]/10">
              <table className="w-full text-start">
                <thead>
                  <tr className="bg-[#E4F4FD] text-[14px] font-black">
                    <th className="px-4 py-3 text-start">البند</th>
                    <th className="px-4 py-3 text-center">الكمية</th>
                    <th className="px-4 py-3 text-center">السعر</th>
                    <th className="px-4 py-3 text-end">الإجمالي</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((item, i) => (
                    <tr key={i} className="border-t border-[#0B0E14]/8 font-bold">
                      <td className="px-4 py-3">{item.title}</td>
                      <td className="px-4 py-3 text-center font-mono">{item.quantity}</td>
                      <td className="px-4 py-3 text-center">{money(item.price)} ج.م</td>
                      <td className="px-4 py-3 text-end font-black">{money(item.price * item.quantity)} ج.م</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 space-y-2 font-bold">
              <p className="flex justify-between"><span className="text-[#0B0E14]/55">المجموع الفرعي</span><span>{money(invoice.subtotal)} ج.م</span></p>
              {invoice.deliveryFee > 0 && (
                <p className="flex justify-between"><span className="text-[#0B0E14]/55">التوصيل (جنوب سيناء)</span><span>{money(invoice.deliveryFee)} ج.م</span></p>
              )}
              <p className="flex justify-between border-t-2 border-dashed border-[#0B0E14]/15 pt-3 text-xl font-black">
                <span>الإجمالي المستحق</span><span className="text-[#0B7BC4]">{money(invoice.total)} ج.م</span>
              </p>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border-2 border-[#0B0E14]/10 p-4">
                <p className="text-[13px] font-extrabold text-[#0B0E14]/50">حالة الدفع</p>
                <p className="mt-1.5 inline-block rounded-full border-2 border-[#0B0E14] px-3 py-1 text-[13px] font-black" style={{ background: pay.color }}>{pay.label}</p>
                {invoice.paymentNote && <p className="mt-2 font-bold leading-6 text-[#0B0E14]/60">{invoice.paymentNote}</p>}
              </div>
              <div className="rounded-2xl border-2 border-[#0B0E14]/10 p-4">
                <p className="text-[13px] font-extrabold text-[#0B0E14]/50">بيانات التحويل</p>
                <p className="mt-1 font-bold">رقم الاستلام: <span dir="ltr" className="font-mono">{invoice.paymentRecipient}</span></p>
                <p className="font-bold">رقم المرسل: <span dir="ltr" className="font-mono">{invoice.paymentSender || "—"}</span></p>
              </div>
            </div>

            <p className="mt-6 border-t-2 border-dashed border-[#0B0E14]/12 pt-4 text-center text-[13px] font-bold text-[#0B0E14]/45">
              شكراً لثقتك في {brand.name}. احتفظ برقم الفاتورة ده لأي استفسار.
            </p>
          </div>
        </article>
      </div>
    </main>
  );
}
