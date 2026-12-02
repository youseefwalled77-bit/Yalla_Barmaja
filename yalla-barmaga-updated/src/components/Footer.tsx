import Link from "next/link";
import Logo from "./Logo";
import { SUPPORT_PHONE, SUPPORT_WA, waUrl } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-panel">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-3">
            <Logo size={52} />
            <span className="text-2xl font-black">
              يلا <span className="text-branddeep">برمجه</span>
            </span>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-mut">
            منصة مصرية لتعليم البرمجة والذكاء الاصطناعي لطلاب المدارس — حصص لايف على
            Google Meet ومتابعة حقيقية وتقرير دوري لولي الأمر.
          </p>
        </div>
        <nav aria-label="روابط">
          <h3 className="mb-3 font-black text-ink">روابط سريعة</h3>
          <ul className="space-y-2 text-sm text-mut">
            <li><Link className="hover:text-branddeep" href="/teacher">المدرس</Link></li>
            <li><Link className="hover:text-branddeep" href="/books">متجر الكتب</Link></li>
            <li><Link className="hover:text-branddeep" href="/courses">الكورسات</Link></li>
            <li><Link className="hover:text-branddeep" href="/register">إنشاء حساب</Link></li>
          </ul>
        </nav>
        <div>
          <h3 className="mb-3 font-black text-ink">الدعم والتواصل</h3>
          <ul className="space-y-2 text-sm text-mut">
            <li>
              اتصل أو واتساب:{" "}
              <a className="font-mono font-black text-branddeep hover:underline" dir="ltr" href={`tel:+${SUPPORT_WA}`}>
                {SUPPORT_PHONE}
              </a>
            </li>
            <li>
              <a
                className="font-black text-branddeep hover:underline"
                href={waUrl(SUPPORT_WA, "السلام عليكم، عندي استفسار")}
                target="_blank"
                rel="noopener noreferrer"
              >
                ابعتلنا على واتساب
              </a>
            </li>
            <li>مصر — أونلاين بالكامل</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line py-4 text-center text-xs text-mut">
        © {new Date().getFullYear()} يلا برمجه — كل الحقوق محفوظة.
      </div>
    </footer>
  );
}
