"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Badge, Btn, Card, Empty, ErrorBox, Field, Loading, inputCls } from "@/components/ui";
import { GOVERNORATES, GRADES, TRACKS } from "@/lib/validate";

type Book = { id: number; title: string; description: string; grade: string; track: string; price: number; stock: number; cover: string | null };
type CartLine = { book: Book; qty: number };

export default function BooksPage() {
  const { user } = useAuth();
  const [books, setBooks] = useState<Book[] | null>(null);
  const [error, setError] = useState("");
  const [grade, setGrade] = useState("الكل");
  const [track, setTrack] = useState("الكل");
  const [detail, setDetail] = useState<Book | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    fetch("/api/books")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("fetch"))))
      .then((j) => setBooks(j.books))
      .catch(() => setError("مش قادرين نجيب الكتب دلوقتي — جرب تاني بعد شوية."));
  }, []);

  const shown = useMemo(
    () =>
      (books ?? []).filter(
        (b) => (grade === "الكل" || b.grade === grade) && (track === "الكل" || b.track === track),
      ),
    [books, grade, track],
  );

  const total = cart.reduce((s, l) => s + l.book.price * l.qty, 0);

  function add(b: Book, qty = 1) {
    setCart((c) => {
      const found = c.find((l) => l.book.id === b.id);
      if (found) return c.map((l) => (l.book.id === b.id ? { ...l, qty: Math.min(l.qty + qty, b.stock) } : l));
      return [...c, { book: b, qty: Math.min(qty, b.stock) }];
    });
    setCartOpen(true);
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black sm:text-4xl">متجر الكتب</h1>
            <p className="mt-2 text-mut">ملزمات وكتب لكل صف وشعبة — الدفع عند الاستلام.</p>
          </div>
          <button
            onClick={() => setCartOpen(true)}
            className="relative rounded-xl bg-brand px-5 py-3 font-black text-onbrand transition hover:bg-branddeep"
          >
            السلة
            {cart.length > 0 && (
              <span className="absolute -top-2 -left-2 flex h-6 w-6 items-center justify-center rounded-full bg-ink font-mono text-xs text-bg">
                {cart.reduce((s, l) => s + l.qty, 0)}
              </span>
            )}
          </button>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <select value={grade} onChange={(e) => setGrade(e.target.value)} className={`${inputCls} w-auto`} aria-label="فلتر الصف">
            <option value="الكل">كل الصفوف</option>
            {GRADES.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <select value={track} onChange={(e) => setTrack(e.target.value)} className={`${inputCls} w-auto`} aria-label="فلتر الشعبة">
            <option value="الكل">عربي ولغات</option>
            {TRACKS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div className="mt-8">
          {error ? (
            <ErrorBox text={error} />
          ) : books === null ? (
            <Loading />
          ) : shown.length === 0 ? (
            <Empty text="مفيش كتب على الفلتر ده دلوقتي — جرب صف أو شعبة تانية." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((b) => (
                <Card key={b.id} className="flex flex-col">
                  {b.cover && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.cover} alt={`غلاف ${b.title}`} loading="lazy" className="mb-4 aspect-[3/4] w-full rounded-xl border border-line object-cover object-top" />
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-black text-ink">{b.title}</h2>
                    <Badge tone="mut">{b.track}</Badge>
                  </div>
                  <p className="mt-1 text-xs font-bold text-mut">{b.grade}</p>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-mut">{b.description}</p>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="font-mono text-xl font-black text-branddeep">{b.price} ج.م</span>
                    {b.stock > 0 ? (
                      <div className="flex gap-2">
                        <button onClick={() => setDetail(b)} className="rounded-xl border-2 border-line px-3 py-2 text-sm font-black text-mut hover:border-brand hover:text-branddeep">
                          تفاصيل
                        </button>
                        <button onClick={() => add(b)} className="rounded-xl bg-brand px-4 py-2 text-sm font-black text-onbrand hover:bg-branddeep">
                          ضيف للسلة
                        </button>
                      </div>
                    ) : (
                      <Badge tone="bad">خلصت الكمية</Badge>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>

      {detail && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm" onClick={() => setDetail(null)}>
          <Card className="w-full max-w-lg" >
            <div onClick={(e) => e.stopPropagation()}>
              {detail.cover && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={detail.cover} alt={`غلاف ${detail.title}`} className="mb-4 max-h-72 w-full rounded-xl border border-line object-contain" />
              )}
              <h2 className="text-2xl font-black text-ink">{detail.title}</h2>
              <p className="mt-1 text-sm font-bold text-mut">{detail.grade} — شعبة {detail.track}</p>
              <p className="mt-4 leading-relaxed text-mut">{detail.description}</p>
              <p className="mt-4 font-mono text-2xl font-black text-branddeep">{detail.price} ج.م</p>
              <p className="mt-1 text-xs text-mut">المتاح: {detail.stock} نسخة</p>
              <div className="mt-6 flex gap-3">
                <Btn onClick={() => { add(detail); setDetail(null); }}>ضيف للسلة</Btn>
                <Btn variant="ghost" onClick={() => setDetail(null)}>اقفل</Btn>
              </div>
            </div>
          </Card>
        </div>
      )}

      {cartOpen && (
        <CartDrawer
          cart={cart}
          total={total}
          setCart={setCart}
          close={() => setCartOpen(false)}
          defaultName={user?.name ?? ""}
          defaultPhone={user?.studentPhone ?? user?.guardianPhone ?? ""}
        />
      )}
      <Footer />
    </>
  );
}

function CartDrawer({
  cart,
  total,
  setCart,
  close,
  defaultName,
  defaultPhone,
}: {
  cart: CartLine[];
  total: number;
  setCart: (fn: (c: CartLine[]) => CartLine[]) => void;
  close: () => void;
  defaultName: string;
  defaultPhone: string;
}) {
  const [stage, setStage] = useState<"cart" | "form" | "done">("cart");
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [orderId, setOrderId] = useState(0);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrs({});
    setBusy(true);
    const fd = new FormData(e.currentTarget);
    const payload = {
      name: String(fd.get("name") ?? ""),
      phone: String(fd.get("phone") ?? ""),
      address: String(fd.get("address") ?? ""),
      governorate: String(fd.get("governorate") ?? ""),
      items: cart.map((l) => ({ bookId: l.book.id, qty: l.qty })),
    };
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) {
      setErrs(json.errors ?? { form: json.error ?? "حصل خطأ" });
      return;
    }
    setOrderId(json.id);
    setCart(() => []);
    setStage("done");
  }

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-ink/40 backdrop-blur-sm" onClick={close}>
      <div className="h-full w-full max-w-md overflow-y-auto border-s border-line bg-bg p-5" onClick={(e) => e.stopPropagation()}>
        {stage === "cart" && (
          <>
            <h2 className="text-xl font-black text-ink">سلة الطلبات</h2>
            {cart.length === 0 ? (
              <div className="mt-6"><Empty text="السلة فاضية — ضيف كتاب الأول." /></div>
            ) : (
              <>
                <ul className="mt-4 space-y-3">
                  {cart.map((l) => (
                    <li key={l.book.id} className="rounded-xl border border-line bg-panel p-3">
                      <div className="flex justify-between gap-2">
                        <span className="font-black text-ink">{l.book.title}</span>
                        <button onClick={() => setCart((c) => c.filter((x) => x.book.id !== l.book.id))} className="text-xs font-black text-red-500">
                          شيل
                        </button>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <button onClick={() => setCart((c) => c.map((x) => (x.book.id === l.book.id ? { ...x, qty: Math.max(1, x.qty - 1) } : x)))} className="h-8 w-8 rounded-lg border-2 border-line font-black text-mut">-</button>
                          <span className="font-mono font-black">{l.qty}</span>
                          <button onClick={() => setCart((c) => c.map((x) => (x.book.id === l.book.id ? { ...x, qty: Math.min(l.book.stock, x.qty + 1) } : x)))} className="h-8 w-8 rounded-lg border-2 border-line font-black text-mut">+</button>
                        </div>
                        <span className="font-mono font-black text-branddeep">{l.book.price * l.qty} ج.م</span>
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-end font-mono text-lg font-black text-ink">الإجمالي: {total} ج.م</p>
                <Btn className="mt-4 w-full" onClick={() => setStage("form")}>كمّل الطلب</Btn>
              </>
            )}
          </>
        )}

        {stage === "form" && (
          <form onSubmit={submit} className="space-y-4">
            <h2 className="text-xl font-black text-ink">بيانات التوصيل</h2>
            <Field label="الاسم" error={errs.name}>
              <input name="name" defaultValue={defaultName} className={inputCls} />
            </Field>
            <Field label="رقم الموبايل" error={errs.phone}>
              <input name="phone" defaultValue={defaultPhone} dir="ltr" inputMode="tel" className={`${inputCls} text-end`} />
            </Field>
            <Field label="العنوان بالتفصيل" error={errs.address}>
              <textarea name="address" rows={2} className={inputCls} />
            </Field>
            <Field label="المحافظة" error={errs.governorate}>
              <select name="governorate" className={inputCls} defaultValue="">
                <option value="" disabled>اختار المحافظة</option>
                {GOVERNORATES.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </Field>
            {errs.form && <ErrorBox text={errs.form} />}
            <p className="rounded-xl bg-brand/10 p-3 text-sm font-bold text-branddeep">الدفع عند الاستلام</p>
            <Btn type="submit" disabled={busy} className="w-full">{busy ? "ثانية..." : `أكد الطلب (${total} ج.م)`}</Btn>
            <Btn variant="ghost" onClick={() => setStage("cart")} className="w-full">رجوع للسلة</Btn>
          </form>
        )}

        {stage === "done" && (
          <div className="mt-10 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand text-3xl font-black text-onbrand">تم</div>
            <h2 className="mt-4 text-2xl font-black text-ink">طلبك وصلنا!</h2>
            <p className="mt-2 text-sm leading-relaxed text-mut">
              رقم الطلب <span className="font-mono font-black text-branddeep">#{orderId}</span> — هنكلمك نأكد
              العنوان وهتدفع لما الكتاب يوصلك.
            </p>
            <Btn className="mt-6" onClick={close}>تمام</Btn>
          </div>
        )}
      </div>
    </div>
  );
}
