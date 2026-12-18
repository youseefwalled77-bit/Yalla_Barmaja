"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ProjectsAdmin from "@/components/admin/ProjectsAdmin";
import {
  Banknote, Ban, BookOpenCheck, CalendarClock, CheckCheck, ChevronDown, Download, GraduationCap, Inbox,
  Loader2, LockKeyhole, LogOut, MessageCircle, Phone, PhoneCall, Plus, RefreshCw, Search, ShieldCheck,
  Trash2, UserRoundPlus, UsersRound,
} from "lucide-react";
import { money, type Course } from "@/lib/courses";
import { brand } from "@/lib/brand";
import { paymentLabels, type PaymentStatus } from "@/lib/payment";
import { Logo } from "@/components/chrome";
import { ThemeToggle } from "@/components/ThemeToggle";
import { OrdersAdmin, ProductsAdmin } from "@/components/admin/StoreAdmin";

type Enrollment = {
  id: number; code: string; studentName: string; guardianName: string; phone: string; email: string;
  age: number; courseSlug: string; courseTitle: string; bookingType: string; level: string;
  preferredDate: string; preferredTime: string; notes: string; price: number; status: string;
  paymentStatus: PaymentStatus; paymentRecipientNumber: string; paymentSenderNumber: string;
  paymentSubmittedAt: string | null; paymentReviewedAt: string | null; paymentNote: string;
  createdAt: string;
};
type Msg = { id: number; name: string; phone: string; message: string; isRead: string; createdAt: string };
type StudentRow = {
  id: number; fullName: string; studentPhone: string; parentPhone: string; age: number;
  status: string; bannedAt: string | null; banReason: string; createdAt: string;
  enrollmentsCount: number; confirmedCount: number;
};
type BlockedRow = { id: number; phone: string; reason: string; createdAt: string };
type AdminCourse = Course & { isActive: boolean; sortOrder: number };

const STATUSES = [
  { v: "new", t: "جديد", c: "#7FD4F7" },
  { v: "contacted", t: "تم التواصل", c: "#7ED3F7" },
  { v: "confirmed", t: "مؤكّد", c: "#22ACE8" },
  { v: "cancelled", t: "ملغي", c: "#4C7DFF" },
];
const st = (v: string) => STATUSES.find((s) => s.v === v) || STATUSES[0];

function waLink(phone: string, text: string) {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("0")) d = `20${d.slice(1)}`;
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;
}
const when = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso)) : "—";

const inputCls = "w-full rounded-xl border-2 border-[#0B0E14] bg-white px-3.5 py-2.5 text-[15px] font-semibold outline-none placeholder:text-[#0B0E14]/35 focus:shadow-[3px_3px_0_#0B0E14]";
const labelCls = "mb-1.5 block text-[13px] font-extrabold";
const ADMIN_TAB_IDS = ["bookings", "payments", "users", "courses", "blocked", "messages", "orders", "store", "projects"] as const;
type AdminTab = (typeof ADMIN_TAB_IDS)[number];

