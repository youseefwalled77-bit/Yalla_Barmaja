"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Loader2, Star, Trash2, Check, X } from "lucide-react";

type Project = {
  id: number; studentId: number; title: string; kind: string; description: string; url: string;
  approved: boolean; featured: boolean; createdAt: string; authorName: string; authorPhone: string;
};

export default function ProjectsAdmin({ pin }: { pin: string }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<number | null>(null);
  const [digest, setDigest] = useState<Record<number, { message: string; whatsappUrl: string }>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/projects", { headers: { "x-admin-pin": pin }, cache: "no-store" });
      const data = await response.json();
      setProjects(data.projects || []);
    } catch {} finally { setLoading(false); }
  }, [pin]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function patch(project: Project, body: Record<string, unknown>) {
    setBusy(project.id);
    try {
      const response = await fetch("/api/admin/projects", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-admin-pin": pin },
        body: JSON.stringify({ id: project.id, ...body }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "حصلت مشكلة");
      setProjects((all) => all.map((p) => (p.id === project.id ? data.project : p)));
    } catch (e) {
      alert(e instanceof Error ? e.message : "حصلت مشكلة");
    } finally { setBusy(null); }
  }

  async function remove(project: Project) {
    if (!confirm(`مسح مشروع «${project.title}» نهائياً؟`)) return;
    setProjects((all) => all.filter((p) => p.id !== project.id));
    await fetch("/api/admin/projects", {
      method: "DELETE",
      headers: { "Content-Type": "application/json", "x-admin-pin": pin },
      body: JSON.stringify({ id: project.id }),
    });
  }

  async function weeklyDigest(project: Project) {
    try {
      const response = await fetch(`/api/admin/digest?studentId=${project.studentId}`, { headers: { "x-admin-pin": pin }, cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تعذّر إنشاء التقرير");
      setDigest((d) => ({ ...d, [project.id]: { message: data.message, whatsappUrl: data.whatsappUrl } }));
    } catch (e) {
      alert(e instanceof Error ? e.message : "تعذّر إنشاء التقرير");
    }
  }

  if (loading) return <div className="grid place-items-center py-20"><Loader2 className="h-9 w-9 animate-spin" /></div>;
  if (!projects.length) {
    return <div className="mt-6 rounded-[24px] border-2 border-dashed border-[#0B0E14]/40 bg-white/70 px-6 py-16 text-center">
      <h3 className="text-2xl font-black">لسه مفيش مشاريع مقدّمة</h3>
      <p className="mt-2 font-bold text-[#0B0E14]/60">مشاريع الطلاب هتظهر هنا للمراجعة قبل ما تظهر في المعرض.</p>
    </div>;
  }

  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-2">
      {projects.map((p) => (
        <article key={p.id} className="rounded-[22px] border-2 border-[#0B0E14] bg-white p-6 shadow-[4px_4px_0_#0B0E14]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-xl font-black">{p.title}</h3>
              <p className="font-bold text-[#0B0E14]/55">{p.authorName} · {p.kind} · {new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" }).format(new Date(p.createdAt))}</p>
            </div>
            <div className="flex gap-1.5">
              <span className={`rounded-full border-2 border-[#0B0E14] px-3 py-1 text-[12px] font-black ${p.approved ? "bg-[#D9F0FC]" : "bg-[#FFF0C4]"}`}>{p.approved ? "معتمد" : "قيد المراجعة"}</span>
              {p.featured && <span className="rounded-full border-2 border-[#0B0E14] bg-[#FFD166] px-3 py-1 text-[12px] font-black">⭐ مميز</span>}
            </div>
          </div>
          {p.description && <p className="mt-3 font-semibold leading-7 text-[#0B0E14]/70">{p.description}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-3 font-bold">
            <span dir="ltr" className="font-mono text-[13px]">{p.authorPhone}</span>
            {p.url && <a href={p.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 font-black text-[#0B7BC4] underline">افتح المشروع <ExternalLink className="h-4 w-4" /></a>}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={() => patch(p, { approved: !p.approved })} disabled={busy === p.id} className={`flex items-center gap-1.5 rounded-xl border-2 border-[#0B0E14] px-4 py-2.5 font-black shadow-[2px_2px_0_#0B0E14] disabled:opacity-50 ${p.approved ? "bg-white" : "bg-[#22ACE8]"}`}>
              {p.approved ? <X className="h-4 w-4" /> : <Check className="h-4 w-4" />} {p.approved ? "إلغاء الاعتماد" : "اعتماد المشروع"}
            </button>
            <button onClick={() => patch(p, { featured: !p.featured })} disabled={busy === p.id} className="flex items-center gap-1.5 rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-2.5 font-black disabled:opacity-50">
              <Star className="h-4 w-4" /> {p.featured ? "إزالة التمييز" : "جعله مميزاً"}
            </button>
            <button onClick={() => weeklyDigest(p)} className="rounded-xl border-2 border-[#0B0E14] bg-[#E4F4FD] px-4 py-2.5 font-black">تقرير ولي الأمر</button>
            <button onClick={() => remove(p)} className="ms-auto grid h-10 w-10 place-items-center rounded-xl border-2 border-[#0B0E14] bg-white text-[#0B7BC4] hover:bg-[#FFE1E3]" aria-label="مسح المشروع"><Trash2 className="h-4.5 w-4.5" /></button>
          </div>
          {digest[p.id] && (
            <div className="mt-4 rounded-2xl border-2 border-[#0B0E14]/15 bg-[#F5FAFF] p-4">
              <pre className="whitespace-pre-wrap font-sans text-[13px] font-bold leading-7">{digest[p.id].message}</pre>
              <a href={digest[p.id].whatsappUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-4 py-2 font-black">إرسال واتساب</a>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
