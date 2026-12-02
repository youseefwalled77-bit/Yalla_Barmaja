import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { settings, teachers, users } from "@/db/schema";
import { teacherPhoto } from "@/lib/assets";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Logo from "@/components/Logo";
import CodeWindow from "@/components/CodeWindow";
import { Btn, Card, Code } from "@/components/ui";
import { supportWa } from "@/lib/site";

export const revalidate = 60;

const STEPS = [
  ["١", "سجّل حسابك", "اسمك وصفك وشعبتك ورقم ولي أمرك — دقيقة وخلاص."],
  ["٢", "اختار الباقة والمعاد", "الباقات اللي على قد صفك بس، والأماكن الفاضية قدامك."],
  ["٣", "احضر الحصة المجانية", "لايف على Google Meet تجربه قبل ما تدفع جنيه."],
  ["٤", "اشترك واطمن", "بعد الحضور بيظهر زرار الاشتراك — والتقرير يوصل ولي الأمر."],
];

const FEATURES: [string, string, React.ReactNode][] = [
  [
    "لايف على Google Meet",
    "مش فيديوهات محفوظة — حصة حقيقية بتسأل فيها وترد وتتفاعل مع مدرسك وزمايلك.",
    <svg key="v" viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true"><rect x="2.5" y="6" width="13" height="12" rx="3" stroke="currentColor" strokeWidth="2"/><path d="M15.5 11l6-3v8l-6-3z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/></svg>,
  ],
  [
    "تقرير لولي الأمر",
    "حضور وغياب، تفاعل، واجب، اختبار وملاحظات المدرس — وملخص شهري تقدر تطبعه.",
    <svg key="r" viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true"><path d="M6 2.5h9l4 4V21a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/><path d="M9 12h7M9 16h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>,
  ],
  [
    "ملفات PDF لكل باقة",
    "ملزمات وتمارين بتترفع على المنصة وتنزلها براحتك من صفحة ملفاتي.",
    <svg key="f" viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true"><path d="M12 3v12m0 0 4-4m-4 4-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M4 17v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>,
  ],
];