export default function AdminPage() {
  const [pin, setPin] = useState("");
  const [authed, setAuthed] = useState<string | null>(null);
  const [authErr, setAuthErr] = useState("");
  const [checking, setChecking] = useState(true);
  const [rows, setRows] = useState<Enrollment[]>([]);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [blocked, setBlocked] = useState<BlockedRow[]>([]);
  const [adminCourses, setAdminCourses] = useState<AdminCourse[]>([]);
  const [tab, setTabState] = useState<AdminTab>("bookings");
  const setTab = (next: AdminTab) => {
    setTabState(next);
    setOpenId(null);
  };
  const [status, setStatus] = useState("all");
  const [payFilter, setPayFilter] = useState("all");
  const [type, setType] = useState("all");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);
  const [proofs, setProofs] = useState<Record<number, { url: string; senderNumber: string } | null>>({});
  const [proofLoading, setProofLoading] = useState<Record<number, boolean>>({});
  const [busy, setBusy] = useState(false);

  const headers = { "Content-Type": "application/json", "x-admin-pin": authed || "" };

  const load = useCallback(async (p: string) => {
    const h = { "x-admin-pin": p };
    const [a, b, c, d, e] = await Promise.all([
      fetch("/api/enrollments", { headers: h, cache: "no-store" }),
      fetch("/api/messages", { headers: h, cache: "no-store" }),
      fetch("/api/admin/students", { headers: h, cache: "no-store" }),
      fetch("/api/admin/blocked-phones", { headers: h, cache: "no-store" }),
      fetch("/api/admin/courses", { headers: h, cache: "no-store" }),
    ]);
    if (!a.ok) return false;
    setRows((await a.json()).enrollments || []);
    setMsgs(b.ok ? (await b.json()).messages || [] : []);
    setStudents(c.ok ? (await c.json()).students || [] : []);
    setBlocked(d.ok ? (await d.json()).blockedPhones || [] : []);
    setAdminCourses(e.ok ? (await e.json()).courses || [] : []);
    return true;
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = sessionStorage.getItem("yalla-admin");
      const credential = saved || "YALLA_PREVIEW_NO_PASSWORD";
      load(credential)
        .then((ok) => {
          if (ok) {
            setAuthed(credential);
            sessionStorage.setItem("yalla-admin", credential);
          } else if (saved) {
            sessionStorage.removeItem("yalla-admin");
          }
        })
        .finally(() => setChecking(false));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    const readHash = () => {
      const hash = window.location.hash.replace("#", "");
      return (ADMIN_TAB_IDS as readonly string[]).includes(hash) ? (hash as AdminTab) : null;
    };
    const initial = readHash();
    if (initial) {
      const timer = window.setTimeout(() => setTabState(initial), 0);
      return () => window.clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    const onHash = () => {
      const hash = window.location.hash.replace("#", "");
      if ((ADMIN_TAB_IDS as readonly string[]).includes(hash)) {
        setTabState(hash as AdminTab);
        setOpenId(null);
      }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    try { window.location.hash = tab; } catch {}
  }, [tab]);

  async function login() {
    setAuthErr(""); setBusy(true);
    const ok = await load(pin.trim()).catch(() => false);
    setBusy(false);
    if (!ok) return setAuthErr("كلمة السر مش صح، جرّب تاني");
    sessionStorage.setItem("yalla-admin", pin.trim());
    setAuthed(pin.trim());
  }

  async function setRowStatus(id: number, s: string) {
    setRows((r) => r.map((x) => (x.id === id ? { ...x, status: s } : x)));
    await fetch(`/api/enrollments/${id}`, { method: "PATCH", headers, body: JSON.stringify({ status: s }) });
  }
  async function setPaymentStatus(id: number, paymentStatus: PaymentStatus) {
    const response = await fetch(`/api/enrollments/${id}`, { method: "PATCH", headers, body: JSON.stringify({ paymentStatus }) });
    const data = await response.json();
    if (!response.ok) return;
    setRows((r) => r.map((x) => (x.id === id ? data.enrollment : x)));
  }
  async function removeRow(id: number, name: string) {
    if (!confirm(`متأكد إنك عايز تمسح حجز «${name}» نهائياً؟`)) return;
    setRows((r) => r.filter((x) => x.id !== id));
    await fetch(`/api/enrollments/${id}`, { method: "DELETE", headers });
  }
  async function loadProof(id: number) {
    if (proofs[id] !== undefined || proofLoading[id]) return;
    setProofLoading((current) => ({ ...current, [id]: true }));
    try {
      const response = await fetch(`/api/enrollments/${id}/payment`, { headers: { "x-admin-pin": authed || "" }, cache: "no-store" });
      if (!response.ok) { setProofs((current) => ({ ...current, [id]: null })); return; }
      const data = await response.json();
      setProofs((current) => ({ ...current, [id]: { url: `data:${data.proof.mime};base64,${data.proof.data}`, senderNumber: data.proof.senderNumber } }));
    } catch {
      setProofs((current) => ({ ...current, [id]: null }));
    } finally {
      setProofLoading((current) => ({ ...current, [id]: false }));
    }
  }
  async function readMsg(id: number) {
    setMsgs((m) => m.map((x) => (x.id === id ? { ...x, isRead: "yes" } : x)));
    await fetch("/api/messages", { method: "PATCH", headers, body: JSON.stringify({ id }) });
  }
  async function removeMsg(id: number) {
    if (!confirm("تمسح الرسالة دي نهائياً؟")) return;
    setMsgs((m) => m.filter((x) => x.id !== id));
    await fetch("/api/messages", { method: "DELETE", headers, body: JSON.stringify({ id }) });
  }

  async function banStudent(id: number, name: string) {
    const reason = prompt(`سبب حظر حساب «${name}» (هيظهر للإدارة بس):`, "مخالفة لقواعد المنصة");
    if (reason === null) return;
    const response = await fetch(`/api/admin/students/${id}`, { method: "PATCH", headers, body: JSON.stringify({ action: "ban", reason }) });
    const data = await response.json();
    if (!response.ok) return alert(data.error || "حصلت مشكلة");
    setStudents((s) => s.map((x) => (x.id === id ? data.student : x)));
    if (authed) load(authed);
  }
  async function unbanStudent(id: number) {
    const response = await fetch(`/api/admin/students/${id}`, { method: "PATCH", headers, body: JSON.stringify({ action: "unban" }) });
    const data = await response.json();
    if (!response.ok) return alert(data.error || "حصلت مشكلة");
    setStudents((s) => s.map((x) => (x.id === id ? data.student : x)));
    if (authed) load(authed);
  }
  async function blockPhone(phone: string) {
    const reason = prompt("سبب حظر الرقم:", "حظر يدوي من الإدارة");
    if (reason === null) return;
    const response = await fetch("/api/admin/blocked-phones", { method: "POST", headers, body: JSON.stringify({ phone, reason }) });
    const data = await response.json();
    if (!response.ok) return alert(data.error || "حصلت مشكلة");
    setBlocked((b) => [data.blockedPhone, ...b]);
  }
  async function unblockPhone(id: number) {
    if (!confirm("تفك الحظر عن الرقم ده؟")) return;
    setBlocked((b) => b.filter((x) => x.id !== id));
    await fetch(`/api/admin/blocked-phones/${id}`, { method: "DELETE", headers });
  }
  async function addBlockedManual() {
    const phone = prompt("اكتب الرقم اللي عايز تحظره:");
    if (!phone) return;
    const reason = prompt("سبب الحظر:", "حظر يدوي من الإدارة");
    if (reason === null) return;
    const response = await fetch("/api/admin/blocked-phones", { method: "POST", headers, body: JSON.stringify({ phone, reason }) });
    const data = await response.json();
    if (!response.ok) return alert(data.error || "حصلت مشكلة");
    setBlocked((b) => [data.blockedPhone, ...b]);
  }

  async function saveCourse(slug: string, patch: Partial<AdminCourse>) {
    const response = await fetch(`/api/admin/courses/${slug}`, { method: "PATCH", headers, body: JSON.stringify(patch) });
    const data = await response.json();
    if (!response.ok) return alert(data.error || "حصلت مشكلة");
    setAdminCourses((cs) => cs.map((c) => (c.slug === slug ? data.course : c)));
  }
  async function deleteCourse(slug: string, title: string) {
    if (!confirm(`تمسح كورس «${title}» نهائياً من المنصة؟`)) return;
    setAdminCourses((cs) => cs.filter((c) => c.slug !== slug));
    await fetch(`/api/admin/courses/${slug}`, { method: "DELETE", headers });
  }
  async function createCourse() {
    const title = prompt("اسم الكورس الجديد:");
    if (!title) return;
    const slug = prompt("الـ slug (إنجليزي بحروف وأرقام وشرطات، مثال: python-advanced):");
    if (!slug) return;
    const price = Number(prompt("السعر بالجنيه:", "2000") || 0);
    const response = await fetch("/api/admin/courses", { method: "POST", headers, body: JSON.stringify({ slug, title, price }) });
    const data = await response.json();
    if (!response.ok) return alert(data.error || "حصلت مشكلة");
    setAdminCourses((cs) => [...cs, data.course]);
  }

  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter((r) =>
      (status === "all" || r.status === status) &&
      (type === "all" || r.bookingType === type) &&
      (!n || `${r.studentName} ${r.guardianName} ${r.phone} ${r.code} ${r.courseTitle} ${r.email}`.toLowerCase().includes(n)),
    );
  }, [rows, status, type, q]);

  const paymentList = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter((r) =>
      r.bookingType === "course" &&
      (payFilter === "all" || r.paymentStatus === payFilter) &&
      (!n || `${r.studentName} ${r.phone} ${r.code} ${r.courseTitle} ${r.paymentSenderNumber}`.toLowerCase().includes(n)),
    );
  }, [rows, payFilter, q]);

  const byCourse = useMemo(() => {
    const map = new Map<string, number>();
    rows.filter((r) => r.status !== "cancelled").forEach((r) => map.set(r.courseTitle, (map.get(r.courseTitle) || 0) + 1));
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [rows]);

  const stats = [
    { Icon: UserRoundPlus, c: "#7FD4F7", n: rows.filter((r) => r.status === "new").length, t: "حجز جديد محتاج مكالمة" },
    { Icon: Banknote, c: "#22ACE8", n: rows.filter((r) => r.paymentStatus === "pending_review").length, t: "دفع مستني التأكيد" },
    { Icon: GraduationCap, c: "#7ED3F7", n: rows.filter((r) => r.status === "confirmed").length, t: "حجز مؤكّد" },
    { Icon: UsersRound, c: "#4C7DFF", n: students.filter((s) => s.status === "banned").length, t: "حساب محظور" },
  ];

  function exportCsv() {
    const head = ["الكود", "الطالب", "السن", "ولي الأمر", "الموبايل", "البريد", "الكورس", "النوع", "المستوى", "اليوم", "الساعة", "المبلغ", "الحالة", "حالة الدفع", "رقم المرسل", "ملحوظات", "تاريخ التسجيل"];
    const lines = list.map((r) =>
      [r.code, r.studentName, r.age, r.guardianName, r.phone, r.email, r.courseTitle, r.bookingType === "trial" ? "تجريبية" : "اشتراك", r.level, r.preferredDate, r.preferredTime, r.price, st(r.status).t, paymentLabels[r.paymentStatus]?.label || r.paymentStatus, r.paymentSenderNumber, r.notes, new Date(r.createdAt).toLocaleString("ar-EG")]
        .map((x) => `"${String(x).replace(/"/g, '""')}"`).join(","),
    );
    const blob = new Blob(["\uFEFF" + [head.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `yalla-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  if (checking) return <main className="grid min-h-screen place-items-center"><Loader2 className="h-9 w-9 animate-spin" /></main>;

  if (!authed) {
    return (
      <main className="grid-paper grid min-h-screen place-items-center px-4 py-14">
        <div className="w-full max-w-md rounded-[26px] border-2 border-[#0B0E14] bg-white p-8 shadow-[8px_8px_0_#0B0E14]">
          <div className="flex items-start justify-between gap-3">
            <Logo />
            <ThemeToggle />
          </div>
          <span className="mt-8 grid h-14 w-14 place-items-center rounded-2xl border-2 border-[#0B0E14] bg-[#7FD4F7] shadow-[3px_3px_0_#0B0E14]"><LockKeyhole className="h-7 w-7" /></span>
          <h1 className="mt-5 text-3xl font-black">لوحة تحكم الإدارة</h1>
          <p className="mt-2 font-bold leading-7 text-[#0B0E14]/60">هنا بتتحكم في كل حاجة: الكورسات، المستخدمين، الحظر، والدفع. دخّل كلمة سر الإدارة عشان تكمّل.</p>
          <input
            type="password" dir="ltr" style={{ textAlign: "right" }} value={pin} autoFocus
            onChange={(e) => setPin(e.target.value)} onKeyDown={(e) => e.key === "Enter" && login()}
            placeholder="••••••••"
            className="mt-6 w-full rounded-xl border-2 border-[#0B0E14] bg-[#F5FAFF] px-4 py-3 font-mono text-lg outline-none focus:shadow-[3px_3px_0_#0B0E14]"
          />
          {authErr && <p className="mt-3 rounded-xl border-2 border-[#0B0E14] bg-[#FFD9D0] px-4 py-2.5 font-extrabold text-[#8F2408]">{authErr}</p>}
          <button onClick={login} disabled={busy || !pin} className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#0B0E14] bg-[#22ACE8] py-3.5 text-lg font-black shadow-[4px_4px_0_#0B0E14] transition hover:-translate-y-0.5 disabled:opacity-50">
            {busy && <Loader2 className="h-5 w-5 animate-spin" />} دخول
          </button>
          <Link href="/" className="mt-5 block text-center font-extrabold text-[#0B0E14]/55 hover:text-[#0B0E14]">رجوع للموقع</Link>
        </div>
      </main>
    );
  }

  const unread = msgs.filter((m) => m.isRead === "no").length;
  const pendingPayments = rows.filter((r) => r.paymentStatus === "pending_review").length;

  const TABS = [
    ["bookings", `الحجوزات (${rows.length})`],
    ["payments", `الدفع${pendingPayments ? ` (${pendingPayments} مستني)` : ""}`],
    ["users", `المستخدمون (${students.length})`],
    ["courses", `الكورسات (${adminCourses.length})`],
    ["blocked", `الأرقام المحظورة (${blocked.length})`],
    ["messages", `الرسايل${unread ? ` (${unread} جديدة)` : ""}`],
    ["orders", "طلبات المتجر"],
    ["store", "منتجات المتجر"],
    ["projects", "مشاريع الطلاب"],
  ] as const;

  return (
    <main className="min-h-screen bg-[#F5FAFF]">
      <header className="sticky top-0 z-40 border-b-2 border-[#0B0E14] bg-[#F5FAFF]/95 backdrop-blur">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <Logo />
            <span className="hidden rounded-lg border-2 border-[#0B0E14] bg-[#0B0E14] px-2.5 py-1 font-mono text-[11px] font-bold tracking-wider text-[#22ACE8] sm:block" dir="ltr">ADMIN</span>
          </div>
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <button onClick={() => authed && load(authed)} className="flex items-center gap-1.5 rounded-xl border-2 border-[#0B0E14] bg-white px-3.5 py-2 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
              <RefreshCw className="h-4.5 w-4.5" /> <span className="hidden sm:inline">تحديث</span>
            </button>
            <Link href="/" className="hidden rounded-xl border-2 border-[#0B0E14] bg-white px-3.5 py-2 font-black shadow-[3px_3px_0_#0B0E14] md:block">الموقع</Link>
            <button
              onClick={() => { sessionStorage.removeItem("yalla-admin"); setAuthed(null); setPin(""); }}
              className="flex items-center gap-1.5 rounded-xl border-2 border-[#0B0E14] bg-[#0B0E14] px-3.5 py-2 font-black text-[#F5FAFF]"
            >
              <LogOut className="h-4.5 w-4.5" /> خروج
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {authed === "YALLA_PREVIEW_NO_PASSWORD" && (
          <p className="mb-5 rounded-xl border-2 border-[#0B0E14] bg-[#FFF0C4] px-4 py-3 text-sm font-black">
            وضع تجربة المعاينة: لوحة الإدارة مفتوحة بدون كلمة سر. Firebase الإنتاجي يظل محمياً بـ ADMIN_PIN.
          </p>
        )}
        <h1 className="text-4xl font-black tracking-tight">لوحة تحكم يلا برمجة</h1>
        <p className="mt-2 font-bold text-[#0B0E14]/60">تحكم في كل تفصيلة: الكورسات، المستخدمين، الحظر، والدفع وفتح الكورسات.</p>

        <div className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(({ Icon, c, n, t }) => (
            <div key={t} className="rounded-[22px] border-2 border-[#0B0E14] bg-white p-6 shadow-[5px_5px_0_#0B0E14]">
              <span className="grid h-12 w-12 place-items-center rounded-xl border-2 border-[#0B0E14]" style={{ background: c }}><Icon className="h-6 w-6" /></span>
              <p className="mt-4 text-[38px] font-black leading-none">{n}</p>
              <p className="mt-1.5 font-extrabold text-[#0B0E14]/55">{t}</p>
            </div>
          ))}
        </div>

        {byCourse.length > 0 && tab === "bookings" && (
          <div className="mt-6 rounded-[22px] border-2 border-[#0B0E14] bg-white p-6 shadow-[5px_5px_0_#0B0E14]">
            <h2 className="text-xl font-black">أكتر الكورسات طلباً</h2>
            <div className="mt-5 space-y-3">
              {byCourse.map(([name, n]) => (
                <div key={name} className="flex items-center gap-4">
                  <span className="w-44 shrink-0 truncate font-extrabold sm:w-64">{name}</span>
                  <span className="h-5 flex-1 overflow-hidden rounded-md border-2 border-[#0B0E14] bg-[#E4F4FD]">
                    <span className="block h-full bg-[#22ACE8] transition-all" style={{ width: `${Math.max(8, (n / byCourse[0][1]) * 100)}%` }} />
                  </span>
                  <span className="w-8 font-mono font-bold">{n}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <div className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto rounded-2xl border-2 border-[#0B0E14] bg-white p-1.5">
            {TABS.map(([v, t]) => (
              <button key={v} onClick={() => setTab(v)} className={`shrink-0 rounded-xl px-4 py-2.5 font-black transition ${tab === v ? "bg-[#0B0E14] text-[#22ACE8]" : "hover:bg-[#E4F4FD]"}`}>{t}</button>
            ))}
          </div>
          {tab === "bookings" && (
            <button onClick={exportCsv} disabled={!list.length} className="ms-auto flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#7FD4F7] px-4.5 py-2.5 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5 disabled:opacity-45">
              <Download className="h-5 w-5" /> نزّل Excel / CSV
            </button>
          )}
          {tab === "courses" && (
            <button onClick={createCourse} className="ms-auto flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-4.5 py-2.5 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
              <Plus className="h-5 w-5" /> كورس جديد
            </button>
          )}
          {tab === "blocked" && (
            <button onClick={addBlockedManual} className="ms-auto flex items-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-4.5 py-2.5 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5">
              <Ban className="h-5 w-5" /> حظر رقم يدوياً
            </button>
          )}
        </div>

        {tab === "bookings" && (
          <>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
                <Search className="absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#0B0E14]/40" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوّر بالاسم أو الموبايل أو كود الحجز…" className="w-full rounded-full border-2 border-[#0B0E14] bg-white py-2.5 ps-11 pe-4 font-bold outline-none focus:shadow-[3px_3px_0_#0B0E14]" />
              </div>
              <div className="flex flex-wrap gap-2">
                {[{ v: "all", t: "كل الحالات" }, ...STATUSES].map((s) => (
                  <button key={s.v} onClick={() => setStatus(s.v)} className={`rounded-full border-2 border-[#0B0E14] px-3.5 py-1.5 text-[14px] font-black ${status === s.v ? "bg-[#0B0E14] text-[#22ACE8]" : "bg-white hover:bg-[#E4F4FD]"}`}>{s.t}</button>
                ))}
                <span className="mx-1 hidden w-0.5 bg-[#0B0E14]/15 sm:block" />
                {[["all", "الكل"], ["trial", "تجريبية"], ["course", "اشتراك"]].map(([v, t]) => (
                  <button key={v} onClick={() => setType(v)} className={`rounded-full border-2 border-[#0B0E14] px-3.5 py-1.5 text-[14px] font-black ${type === v ? "bg-[#7FD4F7]" : "bg-white hover:bg-[#E4F4FD]"}`}>{t}</button>
                ))}
              </div>
            </div>

            {!list.length ? (
              <div className="mt-6 rounded-[24px] border-2 border-dashed border-[#0B0E14]/40 bg-white/70 px-6 py-16 text-center">
                <Inbox className="mx-auto h-11 w-11 text-[#0B0E14]/35" />
                <h3 className="mt-4 text-2xl font-black">{rows.length ? "مفيش حجوزات بالفلاتر دي" : "لسه مفيش حجوزات"}</h3>
                <p className="mx-auto mt-2 max-w-md font-bold leading-7 text-[#0B0E14]/60">
                  {rows.length ? "خفّف الفلاتر أو امسح البحث عشان تشوف بقية الحجوزات." : "أول ما حد يحجز حصة تجريبية أو يشترك في كورس من الموقع، حجزه هيظهر هنا على طول بكل بياناته."}
                </p>
                {!rows.length && <Link href="/" className="mt-6 inline-block rounded-2xl border-2 border-[#0B0E14] bg-[#22ACE8] px-6 py-3 font-black shadow-[4px_4px_0_#0B0E14]">جرّب تحجز بنفسك من الموقع</Link>}
              </div>
            ) : (
              <div className="mt-6 space-y-3.5">
                {list.map((r) => (
                  <article key={r.id} className="overflow-hidden rounded-[20px] border-2 border-[#0B0E14] bg-white shadow-[4px_4px_0_#0B0E14]">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4">
                      <div className="min-w-[170px]">
                        <p className="text-lg font-black leading-6">{r.studentName} <span className="text-[14px] font-bold text-[#0B0E14]/50">· {r.age} سنة</span></p>
                        <p dir="ltr" className="text-start font-mono text-[12.5px] font-bold text-[#0B0E14]/45">{r.code} · <span dir="rtl">{when(r.createdAt)}</span></p>
                      </div>
                      <div className="min-w-[190px] flex-1">
                        <p className="font-black">{r.courseTitle}</p>
                        <p className="text-[13.5px] font-bold text-[#0B0E14]/55">{r.preferredDate} · {r.preferredTime}</p>
                      </div>
                      <span className={`rounded-full border-2 border-[#0B0E14] px-3 py-1 text-[13px] font-black ${r.bookingType === "trial" ? "bg-[#7ED3F7]" : "bg-[#22ACE8]"}`}>
                        {r.bookingType === "trial" ? "حصة تجريبية" : `اشتراك · ${money(r.price)} ج.م`}
                      </span>
                      <span className="rounded-full border-2 border-[#0B0E14] px-3 py-1 text-[13px] font-black" style={{ background: st(r.status).c }}>{st(r.status).t}</span>
                      {r.bookingType === "course" && <span className="rounded-full border-2 border-[#0B0E14] px-3 py-1 text-[13px] font-black" style={{ background: paymentLabels[r.paymentStatus]?.color || "#E4F4FD" }}>{paymentLabels[r.paymentStatus]?.label || r.paymentStatus}</span>}
                      <div className="ms-auto flex items-center gap-2">
                        <a href={waLink(r.phone, `أهلاً ${r.guardianName || r.studentName}، معاك يلا برمجة. وصلنا حجز ${r.studentName} في ${r.bookingType === "trial" ? "الحصة التجريبية المجانية" : "كورس"} «${r.courseTitle}» يوم ${r.preferredDate} الساعة ${r.preferredTime}. كود الحجز ${r.code}. نأكّد المعاد؟`)} target="_blank" rel="noreferrer" aria-label="واتساب" className="grid h-10 w-10 place-items-center rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] shadow-[2px_2px_0_#0B0E14] transition hover:-translate-y-0.5">
                          <MessageCircle className="h-5 w-5" />
                        </a>
                        <a href={`tel:${r.phone}`} aria-label="اتصال" className="grid h-10 w-10 place-items-center rounded-xl border-2 border-[#0B0E14] bg-white shadow-[2px_2px_0_#0B0E14] transition hover:-translate-y-0.5">
                          <Phone className="h-5 w-5" />
                        </a>
                        <button onClick={() => { const next = openId === r.id ? null : r.id; setOpenId(next); if (next) loadProof(next); }} aria-label="التفاصيل" className="grid h-10 w-10 place-items-center rounded-xl border-2 border-[#0B0E14] bg-[#E4F4FD] shadow-[2px_2px_0_#0B0E14]">
                          <ChevronDown className={`h-5 w-5 transition ${openId === r.id ? "rotate-180" : ""}`} />
                        </button>
                      </div>
                    </div>
                    {openId === r.id && (
                      <div className="animate-pop border-t-2 border-dashed border-[#0B0E14]/15 bg-[#F5FAFF] px-5 py-5">
                        <dl className="grid gap-x-8 gap-y-2.5 font-bold sm:grid-cols-2 lg:grid-cols-3">
                          <div><dt className="text-[13px] font-extrabold text-[#0B0E14]/45">الموبايل</dt><dd dir="ltr" className="text-start font-mono">{r.phone}</dd></div>
                          <div><dt className="text-[13px] font-extrabold text-[#0B0E14]/45">ولي الأمر</dt><dd>{r.guardianName || "—"}</dd></div>
                          <div><dt className="text-[13px] font-extrabold text-[#0B0E14]/45">البريد</dt><dd dir="ltr" className="break-all text-start">{r.email || "—"}</dd></div>
                          <div><dt className="text-[13px] font-extrabold text-[#0B0E14]/45">المستوى الحالي</dt><dd>{r.level}</dd></div>
                          <div><dt className="text-[13px] font-extrabold text-[#0B0E14]/45">المعاد المفضّل</dt><dd>{r.preferredDate} · {r.preferredTime}</dd></div>
                          <div><dt className="text-[13px] font-extrabold text-[#0B0E14]/45">المبلغ</dt><dd>{r.price ? `${money(r.price)} ج.م` : "مجاني"}</dd></div>
                          {r.notes && <div className="sm:col-span-2 lg:col-span-3"><dt className="text-[13px] font-extrabold text-[#0B0E14]/45">ملحوظات العميل</dt><dd className="mt-1 rounded-xl border-2 border-[#0B0E14]/12 bg-white px-4 py-3 leading-7">{r.notes}</dd></div>}
                        </dl>
                        {r.bookingType === "course" && (
                          <div className="mt-6 rounded-2xl border-2 border-[#0B0E14]/12 bg-white p-5">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <h3 className="text-lg font-black">إثبات التحويل</h3>
                                <p className="mt-1 font-bold text-[#0B0E14]/55">الاستلام: <span dir="ltr" className="font-mono">{brand.paymentPhoneDisplay}</span> · المرسل: <span dir="ltr" className="font-mono">{r.paymentSenderNumber || "—"}</span></p>
                                {r.paymentSubmittedAt && <p className="mt-1 text-[13px] font-bold text-[#0B0E14]/50">اترفع: {when(r.paymentSubmittedAt)}</p>}
                                {r.paymentNote && <p className="mt-1 text-[13px] font-bold text-[#0B0E14]/55">{r.paymentNote}</p>}
                              </div>
                              <span className="rounded-full border-2 border-[#0B0E14] px-3 py-1 text-[13px] font-black" style={{ background: paymentLabels[r.paymentStatus]?.color || "#E4F4FD" }}>{paymentLabels[r.paymentStatus]?.label || r.paymentStatus}</span>
                            </div>
                            {proofLoading[r.id] ? (
                              <p className="mt-4 flex items-center gap-2 font-bold text-[#0B0E14]/55"><Loader2 className="h-5 w-5 animate-spin" /> بنحمّل صورة التحويل...</p>
                            ) : proofs[r.id] ? (
                              <div className="mt-4 overflow-hidden rounded-2xl border-2 border-[#0B0E14] bg-[#0B0E14]">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={proofs[r.id]!.url} alt={`صورة تحويل ${r.studentName}`} className="max-h-80 w-full object-contain" />
                              </div>
                            ) : (
                              <p className="mt-4 rounded-xl bg-[#F5FAFF] px-4 py-3 font-bold text-[#0B0E14]/55">لسه مفيش صورة تحويل مرفوعة على الحجز ده.</p>
                            )}
                            <div className="mt-4 flex flex-wrap gap-2">
                              <button onClick={() => setPaymentStatus(r.id, "confirmed")} className="rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-4 py-2.5 font-black shadow-[2px_2px_0_#0B0E14] transition hover:-translate-y-0.5">تأكيد الدفع</button>
                              <button onClick={() => setPaymentStatus(r.id, "rejected")} className="rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-2.5 font-black transition hover:bg-[#FFE1E3]">رفض الدفع</button>
                              <button onClick={() => setPaymentStatus(r.id, "not_submitted")} className="rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-2.5 font-black transition hover:bg-[#E4F4FD]">إعادة الحالة</button>
                            </div>
                          </div>
                        )}
                        <div className="mt-6 flex flex-wrap items-center gap-2">
                          <span className="flex items-center gap-1.5 font-black text-[#0B0E14]/55"><PhoneCall className="h-4.5 w-4.5" /> غيّر الحالة:</span>
                          {STATUSES.map((s) => (
                            <button key={s.v} onClick={() => setRowStatus(r.id, s.v)} className={`rounded-full border-2 border-[#0B0E14] px-4 py-1.5 font-black transition ${r.status === s.v ? "shadow-[2px_2px_0_#0B0E14]" : "bg-white opacity-60 hover:opacity-100"}`} style={r.status === s.v ? { background: s.c } : undefined}>
                              {s.t}
                            </button>
                          ))}
                          <button onClick={() => removeRow(r.id, r.studentName)} className="ms-auto flex items-center gap-1.5 rounded-xl border-2 border-[#0B0E14] bg-white px-3.5 py-2 font-black text-[#0B7BC4] transition hover:bg-[#FFD9D0]">
                            <Trash2 className="h-4.5 w-4.5" /> مسح
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {tab === "payments" && (
          <>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
                <Search className="absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#0B0E14]/40" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوّر بالاسم أو رقم المرسل أو الكود…" className="w-full rounded-full border-2 border-[#0B0E14] bg-white py-2.5 ps-11 pe-4 font-bold outline-none focus:shadow-[3px_3px_0_#0B0E14]" />
              </div>
              <div className="flex flex-wrap gap-2">
                {[["all", "كل طلبات الدفع"], ["pending_review", "مستني التأكيد"], ["confirmed", "مؤكّد"], ["rejected", "مرفوض"], ["not_submitted", "لسه مرفعش"]].map(([v, t]) => (
                  <button key={v} onClick={() => setPayFilter(v)} className={`rounded-full border-2 border-[#0B0E14] px-3.5 py-1.5 text-[14px] font-black ${payFilter === v ? "bg-[#0B0E14] text-[#22ACE8]" : "bg-white hover:bg-[#E4F4FD]"}`}>{t}</button>
                ))}
              </div>
            </div>
            {!paymentList.length ? (
              <div className="mt-6 rounded-[24px] border-2 border-dashed border-[#0B0E14]/40 bg-white/70 px-6 py-16 text-center">
                <Banknote className="mx-auto h-11 w-11 text-[#0B0E14]/35" />
                <h3 className="mt-4 text-2xl font-black">مفيش طلبات دفع بالفلتر ده</h3>
                <p className="mt-2 font-bold text-[#0B0E14]/60">أول ما طالب يرفع صورة تحويل، هتظهر هنا وتقدر تأكّدها وتفتح الكورس.</p>
              </div>
            ) : (
              <div className="mt-6 grid gap-4 lg:grid-cols-2">
                {paymentList.map((r) => (
                  <article key={r.id} className="rounded-[22px] border-2 border-[#0B0E14] bg-white p-6 shadow-[4px_4px_0_#0B0E14]">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p dir="ltr" className="font-mono text-[12px] font-bold text-[#0B7BC4]">{r.code}</p>
                        <h3 className="mt-1 truncate text-xl font-black">{r.studentName} · {r.courseTitle}</h3>
                        <p className="font-bold text-[#0B0E14]/55">{money(r.price)} ج.م · المرسل: <span dir="ltr" className="font-mono">{r.paymentSenderNumber || "—"}</span></p>
                      </div>
                      <span className="rounded-full border-2 border-[#0B0E14] px-3 py-1 text-[13px] font-black" style={{ background: paymentLabels[r.paymentStatus]?.color || "#E4F4FD" }}>{paymentLabels[r.paymentStatus]?.label || r.paymentStatus}</span>
                    </div>
                    <div className="mt-4">
                      {proofLoading[r.id] ? (
                        <p className="flex items-center gap-2 font-bold text-[#0B0E14]/55"><Loader2 className="h-5 w-5 animate-spin" /> بنحمّل الصورة...</p>
                      ) : proofs[r.id] ? (
                        <div className="overflow-hidden rounded-2xl border-2 border-[#0B0E14] bg-[#0B0E14]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={proofs[r.id]!.url} alt={`صورة تحويل ${r.studentName}`} className="max-h-72 w-full object-contain" />
                        </div>
                      ) : (
                        <button onClick={() => loadProof(r.id)} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#0B0E14]/30 bg-[#F5FAFF] px-4 py-4 font-black transition hover:border-[#0B7BC4]">
                          <Banknote className="h-5 w-5 text-[#0B7BC4]" /> عرض صورة التحويل
                        </button>
                      )}
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button onClick={() => setPaymentStatus(r.id, "confirmed")} className="flex-1 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-4 py-2.5 font-black shadow-[2px_2px_0_#0B0E14] transition hover:-translate-y-0.5">تأكيد الدفع وفتح الكورس</button>
                      <button onClick={() => setPaymentStatus(r.id, "rejected")} className="rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-2.5 font-black transition hover:bg-[#FFE1E3]">رفض</button>
                      <button onClick={() => setPaymentStatus(r.id, "not_submitted")} className="rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-2.5 font-black transition hover:bg-[#E4F4FD]">إعادة</button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {tab === "users" && (
          <>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
                <Search className="absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#0B0E14]/40" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوّر بالاسم أو رقم الطالب أو ولي الأمر…" className="w-full rounded-full border-2 border-[#0B0E14] bg-white py-2.5 ps-11 pe-4 font-bold outline-none focus:shadow-[3px_3px_0_#0B0E14]" />
              </div>
              <span className="font-extrabold text-[#0B0E14]/55">{students.filter((s) => s.status === "banned").length} محظور · {students.filter((s) => s.status === "active").length} نشط</span>
            </div>
            {!students.length ? (
              <div className="mt-6 rounded-[24px] border-2 border-dashed border-[#0B0E14]/40 bg-white/70 px-6 py-16 text-center">
                <UsersRound className="mx-auto h-11 w-11 text-[#0B0E14]/35" />
                <h3 className="mt-4 text-2xl font-black">لسه مفيش مستخدمين</h3>
                <p className="mt-2 font-bold text-[#0B0E14]/60">أول ما طالب يعمل حساب، هيظهر هنا وتقدر تديره.</p>
              </div>
            ) : (
              <div className="mt-6 grid gap-4 lg:grid-cols-2">
                {students.filter((s) => !q.trim() || `${s.fullName} ${s.studentPhone} ${s.parentPhone}`.toLowerCase().includes(q.trim().toLowerCase())).map((s) => (
                  <article key={s.id} className={`rounded-[22px] border-2 border-[#0B0E14] bg-white p-6 shadow-[4px_4px_0_#0B0E14] ${s.status === "banned" ? "opacity-80" : ""}`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-[#0B0E14] bg-[#7FD4F7] text-lg font-black">{s.fullName.trim()[0] || "؟"}</span>
                        <div>
                          <h3 className="text-lg font-black leading-6">{s.fullName} <span className="text-[13px] font-bold text-[#0B0E14]/50">· {s.age} سنة</span></h3>
                          <p className="text-[13px] font-bold text-[#0B0E14]/50">انضم {when(s.createdAt)}</p>
                        </div>
                      </div>
                      <span className={`rounded-full border-2 border-[#0B0E14] px-3 py-1 text-[13px] font-black ${s.status === "banned" ? "bg-[#FFD9D0] text-[#8F2408]" : "bg-[#D9F0FC]"}`}>{s.status === "banned" ? "محظور" : "نشط"}</span>
                    </div>
                    <dl className="mt-4 grid gap-2 border-t-2 border-dashed border-[#0B0E14]/12 pt-4 font-bold sm:grid-cols-2">
                      <div><dt className="text-[12px] font-extrabold text-[#0B0E14]/45">رقم الطالب</dt><dd dir="ltr" className="text-start font-mono">{s.studentPhone}</dd></div>
                      <div><dt className="text-[12px] font-extrabold text-[#0B0E14]/45">رقم ولي الأمر</dt><dd dir="ltr" className="text-start font-mono">{s.parentPhone}</dd></div>
                      <div><dt className="text-[12px] font-extrabold text-[#0B0E14]/45">الحجوزات</dt><dd>{s.enrollmentsCount} ({s.confirmedCount} مؤكّد)</dd></div>
                      <div><dt className="text-[12px] font-extrabold text-[#0B0E14]/45">سبب الحظر</dt><dd>{s.banReason || "—"}</dd></div>
                    </dl>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {s.status === "banned" ? (
                        <button onClick={() => unbanStudent(s.id)} className="flex items-center gap-1.5 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-4 py-2.5 font-black shadow-[2px_2px_0_#0B0E14] transition hover:-translate-y-0.5">
                          <ShieldCheck className="h-4.5 w-4.5" /> فك الحظر
                        </button>
                      ) : (
                        <button onClick={() => banStudent(s.id, s.fullName)} className="flex items-center gap-1.5 rounded-xl border-2 border-[#0B0E14] bg-[#FFD9D0] px-4 py-2.5 font-black text-[#8F2408] transition hover:-translate-y-0.5">
                          <Ban className="h-4.5 w-4.5" /> حظر الحساب
                        </button>
                      )}
                      <button onClick={() => blockPhone(s.studentPhone)} className="flex items-center gap-1.5 rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-2.5 font-black transition hover:bg-[#FFE1E3]">
                        <Phone className="h-4.5 w-4.5" /> حظر الرقم
                      </button>
                      <a href={waLink(s.parentPhone, `أهلاً، معاك يلا برمجة بخصوص حساب الطالب ${s.fullName}.`)} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-4 py-2.5 font-black shadow-[2px_2px_0_#0B0E14]">
                        <MessageCircle className="h-4.5 w-4.5" /> واتساب ولي الأمر
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {tab === "courses" && (
          <div className="mt-6 grid gap-5">
            {adminCourses.map((c) => (
              <article key={c.slug} className={`rounded-[22px] border-2 border-[#0B0E14] bg-white p-6 shadow-[4px_4px_0_#0B0E14] ${c.isActive ? "" : "opacity-65"}`}>
                <div className="flex flex-wrap items-center gap-4">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border-2 border-[#0B0E14] font-mono text-lg font-bold" style={{ background: c.color }} dir="ltr">{c.glyph}</span>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-xl font-black">{c.title} <span className="font-mono text-[12px] font-bold text-[#0B0E14]/40" dir="ltr">{c.slug}</span></h3>
                    <p className="font-bold text-[#0B0E14]/55">{c.category} · {c.ageLabel} · {c.level} · {c.weeks} أسابيع · {c.sessions} حصة</p>
                  </div>
                  <div className="text-end">
                    <p className="text-2xl font-black">{money(c.price)} ج.م</p>
                    <p className="text-[13px] font-bold text-[#0B0E14]/50 line-through">{money(c.oldPrice)} ج.م</p>
                  </div>
                  <span className={`rounded-full border-2 border-[#0B0E14] px-3 py-1 text-[13px] font-black ${c.isActive ? "bg-[#D9F0FC]" : "bg-[#FFD9D0] text-[#8F2408]"}`}>{c.isActive ? "ظاهر على الموقع" : "مخفي"}</span>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div><label className={labelCls}>السعر</label><input type="number" className={inputCls} defaultValue={c.price} key={`p-${c.price}`} onBlur={(e) => saveCourse(c.slug, { price: Number(e.target.value) || 0 })} /></div>
                  <div><label className={labelCls}>السعر قبل الخصم</label><input type="number" className={inputCls} defaultValue={c.oldPrice} key={`o-${c.oldPrice}`} onBlur={(e) => saveCourse(c.slug, { oldPrice: Number(e.target.value) || 0 })} /></div>
                  <div><label className={labelCls}>أماكن متبقية</label><input type="number" className={inputCls} defaultValue={c.seats} key={`s-${c.seats}`} onBlur={(e) => saveCourse(c.slug, { seats: Number(e.target.value) || 0 })} /></div>
                  <div><label className={labelCls}>الدفعة تبدأ</label><input className={inputCls} defaultValue={c.nextStart} key={`n-${c.nextStart}`} onBlur={(e) => saveCourse(c.slug, { nextStart: e.target.value })} /></div>
                  <div><label className={labelCls}>أسابيع</label><input type="number" className={inputCls} defaultValue={c.weeks} key={`w-${c.weeks}`} onBlur={(e) => saveCourse(c.slug, { weeks: Number(e.target.value) || 1 })} /></div>
                  <div><label className={labelCls}>عدد الحصص</label><input type="number" className={inputCls} defaultValue={c.sessions} key={`ss-${c.sessions}`} onBlur={(e) => saveCourse(c.slug, { sessions: Number(e.target.value) || 1 })} /></div>
                  <div><label className={labelCls}>مدة الحصة (دقيقة)</label><input type="number" className={inputCls} defaultValue={c.mins} key={`m-${c.mins}`} onBlur={(e) => saveCourse(c.slug, { mins: Number(e.target.value) || 60 })} /></div>
                  <div><label className={labelCls}>الترتيب</label><input type="number" className={inputCls} defaultValue={c.sortOrder} key={`so-${c.sortOrder}`} onBlur={(e) => saveCourse(c.slug, { sortOrder: Number(e.target.value) || 0 })} /></div>
                  <div className="sm:col-span-2"><label className={labelCls}>اسم الكورس</label><input className={inputCls} defaultValue={c.title} key={`t-${c.title}`} onBlur={(e) => saveCourse(c.slug, { title: e.target.value })} /></div>
                  <div className="sm:col-span-2"><label className={labelCls}>الوصف المختصر</label><input className={inputCls} defaultValue={c.tagline} key={`tg-${c.tagline}`} onBlur={(e) => saveCourse(c.slug, { tagline: e.target.value })} /></div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button onClick={() => saveCourse(c.slug, { isActive: !c.isActive })} className={`rounded-xl border-2 border-[#0B0E14] px-4 py-2.5 font-black transition hover:-translate-y-0.5 ${c.isActive ? "bg-white" : "bg-[#22ACE8] shadow-[2px_2px_0_#0B0E14]"}`}>
                    {c.isActive ? "إخفاء من الموقع" : "إظهار على الموقع"}
                  </button>
                  <button onClick={() => saveCourse(c.slug, { popular: !c.popular })} className={`rounded-xl border-2 border-[#0B0E14] px-4 py-2.5 font-black transition hover:-translate-y-0.5 ${c.popular ? "bg-[#7FD4F7]" : "bg-white"}`}>
                    {c.popular ? "الأكثر شعبية ✓" : "علّم كالأشهر"}
                  </button>
                  <Link href={`/courses/${c.slug}`} className="rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-2.5 font-black transition hover:bg-[#E4F4FD]">معاينة الكورس</Link>
                  <button onClick={() => deleteCourse(c.slug, c.title)} className="ms-auto flex items-center gap-1.5 rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-2.5 font-black text-[#0B7BC4] transition hover:bg-[#FFD9D0]">
                    <Trash2 className="h-4.5 w-4.5" /> مسح الكورس
                  </button>
                </div>
              </article>
            ))}
            {!adminCourses.length && (
              <div className="rounded-[24px] border-2 border-dashed border-[#0B0E14]/40 bg-white/70 px-6 py-16 text-center">
                <BookOpenCheck className="mx-auto h-11 w-11 text-[#0B0E14]/35" />
                <h3 className="mt-4 text-2xl font-black">مفيش كورسات</h3>
                <p className="mt-2 font-bold text-[#0B0E14]/60">اضغط «كورس جديد» عشان تضيف أول كورس.</p>
              </div>
            )}
          </div>
        )}

        {tab === "blocked" && (
          <>
            <div className="mt-6 rounded-[22px] border-2 border-[#0B0E14] bg-white p-6 shadow-[4px_4px_0_#0B0E14]">
              <h2 className="text-xl font-black">إزاي الحظر بيشتغل؟</h2>
              <p className="mt-2 font-semibold leading-7 text-[#0B0E14]/60">
                الرقم المحظور مش هينفع يعمل حساب جديد، والحساب المحظور مش هينفع يسجّل دخول. حظر الحساب بيحظر رقمه تلقائياً، وفك الحظر بيفك الحظر عن الرقم كمان.
              </p>
            </div>
            {!blocked.length ? (
              <div className="mt-6 rounded-[24px] border-2 border-dashed border-[#0B0E14]/40 bg-white/70 px-6 py-16 text-center">
                <ShieldCheck className="mx-auto h-11 w-11 text-[#0B0E14]/35" />
                <h3 className="mt-4 text-2xl font-black">مفيش أرقام محظورة</h3>
                <p className="mt-2 font-bold text-[#0B0E14]/60">الأرقام اللي هتتحظر من تبويب المستخدمين أو يدوياً هتظهر هنا.</p>
              </div>
            ) : (
              <div className="mt-6 grid gap-4 lg:grid-cols-2">
                {blocked.map((b) => (
                  <article key={b.id} className="flex flex-wrap items-center gap-4 rounded-[20px] border-2 border-[#0B0E14] bg-white p-5 shadow-[4px_4px_0_#0B0E14]">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border-2 border-[#0B0E14] bg-[#FFD9D0]"><Ban className="h-6 w-6 text-[#8F2408]" /></span>
                    <div className="min-w-0 flex-1">
                      <p dir="ltr" className="text-start font-mono text-lg font-bold">{b.phone}</p>
                      <p className="font-bold text-[#0B0E14]/55">{b.reason || "—"} · {when(b.createdAt)}</p>
                    </div>
                    <button onClick={() => unblockPhone(b.id)} className="rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-4 py-2.5 font-black shadow-[2px_2px_0_#0B0E14] transition hover:-translate-y-0.5">فك الحظر</button>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {tab === "orders" && <OrdersAdmin pin={authed} />}
        {tab === "store" && <ProductsAdmin pin={authed} />}
        {tab === "projects" && <ProjectsAdmin pin={authed} />}
        {tab === "messages" && (!msgs.length ? (
          <div className="mt-6 rounded-[24px] border-2 border-dashed border-[#0B0E14]/40 bg-white/70 px-6 py-16 text-center">
            <Inbox className="mx-auto h-11 w-11 text-[#0B0E14]/35" />
            <h3 className="mt-4 text-2xl font-black">مفيش رسايل لسه</h3>
            <p className="mt-2 font-bold text-[#0B0E14]/60">أسئلة زوار الموقع من نموذج التواصل هتظهر هنا.</p>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {msgs.map((m) => (
              <article key={m.id} className={`rounded-[20px] border-2 border-[#0B0E14] bg-white p-6 shadow-[4px_4px_0_#0B0E14] ${m.isRead === "no" ? "" : "opacity-75"}`}>
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-[#0B0E14] bg-[#7FD4F7] font-black">{m.name.trim()[0] || "؟"}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-black">{m.name}</p>
                    <p className="text-[13px] font-bold text-[#0B0E14]/50">{when(m.createdAt)}</p>
                  </div>
                  {m.isRead === "no" && <span className="rounded-full border-2 border-[#0B0E14] bg-[#0B7BC4] px-2.5 py-0.5 text-[12px] font-black text-white">جديدة</span>}
                </div>
                <p className="mt-4 min-h-[72px] font-semibold leading-8 text-[#0B0E14]/75">{m.message}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t-2 border-dashed border-[#0B0E14]/12 pt-4">
                  <a href={waLink(m.phone, `أهلاً ${m.name}، معاك يلا برمجة بخصوص رسالتك على الموقع.`)} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-3.5 py-2 font-black shadow-[2px_2px_0_#0B0E14]">
                    <MessageCircle className="h-4.5 w-4.5" /> رد واتساب
                  </a>
                  <span dir="ltr" className="font-mono text-[13px] font-bold text-[#0B0E14]/55">{m.phone}</span>
                  <span className="ms-auto flex gap-2">
                    {m.isRead === "no" && (
                      <button onClick={() => readMsg(m.id)} className="flex items-center gap-1 rounded-xl border-2 border-[#0B0E14] bg-white px-3 py-2 text-[14px] font-black hover:bg-[#E4F4FD]">
                        <CheckCheck className="h-4.5 w-4.5" /> اتقريت
                      </button>
                    )}
                    <button onClick={() => removeMsg(m.id)} aria-label="مسح الرسالة" className="grid h-10 w-10 place-items-center rounded-xl border-2 border-[#0B0E14] bg-white text-[#0B7BC4] hover:bg-[#FFD9D0]">
                      <Trash2 className="h-4.5 w-4.5" />
                    </button>
                  </span>
                </div>
              </article>
            ))}
          </div>
        ))}
      </div>
    </main>
  );
}
