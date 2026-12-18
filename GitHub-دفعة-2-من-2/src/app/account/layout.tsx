import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "حساب الطالب | يلا برمجة",
  robots: { index: false, follow: false },
};

export default function StudentAccountLayout({ children }: { children: ReactNode }) {
  return children;
}
