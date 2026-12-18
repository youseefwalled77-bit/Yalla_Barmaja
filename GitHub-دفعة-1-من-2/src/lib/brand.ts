// هوية المنصة — عدّل القيم هنا لتنعكس على الموقع كله.
// قبل النشر: تأكد إن رقم الهاتف/واتساب والإيميل وروابط السوشيال صحيحة.
export const brand = {
  name: "يلا برمجة",
  english: "YALLA PROGRAMMING",
  logo: "/images/logo.png",
  instructorPhoto: "/images/instructor.jpg",
  instructorName: "مدرّس في يلا برمجة",
  instructorRole: "مدرّس برمجة ضمن فريق المنصة",
  // رقم التواصل الأساسي (نفس رقم المنصة المستخدم للتحويل/واتساب حالياً).
  phone: "+20 103 770 8275",
  phoneDisplay: "0103 770 8275",
  email: "hello@yallaprogramming.com",
  whatsapp: "https://wa.me/201037708275",
  paymentPhone: "01037708275",
  paymentPhoneDisplay: "0103 770 8275",
  // اترك الرابط فاضي "" لإخفاء الأيقونة من الفوتر.
  socials: {
    facebook: "",
    instagram: "",
    youtube: "",
  },
  announcement: "التسجيل مفتوح دلوقتي — والحصة التجريبية الأولى مجانية بالكامل",
};

export function whatsappLink(phone: string, text?: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = `20${digits.slice(1)}`;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
