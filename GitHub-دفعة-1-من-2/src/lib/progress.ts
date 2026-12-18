import type { Course } from "./courses";

export type LessonItem = {
  number: number;
  moduleIndex: number;
  moduleTitle: string;
  moduleDescription: string;
  title: string;
};

export type ModuleProgress = {
  moduleIndex: number;
  title: string;
  description: string;
  total: number;
  completed: number;
  remaining: number;
  percentage: number;
  currentLesson: number | null;
};

export type ProgressSummary = {
  totalLessons: number;
  completedLessons: number;
  remainingLessons: number;
  percentage: number;
  currentLesson: number | null;
  nextLesson: number | null;
  lastCompletedLesson: number | null;
  modules: ModuleProgress[];
};

/** Expand a course curriculum into individual numbered lessons. */
export function expandCourseLessons(course: Course): LessonItem[] {
  const lessons: LessonItem[] = [];
  let number = 1;

  course.curriculum.forEach((module, moduleIndex) => {
    for (let i = 0; i < module.lessons; i += 1) {
      lessons.push({
        number,
        moduleIndex,
        moduleTitle: module.title,
        moduleDescription: module.desc,
        title: `الحصة ${number} — ${module.title}`,
      });
      number += 1;
    }
  });

  return lessons;
}

export function summarizeCourseProgress(course: Course, completedNumbers: Iterable<number>): ProgressSummary {
  const lessons = expandCourseLessons(course);
  const completed = new Set(completedNumbers);
  const totalLessons = lessons.length;
  const completedLessons = lessons.filter((lesson) => completed.has(lesson.number)).length;
  const remainingLessons = totalLessons - completedLessons;
  const percentage = totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const currentLesson = lessons.find((lesson) => !completed.has(lesson.number))?.number ?? null;
  const completedSorted = [...completed].filter((n) => n >= 1 && n <= totalLessons).sort((a, b) => a - b);

  const modules = course.curriculum.map((module, moduleIndex) => {
    const moduleLessons = lessons.filter((lesson) => lesson.moduleIndex === moduleIndex);
    const moduleCompleted = moduleLessons.filter((lesson) => completed.has(lesson.number)).length;
    const moduleTotal = moduleLessons.length;
    return {
      moduleIndex,
      title: module.title,
      description: module.desc,
      total: moduleTotal,
      completed: moduleCompleted,
      remaining: moduleTotal - moduleCompleted,
      percentage: moduleTotal ? Math.round((moduleCompleted / moduleTotal) * 100) : 0,
      currentLesson: moduleLessons.find((lesson) => !completed.has(lesson.number))?.number ?? null,
    };
  });

  return {
    totalLessons,
    completedLessons,
    remainingLessons,
    percentage,
    currentLesson,
    nextLesson: currentLesson,
    lastCompletedLesson: completedSorted.length ? completedSorted[completedSorted.length - 1] : null,
    modules,
  };
}