export default async function Home() {
  const teachersRows = await db
    .select({ id: teachers.id, title: teachers.title, bio: teachers.bio, name: users.name })
    .from(teachers)
    .innerJoin(users, eq(teachers.userId, users.id))
    .orderBy(asc(teachers.sortOrder))
    .limit(3);
  const [wa] = await db.select().from(settings).where(eq(settings.key, "whatsapp")).limit(1);
  const whatsapp = supportWa(wa?.value);
  const photo = teacherPhoto();
  const lead = teachersRows[0];



  return (
    <>
      <Navbar />
      <main>
        {/* Hero */}
        <section className="grid-bg relative overflow-hidden">
          <div className="pointer-events-none absolute -top-32 left-1/3 h-80 w-80 rounded-full bg-brand/15 blur-3xl" />
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 md:grid-cols-2 md:py-24">
            <div>
              <div className="mb-6 inline-flex items-center gap-3 rounded-2xl border border-line bg-panel p-2.5 pe-5 glow">
                <Logo size={56} />
                <span className="text-sm font-black text-mut">
                  برمجة وذكاء اصطناعي <Code>{"</>"}</Code> لطلاب مصر
                </span>
              </div>
              <h1 className="text-4xl font-black leading-snug sm:text-6xl">
                ابنك يتعلم البرمجة <span className="text-branddeep">وهو مبسوط</span>
              </h1>
              <p className="mt-4 max-w-lg text-lg leading-relaxed text-mut">
                حصص لايف على Google Meet من رابعة ابتدائي لثانية ثانوي — عربي ولغات —
                ومتابعة حقيقية وتقرير دوري يوصلك أنت يا ولي الأمر.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/register">
                  <Btn className="px-8 py-4 text-lg">إنشاء حساب</Btn>
                </Link>
                <Link href="/register">
                  <Btn variant="ghost" className="px-8 py-4 text-lg">احجز حصتك المجانية</Btn>
                </Link>
              </div>
              <p className="mt-4 text-sm text-mut">
                عندك حساب؟{" "}
                <Link href="/login" className="font-black text-branddeep underline-offset-4 hover:underline">
                  سجّل دخول
                </Link>
              </p>
            </div>
            <div className="float-slow">
              <CodeWindow />
            </div>
          </div>
        </section>

        {/* خطوات */}
        <section className="border-y border-line bg-panel/60 py-16">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-center text-3xl font-black sm:text-4xl">المنصة شغالة إزاي؟</h2>
            <p className="mx-auto mt-3 max-w-xl text-center text-mut">أربع خطوات بسيطة — أي طفل يعرف يمشي فيها لوحده.</p>
            <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(([n, t, d], i) => (
                <div key={n} className="relative">
                  {i < STEPS.length - 1 && (
                    <span className="absolute -left-4 top-5 hidden h-0.5 w-8 bg-brand/30 lg:block" aria-hidden="true" />
                  )}
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand font-black text-onbrand shadow-md shadow-brand/30">
                    {n}
                  </span>
                  <h3 className="mt-4 font-black text-ink">{t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-mut">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* مميزات */}
        <section className="mx-auto max-w-6xl px-4 py-16">
          <div className="grid gap-4 md:grid-cols-3">
            {FEATURES.map(([t, d, icon]) => (
              <Card key={t} className="card-hover">
                <span className="inline-flex rounded-xl border border-brand/30 bg-brand/10 p-3 text-branddeep">{icon}</span>
                <h3 className="mt-4 text-lg font-black text-ink">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mut">{d}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* المدرس */}
        <section className="border-y border-line bg-panel/60 py-16">
          <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 md:grid-cols-[auto_1fr]">
            <div className="relative mx-auto">
              <span className="absolute inset-0 -m-3 rounded-full border-2 border-brand/30" aria-hidden="true" />
              <span className="absolute inset-0 -m-6 rounded-full border border-brand/15" aria-hidden="true" />
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photo}
                  alt={lead?.name ?? "مدرس المنصة"}
                  width={220}
                  height={220}
                  className="h-52 w-52 rounded-full object-cover ring-4 ring-brand/40"
                />
              ) : (
                <span className="flex h-52 w-52 items-center justify-center rounded-full bg-panel2 text-6xl font-black text-branddeep ring-4 ring-brand/40">
                  {lead?.name?.charAt(0) ?? "ي"}
                </span>
              )}
            </div>
            <div>
              <p className="font-mono text-sm font-bold text-branddeep" dir="ltr">// MEET_YOUR_TEACHER</p>
              <h2 className="mt-2 text-3xl font-black sm:text-4xl">{lead?.name ?? "مدرس المنصة"}</h2>
              <p className="mt-2 font-bold text-branddeep">{lead?.title ?? "مدرس برمجة وذكاء اصطناعي"}</p>
              <p className="mt-4 max-w-xl leading-relaxed text-mut">
                حصص لايف تفاعلية بالعربي واللغات، مش شرح وخلاص — بنبرمج مع بعض خطوة بخطوة،
                وكل طالب ليه متابعة وتقرير واضح لولي أمره.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {["برمجة", "ذكاء اصطناعي", "عربي", "لغات", "حصص لايف"].map((b) => (
                  <span key={b} className="rounded-full border border-brand/40 bg-brand/10 px-4 py-1.5 text-xs font-black text-branddeep">
                    {b}
                  </span>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/teacher">
                  <Btn variant="ghost">اعرف أكتر عن المدرسين</Btn>
                </Link>
                <a
                  href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("السلام عليكم، عايز أحجز حصة مجانية")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Btn>احجز حصة مجانية</Btn>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* كتب + كورسات */}
        <section className="mx-auto grid max-w-6xl gap-4 px-4 py-16 md:grid-cols-2">
          <Card className="card-hover">
            <h3 className="text-2xl font-black text-ink">متجر الكتب</h3>
            <p className="mt-2 text-mut">ملزمات وكتب مطبوعة لكل صف وشعبة — تطلبها وتوصلك لحد البيت، والدفع عند الاستلام.</p>
            <Link href="/books" className="mt-5 inline-block">
              <Btn variant="ghost">تفرّج على الكتب</Btn>
            </Link>
          </Card>
          <Card className="card-hover">
            <h3 className="text-2xl font-black text-ink">الكورسات المسجلة <Code>{"{ }"}</Code></h3>
            <p className="mt-2 text-mut">كورسات مسجلة خطوة بخطوة هتنزل قريبًا — حاليًا كل التركيز على الحصص اللايف.</p>
            <Link href="/courses" className="mt-5 inline-block">
              <Btn variant="ghost">قريبًا</Btn>
            </Link>
          </Card>
        </section>

        {/* CTA */}
        <section className="border-t border-line bg-panel/60 py-16 text-center">
          <div className="mx-auto max-w-2xl px-4">
            <h2 className="text-3xl font-black sm:text-4xl">يلا نبدأ؟ أول حصة علينا</h2>
            <p className="mt-3 text-mut">سجّل دلوقتي واحجز معادك — المكان بيتمسك أول ما تحجز.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/register">
                <Btn className="px-8 py-4 text-lg">إنشاء حساب مجاني</Btn>
              </Link>
              <a
                href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("السلام عليكم، عندي سؤال")}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Btn variant="ghost" className="px-8 py-4 text-lg">اسألنا على واتساب</Btn>
              </a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
