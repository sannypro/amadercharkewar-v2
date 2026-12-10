import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute } from "@tanstack/react-router";
import { FeatureGate } from "@/lib/controls";
import { Phone } from "lucide-react";
import { StaticPage, meta } from "@/components/site/StaticPage";



export const Route = createFileRoute("/emergency")({
  head: ({ matches }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return meta(text("routes.emergency.013", "জরুরি যোগাযোগ"), text("routes.emergency.014", "জাতীয় জরুরি হেল্পলাইন নম্বরসমূহ।")); },
  component: () => { const text = useContent(); const lines = [
  { n: text("routes.emergency.001", "999"), l: text("routes.emergency.002", "জাতীয় জরুরি সেবা (পুলিশ, ফায়ার সার্ভিস, অ্যাম্বুলেন্স)") },
  { n: text("routes.emergency.003", "333"), l: text("routes.emergency.004", "জাতীয় তথ্য বাতায়ন ও সরকারি সেবা") },
  { n: text("routes.emergency.005", "109"), l: text("routes.emergency.006", "নারী ও শিশু নির্যাতন প্রতিরোধ") },
  { n: text("routes.emergency.007", "1098"), l: text("routes.emergency.008", "শিশু সহায়তা") },
  { n: text("routes.emergency.009", "16263"), l: text("routes.emergency.010", "স্বাস্থ্য বাতায়ন") },
  { n: text("routes.emergency.011", "1090"), l: text("routes.emergency.012", "দুর্যোগের আগাম বার্তা") },
]; return (
    <FeatureGate flag="emergency" pageKey="emergency" title={text("routes.emergency.015", "জরুরি যোগাযোগ")}>
    <StaticPage title={text("routes.emergency.016", "জরুরি যোগাযোগ")} subtitle={text("routes.emergency.017", "জাতীয় হেল্পলাইন — বিনামূল্যে, ২৪ ঘণ্টা")}>
      <div className="grid gap-3 sm:grid-cols-2">
        {lines.map((x) => (
          <a key={x.n} href={`tel:${x.n}`} className="flex items-center gap-4 rounded-xl border bg-card p-4 hover:border-primary">
            <span className="grid size-11 place-items-center rounded-full bg-signal text-signal-foreground"><Phone className="size-5" /></span>
            <span><span className="block font-display text-2xl font-bold">{x.n}</span><span className="text-sm text-muted-foreground">{x.l}</span></span>
          </a>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">{text("routes.emergency.018", "ইউনিয়ন পর্যায়ের স্থানীয় নম্বরগুলো যাচাই করে পরে যুক্ত করা হবে।")}</p>
    </StaticPage>
    </FeatureGate>
  ); },
});
