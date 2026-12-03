"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Btn, Card, Empty, Field, Tabs, inputCls } from "./ui";

type Pkg = { id: number; title: string };
type Slot = { id: number; packageId: number; day: string; time: string };
type Session = { id: number; date: string; meetLink: string; slotId: number; day: string; time: string; pkgTitle: string };
type Student = { id: number; name: string; kind: string; present: boolean | null };
type MyStudent = { id: number; name: string; grade: string | null; track: string | null; guardianPhone: string | null };
type Report = { id: number; month: string; interaction: number; homework: number; exam: number; notes: string; studentName: string; studentId: number };

export default function TeacherDash({
  packages,
  slots,
  sessions,
  sessionStudents,
  students,
  reports,
}: {
  packages: Pkg[];
  slots: Slot[];
  sessions: Session[];
  sessionStudents: Record<number, Student[]>;
  students: MyStudent[];
  reports: Report[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState("sessions");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [editMeet, setEditMeet] = useState<Session | null>(null);
  const [uploadPkg, setUploadPkg] = useState<number>(packages[0]?.id ?? 0);

  async function act(body: Record<string, unknown>) {
    setBusy(JSON.stringify(body).slice(0, 40));
    setErr("");
    const res = await fetch("/api/teacher", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json();
    setBusy("");
    if (!res.ok) setErr(json.error ?? "حصل خطأ");
    else router.refresh();
  }

  async function upload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy("upload");
    setErr("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/teacher", { method: "PUT", body: fd });
    const json = await res.json();
    setBusy("");
    if (!res.ok) setErr(json.error ?? "حصل خطأ");
    else router.refresh();
  }

  function waLink(phone: string | null, name: string, r?: Report) {
    const num = (phone ?? "").replace(/^0/, "20");
    const summary = r
      ? `تقرير ${name} شهر ${r.month}: تفاعل ${r.interaction}/100، واجب ${r.homework}/100، اختبار ${r.exam}/100. ${r.notes}`
      : `السلام عليكم، رسالة من منصة يلا برمجه بخصوص الطالب ${name}`;
    return `https://wa.me/${num}?text=${encodeURIComponent(summary)}`;
  }

  return (
    <div>
      <Tabs
        tabs={[
          { key: "sessions", label: "حصصي وحضور الطلاب" },
          { key: "reports", label: "التقارير" },
          { key: "files", label: "ملفات الباقات" },
        ]}
        active={tab}
        onChange={setTab}
      />
      {err && <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm font-black text-red-500">{err}</p>}

      {tab === "sessions" && (
        <div className="mt-6 space-y-6">
          <Card>
            <h2 className="font-black text-ink">ضيف حصة جديدة</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                act({ action: "session_create", slotId: Number(fd.get("slotId")), date: fd.get("date"), meetLink: fd.get("meetLink") });
              }}
              className="mt-3 grid gap-3 sm:grid-cols-4"
            >
              <Field label="المعاد">
                <select name="slotId" className={inputCls}>
                  {slots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {packages.find((p) => p.id === s.packageId)?.title} — {s.day} {s.time}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="التاريخ">
                <input name="date" type="date" required className={inputCls} />
              </Field>
              <Field label="لينك Google Meet">
                <input name="meetLink" dir="ltr" placeholder="https://meet.google.com/..." className={inputCls} />
              </Field>
              <div className="flex items-end">
                <Btn type="submit" disabled={!!busy} className="w-full">ضيف الحصة</Btn>
              </div>
            </form>
          </Card>

          {sessions.length === 0 ? (
            <Empty text="مفيش حصص متضافة لسه — ضيف أول حصة من الفورم اللي فوق." />
          ) : (
            sessions.map((s) => (
              <Card key={s.id}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-black text-ink">{s.pkgTitle}</h3>
                    <p className="text-sm text-mut">{s.day} {s.time} — <span dir="ltr">{s.date}</span></p>
                  </div>
                  <div className="flex gap-2">
                    {s.meetLink ? (
                      <a href={s.meetLink} target="_blank" rel="noopener noreferrer" className="rounded-xl border-2 border-brand/50 px-4 py-2 text-sm font-black text-branddeep hover:bg-brand/10">
                        لينك الحصة
                      </a>
                    ) : (
                      <Badge tone="warn">مفيش لينك</Badge>
                    )}
                    <Btn variant="ghost" onClick={() => setEditMeet(s)}>تعديل اللينك/التاريخ</Btn>
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  {(sessionStudents[s.id] ?? []).length === 0 && <p className="text-sm text-mut">لسه مفيش طلاب في المعاد ده.</p>}
                  {(sessionStudents[s.id] ?? []).map((st) => (
                    <div key={st.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-panel2 px-4 py-2.5">
                      <span className="font-bold text-ink">
                        {st.name} <Badge tone="mut">{st.kind}</Badge>
                      </span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => act({ action: "attendance_set", sessionId: s.id, studentId: st.id, present: true })}
                          className={`rounded-lg px-4 py-1.5 text-sm font-black transition ${st.present === true ? "bg-green-500 text-white" : "border-2 border-line text-mut hover:border-green-500 hover:text-green-500"}`}
                        >
                          حاضر
                        </button>
                        <button
                          onClick={() => act({ action: "attendance_set", sessionId: s.id, studentId: st.id, present: false })}
                          className={`rounded-lg px-4 py-1.5 text-sm font-black transition ${st.present === false ? "bg-red-500 text-white" : "border-2 border-line text-mut hover:border-red-500 hover:text-red-500"}`}
                        >
                          غايب
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === "reports" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <Card>
            <h2 className="font-black text-ink">اكتب / عدّل تقرير شهري</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                act({
                  action: "report_upsert",
                  studentId: Number(fd.get("studentId")),
                  month: fd.get("month"),
                  interaction: Number(fd.get("interaction")),
                  homework: Number(fd.get("homework")),
                  exam: Number(fd.get("exam")),
                  notes: fd.get("notes"),
                });
              }}
              className="mt-3 space-y-3"
            >
              <Field label="الطالب">
                <select name="studentId" className={inputCls}>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>{s.name} — {s.grade}</option>
                  ))}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="الشهر (YYYY-MM)">
                  <input name="month" defaultValue={new Date().toISOString().slice(0, 7)} className={inputCls} dir="ltr" />
                </Field>
                <Field label="التفاعل /100">
                  <input name="interaction" type="number" min={0} max={100} defaultValue={80} className={inputCls} />
                </Field>
                <Field label="الواجب /100">
                  <input name="homework" type="number" min={0} max={100} defaultValue={80} className={inputCls} />
                </Field>
                <Field label="الاختبار /100">
                  <input name="exam" type="number" min={0} max={100} defaultValue={80} className={inputCls} />
                </Field>
              </div>
              <Field label="ملاحظاتك">
                <textarea name="notes" rows={3} className={inputCls} />
              </Field>
              <Btn type="submit" disabled={!!busy}>احفظ التقرير</Btn>
            </form>
          </Card>
          <div className="space-y-3">
            {reports.length === 0 ? (
              <Empty text="لسه مفيش تقارير مكتوبة." />
            ) : (
              reports.map((r) => (
                <Card key={r.id}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-black text-ink">{r.studentName} — <span dir="ltr">{r.month}</span></h3>
                    <a
                      href={waLink(students.find((s) => s.id === r.studentId)?.guardianPhone ?? null, r.studentName, r)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl bg-green-500 px-4 py-2 text-sm font-black text-white transition hover:brightness-110"
                    >
                      ابعت على واتساب
                    </a>
                  </div>
                  <p className="mt-2 text-sm text-mut">
                    تفاعل {r.interaction} • واجب {r.homework} • اختبار {r.exam}
                  </p>
                  {r.notes && <p className="mt-2 text-sm text-mut">{r.notes}</p>}
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "files" && (
        <Card className="mt-6 max-w-lg">
          <h2 className="font-black text-ink">ارفع ملف PDF لباقاتك</h2>
          <p className="mt-1 text-xs text-mut">الملف بيظهر للمشتركين المقبولين في الباقة بس، بروابط موقعة مؤقتة.</p>
          <form onSubmit={upload} className="mt-4 space-y-3">
            <Field label="الباقة">
              <select name="packageId" value={uploadPkg} onChange={(e) => setUploadPkg(Number(e.target.value))} className={inputCls}>
                {packages.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </Field>
            <Field label="الملف (PDF)">
              <input name="file" type="file" accept="application/pdf" required className={inputCls} />
            </Field>
            <Btn type="submit" disabled={busy === "upload"}>{busy === "upload" ? "بيرفع..." : "ارفع الملف"}</Btn>
          </form>
        </Card>
      )}

      {editMeet && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm" onClick={() => setEditMeet(null)}>
          <Card className="w-full max-w-md">
            <div onClick={(e) => e.stopPropagation()}>
              <h3 className="font-black text-ink">تعديل حصة #{editMeet.id}</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  setEditMeet(null);
                  act({ action: "session_update", id: editMeet.id, date: fd.get("date"), meetLink: fd.get("meetLink") });
                }}
                className="mt-4 space-y-3"
              >
                <Field label="التاريخ">
                  <input name="date" type="date" defaultValue={editMeet.date} className={inputCls} />
                </Field>
                <Field label="لينك Meet">
                  <input name="meetLink" dir="ltr" defaultValue={editMeet.meetLink} className={inputCls} />
                </Field>
                <Btn type="submit" className="w-full">احفظ</Btn>
              </form>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
