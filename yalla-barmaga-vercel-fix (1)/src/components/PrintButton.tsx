"use client";

export default function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="rounded-xl bg-brand px-5 py-3 font-black text-onbrand transition hover:bg-branddeep"
    >
      طباعة / PDF
    </button>
  );
}
