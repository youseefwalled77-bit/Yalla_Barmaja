import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Card, Code } from "@/components/ui";

export default function CoursesPage() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-24 text-center">
        <div className="mx-auto w-fit rounded-3xl border border-line bg-panel p-6 glow">
          <Code>{"</>"}</Code>
        </div>
        <h1 className="mt-6 text-4xl font-black sm:text-5xl">الكورسات قريبًا</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-mut">
          الكورسات المسجلة لسه مش متاحة دلوقتي — شغالين عليها عشان تطلع بأحسن جودة.
          حاليًا كل الحصص بتكون لايف على Google Meet ومفيش أي شراء من الصفحة دي.
        </p>
        <p className="mt-6 text-sm text-mut">
          عايز تبدأ فورًا؟{" "}
          <a href="/register" className="font-black text-branddeep underline-offset-4 hover:underline">
            احجز حصتك المجانية
          </a>
        </p>
        <Card className="mt-10 text-right">
          <h2 className="font-black text-ink">هيكون فيه إيه في الكورسات؟</h2>
          <ul className="mt-3 space-y-2 text-sm text-mut">
            <li>• فيديوهات مرتبة خطوة بخطوة من الصفر.</li>
            <li>• تمارين ومشروعات بعد كل وحدة.</li>
            <li>• شهادة إتمام لما تخلص الكورس.</li>
          </ul>
        </Card>
      </main>
      <Footer />
    </>
  );
}
