import type { Metadata } from "next";
import InvoiceView from "@/components/InvoiceView";

export const metadata: Metadata = { title: "فاتورة اشتراك | يلا برمجة", robots: { index: false, follow: false } };

export default async function EnrollmentInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InvoiceView kind="enrollment" id={id} />;
}
