import type { Metadata } from "next";
import InvoiceView from "@/components/InvoiceView";

export const metadata: Metadata = { title: "فاتورة طلب | يلا برمجة", robots: { index: false, follow: false } };

export default async function OrderInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InvoiceView kind="order" id={id} />;
}
