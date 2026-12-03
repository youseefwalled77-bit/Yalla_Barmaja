import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { settings, teachers, users } from "@/db/schema";
import { teacherPhoto } from "@/lib/assets";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Btn, Card, Empty } from "@/components/ui";
import { supportWa } from "@/lib/site";

export const revalidate = 60;

export default async function TeacherPage() {
  const rows = await db
    .select({ id: teachers.id, title: teachers.title, bio: teachers.bio, name: users.name })
    .from(teachers)
    .innerJoin(users, eq(teachers.userId, users.id))
    .orderBy(asc(teachers.sortOrder));
  const [wa] = await db.select().from(settings).where(eq(settings.key, "whatsapp")).limit(1);
  const photo = teacherPhoto();

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-14">
        <h1 className="text-center text-3xl font-black sm:text-5xl">مدرسين المنصة</h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-mut">
          فريق التدريس بيكبر — الجدول بيتحدث من لوحة الإدارة أول ما مدرس جديد ينضم.
        </p>

        {rows.length === 0 ? (
          <div className="mt-10">
            <Empty text="لسه مفيش مدرسين متضافين على المنصة." />
          </div>
        ) : (
          <div className="mt-12 space-y-10">
            {rows.map((t, i) => (
              <Card key={t.id} className={`grid items-center gap-8 md:grid-cols-[auto_1fr] ${i % 2 ? "md:[direction:ltr]" : ""}`}>
                <div className="relative mx-auto md:[direction:rtl]">
                  <span className="absolute inset-0 -m-3 rounded-full border-2 border-brand/30" aria-hidden="true" />
                  {photo && i === 0 ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo} alt={t.name} width={200} height={200} loading="lazy" className="h-48 w-48 rounded-full object-cover ring-4 ring-brand/40" />
                  ) : (
                    <span className="flex h-48 w-48 items-center justify-center rounded-full bg-panel2 text-5xl font-black text-branddeep ring-4 ring-brand/40">
                      {t.name.trim().charAt(0)}
                    </span>
                  )}
                </div>
                <div className="md:[direction:rtl]">
                  <h2 className="text-2xl font-black text-ink">{t.name}</h2>
                  <p className="mt-1 font-bold text-branddeep">{t.title}</p>
                  <p className="mt-3 max-w-xl leading-relaxed text-mut">
                    {t.bio || "حصص لايف تفاعلية في البرمجة والذكاء الاصطناعي — عربي ولغات، مع متابعة فردية لكل طالب وتقرير دوري لولي الأمر."}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {["برمجة", "ذكاء اصطناعي", "عربي", "لغات"].map((b) => (
                      <span key={b} className="rounded-full border border-brand/40 bg-brand/10 px-3 py-1 text-xs font-black text-branddeep">{b}</span>
                    ))}
                  </div>
                  <a
                    className="mt-5 inline-block"
                    href={`https://wa.me/${supportWa(wa?.value)}?text=${encodeURIComponent(`السلام عليكم مستر ${t.name}، عايز أسأل عن الحصص`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Btn variant="ghost">تواصل واتساب</Btn>
                  </a>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
