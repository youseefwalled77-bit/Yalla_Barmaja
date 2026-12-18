import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { courseBySlug } from "@/db/catalogue";
import CourseProgress from "@/components/student/CourseProgress";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const course = await courseBySlug(slug);
  if (!course) return { title: "الكورس مش موجود | يلا برمجة", robots: { index: false, follow: false } };
  return {
    title: `تقدمي في ${course.title} | يلا برمجة`,
    description: `تابع تقدمك في كورس ${course.title}: الدروس المكتملة، الباقي، والدرس الحالي.`,
    robots: { index: false, follow: false },
  };
}

export default async function LearnCoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = await courseBySlug(slug);
  if (!course) notFound();
  return <CourseProgress course={course} />;
}
