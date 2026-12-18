import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { courseBySlug } from "@/db/catalogue";
import CourseDetail from "@/components/CourseDetail";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = await courseBySlug(slug, true);
  if (!c) return { title: "الكورس مش موجود | يلا برمجة" };
  return {
    title: `${c.title} (${c.ageLabel}) | يلا برمجة`,
    description: `${c.tagline}. ${c.sessions} حصة مباشرة بالعربي على ${c.weeks} أسابيع، والحصة التجريبية الأولى مجانية.`,
    openGraph: { title: `${c.title} | يلا برمجة`, description: c.tagline, locale: "ar_EG" },
  };
}

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = await courseBySlug(slug, true);
  if (!course) notFound();
  return <CourseDetail course={course} />;
}
