import { brand } from "./brand";

export type PaymentStatus = "not_submitted" | "pending_review" | "confirmed" | "rejected";

export const paymentLabels: Record<PaymentStatus, { label: string; color: string }> = {
  not_submitted: { label: "لسه مرفعش إثبات الدفع", color: "#FFE1E3" },
  pending_review: { label: "اترفع، ومستني التأكيد", color: "#D9F0FC" },
  confirmed: { label: "الدفع مؤكّد", color: "#22ACE8" },
  rejected: { label: "الدفع محتاج تعديل", color: "#FFE1E3" },
};

export function normalizePaymentStatus(value: unknown): PaymentStatus | null {
  return value === "not_submitted" || value === "pending_review" || value === "confirmed" || value === "rejected"
    ? value
    : null;
}

export function canAccessCourse(enrollment: {
  bookingType: string;
  status: string;
  paymentStatus: string;
}) {
  if (enrollment.bookingType !== "course" || enrollment.status === "cancelled") return false;
  if (enrollment.paymentStatus === "pending_review" || enrollment.paymentStatus === "confirmed") return true;
  // Legacy enrollments confirmed before payment proofs existed.
  return enrollment.status === "confirmed" && enrollment.paymentStatus === "not_submitted";
}

export function paymentAccessReason(enrollment: { bookingType: string; paymentStatus: string }) {
  if (enrollment.bookingType === "trial") {
    return "الحصة التجريبية مش بتفتح متابعة كل الدروس. اشترك في الكورس عشان تتابع تقدمك كامل.";
  }
  if (enrollment.paymentStatus === "rejected") {
    return "الدفع محتاج تعديل. ارفع صورة التحويل ورقم المرسل مرة كمان عشان يتفتح الكورس.";
  }
  return `حوّل على الرقم ${brand.paymentPhoneDisplay}، وارفع صورة التحويل ورقم المرسل. أول ما ترفعهم، الكورس هيتفتح لحد ما نأكّد الدفع.`;
}
