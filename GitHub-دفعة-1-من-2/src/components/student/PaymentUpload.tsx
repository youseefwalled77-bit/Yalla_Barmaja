"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, Copy, Check, ImagePlus, LoaderCircle, Phone, ReceiptText, ShieldCheck, Upload } from "lucide-react";
import { brand } from "@/lib/brand";
import { money } from "@/lib/courses";
import { paymentLabels, type PaymentStatus } from "@/lib/payment";

async function fileToPayload(file: File): Promise<{ mime: string; data: string }> {
  const dataUrl: string = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("تعذّر قراءة الصورة"));
    reader.readAsDataURL(file);
  });

  if (file.type === "image/png" && file.size < 1_200_000) {
    return { mime: "image/png", data: dataUrl.split(",")[1] };
  }

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = document.createElement("img");
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("الصورة مش صالحة"));
    img.src = dataUrl;
  });

  const maxSide = 1400;
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return { mime: "image/jpeg", data: canvas.toDataURL("image/jpeg", 0.86).split(",")[1] };
}

export default function PaymentUpload({
  enrollmentId,
  apiUrl,
  code,
  phone,
  amount,
  paymentStatus,
  senderNumber = "",
  submittedAt = null,
  note = "",
  hasProof = false,
  onUploaded,
}: {
  enrollmentId: number;
  apiUrl?: string;
  code?: string;
  phone?: string;
  amount?: number;
  paymentStatus: PaymentStatus;
  senderNumber?: string;
  submittedAt?: string | null;
  note?: string;
  hasProof?: boolean;
  onUploaded?: () => void;
}) {
  const [sender, setSender] = useState(senderNumber);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [copied, setCopied] = useState(false);
  const [localStatus, setLocalStatus] = useState<PaymentStatus>(paymentStatus);

  useEffect(() => {
    const timer = window.setTimeout(() => { setLocalStatus(paymentStatus); setSender(senderNumber || ""); }, 0);
    return () => window.clearTimeout(timer);
  }, [paymentStatus, senderNumber]);

  useEffect(() => {
    if (!file) return;
    let url = "";
    const timer = window.setTimeout(() => { url = URL.createObjectURL(file); setPreview(url); }, 0);
    return () => { window.clearTimeout(timer); if (url) URL.revokeObjectURL(url); };
  }, [file]);

  const isOrder = Boolean(apiUrl);
  const statusInfo = paymentLabels[localStatus] || paymentLabels.not_submitted;
  const submittedLabel = submittedAt
    ? new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(submittedAt))
    : "";

  async function submit() {
    setError("");
    setSuccess("");
    if (sender.replace(/\D/g, "").length < 10) return setError("اكتب رقم المرسل اللي حوّلت منه بشكل صحيح");
    if (!file) return setError("اختار صورة التحويل الأول");
    setBusy(true);
    try {
      const payload = await fileToPayload(file);
      const response = await fetch(apiUrl || `/api/enrollments/${enrollmentId}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senderNumber: sender, mime: payload.mime, data: payload.data, code, phone }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "تعذّر رفع الإثبات");
      setLocalStatus("pending_review");
      setSuccess(isOrder ? "تم رفع الإثبات. طلبك بقى قيد تأكيد الدفع." : "تم رفع الإثبات. الكورس اتفتح دلوقتي لحد ما نأكّد الدفع.");
      setFile(null);
      onUploaded?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "حصلت مشكلة وإحنا بنرفع الإثبات");
    } finally {
      setBusy(false);
    }
  }

  if (localStatus === "confirmed") {
    return (
      <div className="rounded-2xl border-2 border-[#0B0E14] bg-[#D9F0FC] p-5">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8]"><BadgeCheck className="h-6 w-6" /></span>
          <div>
            <h3 className="text-lg font-black">الدفع مؤكّد</h3>
            <p className="mt-1 font-semibold leading-7 text-[#0B0E14]/65">{isOrder ? "طلبك مؤكّد وهنجهّزه للتوصيل داخل جنوب سيناء." : "الكورس مفتوح على حسابك بالكامل. تقدر تتابع الدروس والتقدم من لوحة الكورس."}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border-2 border-[#0B0E14] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border-2 border-[#0B0E14] bg-[#D9F0FC]"><ReceiptText className="h-6 w-6" /></span>
          <div>
            <h3 className="text-lg font-black">إثبات التحويل</h3>
            <p className="mt-1 max-w-xl font-semibold leading-7 text-[#0B0E14]/60">
              حوّل على الرقم ده، وبعدين ارفع صورة التحويل ورقم المرسل. {isOrder ? "هنراجع الدفع ونجهّز طلبك للتوصيل." : "أول ما ترفعهم، الكورس هيتفتح لحد ما نأكّد الدفع."}
            </p>
          </div>
        </div>
        <span className="rounded-full border-2 border-[#0B0E14] px-3 py-1 text-[13px] font-black" style={{ background: statusInfo.color }}>{statusInfo.label}</span>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border-2 border-[#0B0E14]/10 bg-[#F5FAFF] p-4">
          <p className="flex items-center gap-2 text-[13px] font-extrabold text-[#0B0E14]/50"><Phone className="h-4 w-4" /> رقم الاستلام</p>
          <div className="mt-1 flex items-center gap-2">
            <p dir="ltr" className="font-mono text-xl font-bold tracking-wide">{brand.paymentPhoneDisplay}</p>
            <button
              type="button"
              onClick={() => { navigator.clipboard?.writeText(brand.paymentPhone); setCopied(true); setTimeout(() => setCopied(false), 1400); }}
              aria-label="انسخ رقم الاستلام"
              className="grid h-8 w-8 place-items-center rounded-lg border-2 border-[#0B0E14] bg-white transition hover:-translate-y-0.5"
            >
              {copied ? <Check className="h-4 w-4 text-[#0B7BC4]" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
          {amount ? <p className="mt-1 font-bold text-[#0B0E14]/55">المبلغ: <span className="font-black text-[#0B0E14]">{money(amount)} ج.م</span></p> : null}
        </div>
        <div className="rounded-xl border-2 border-[#0B0E14]/10 bg-[#F5FAFF] p-4">
          <p className="flex items-center gap-2 text-[13px] font-extrabold text-[#0B0E14]/50"><ShieldCheck className="h-4 w-4" /> حالة الرفع</p>
          <p className="mt-1 font-black leading-7">
            {localStatus === "pending_review" ? "اترفع ومستني تأكيد الإدارة" : localStatus === "rejected" ? "محتاج رفع جديد" : hasProof ? "الصورة مرفوعة" : "لسه مرفعش حاجة"}
          </p>
          {submittedLabel && <p className="text-[13px] font-bold text-[#0B0E14]/50">اترفع: {submittedLabel}</p>}
        </div>
      </div>

      {localStatus === "rejected" && note && (
        <p className="mt-4 rounded-xl border-2 border-[#0B0E14] bg-[#FFE1E3] px-4 py-3 font-bold leading-7 text-[#941E35]">{note}</p>
      )}
      {localStatus === "pending_review" && (
        <p className="mt-4 rounded-xl border-2 border-[#0B0E14]/10 bg-[#D9F0FC] px-4 py-3 font-bold leading-7 text-[#0B0E14]/75">{isOrder ? "طلبك بقى قيد تأكيد الدفع. لو حابب، تقدر ترفع صورة جديدة." : "الكورس مفتوح دلوقتي لحد ما نأكّد الدفع. لو حابب، تقدر ترفع صورة جديدة."}</p>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-[14px] font-extrabold" htmlFor={`sender-${enrollmentId}`}>رقم المرسل اللي حوّلت منه</label>
          <input
            id={`sender-${enrollmentId}`}
            className="w-full rounded-xl border-2 border-[#0B0E14] bg-white px-4 py-3 font-mono font-bold outline-none placeholder:text-[#0B0E14]/35 focus:shadow-[3px_3px_0_#0B0E14]"
            dir="ltr"
            style={{ textAlign: "right" }}
            inputMode="tel"
            placeholder="01xxxxxxxxx"
            value={sender}
            onChange={(event) => setSender(event.target.value)}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-[14px] font-extrabold" htmlFor={`proof-${enrollmentId}`}>صورة التحويل</label>
          <label htmlFor={`proof-${enrollmentId}`} className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-[#0B0E14]/35 bg-[#F5FAFF] px-4 py-3 font-black transition hover:border-[#0B7BC4] hover:bg-[#E4F4FD]">
            <ImagePlus className="h-6 w-6 shrink-0 text-[#0B7BC4]" />
            <span className="min-w-0">
              <span className="block truncate">{file ? file.name : hasProof ? "الصورة مرفوعة — اختار صورة جديدة" : "اختار صورة التحويل"}</span>
              <span className="block text-[12px] font-bold text-[#0B0E14]/50">JPG أو PNG أو WebP · لحد 5 ميجا</span>
            </span>
          </label>
          <input id={`proof-${enrollmentId}`} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => setFile(event.target.files?.[0] || null)} />
        </div>
      </div>

      {preview && (
        <div className="mt-4 overflow-hidden rounded-2xl border-2 border-[#0B0E14] bg-[#0B0E14]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="معاينة صورة التحويل" className="max-h-72 w-full object-contain" />
        </div>
      )}

      {error && <p role="alert" className="mt-4 rounded-xl border-2 border-[#0B0E14] bg-[#FFE1E3] px-4 py-3 font-bold text-[#941E35]">{error}</p>}
      {success && <p role="status" className="mt-4 rounded-xl border-2 border-[#0B0E14] bg-[#D9F0FC] px-4 py-3 font-bold text-[#0B0E14]">{success}</p>}

      <button onClick={submit} disabled={busy} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#0B0E14] bg-[#22ACE8] px-5 py-3.5 font-black shadow-[3px_3px_0_#0B0E14] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60">
        {busy ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
        {busy ? "بنرفع الإثبات..." : localStatus === "pending_review" ? "استبدل الإثبات" : isOrder ? "ارفع إثبات الدفع" : "ارفع الإثبات وافتح الكورس"}
      </button>
    </div>
  );
}
