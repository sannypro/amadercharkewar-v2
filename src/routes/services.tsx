import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute } from "@tanstack/react-router";
import { FeatureGate } from "@/lib/controls";
import { FileText } from "lucide-react";
import { StaticPage, meta } from "@/components/site/StaticPage";



export const Route = createFileRoute("/services")({
  head: ({ matches }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return meta(text("routes.services.017", "নাগরিক সেবা"), text("routes.services.018", "চরকেওয়ার ইউনিয়নে পাওয়া যায় এমন নাগরিক সেবার তথ্য।")); },
  component: () => { const text = useContent(); const services = [
  { t: text("routes.services.001", "জন্ম নিবন্ধন"), d: text("routes.services.002", "শিশুর জন্ম নিবন্ধন ও সংশোধন। অনলাইন আবেদন: bdris.gov.bd") },
  { t: text("routes.services.003", "মৃত্যু নিবন্ধন"), d: text("routes.services.004", "মৃত ব্যক্তির মৃত্যু নিবন্ধন সনদ। অনলাইন আবেদন: bdris.gov.bd") },
  { t: text("routes.services.005", "নাগরিকত্ব সনদ"), d: text("routes.services.006", "ইউনিয়ন পরিষদ থেকে প্রদত্ত নাগরিকত্ব/চারিত্রিক সনদ।") },
  { t: text("routes.services.007", "ওয়ারিশ সনদ"), d: text("routes.services.008", "উত্তরাধিকারীদের তালিকাসহ ওয়ারিশ সনদ।") },
  { t: text("routes.services.009", "ট্রেড লাইসেন্স"), d: text("routes.services.010", "ইউনিয়ন এলাকায় ব্যবসা পরিচালনার লাইসেন্স।") },
  { t: text("routes.services.011", "বয়স্ক ভাতা"), d: text("routes.services.012", "সমাজসেবা অধিদপ্তরের বয়স্ক ভাতা কর্মসূচি।") },
  { t: text("routes.services.013", "বিধবা ভাতা"), d: text("routes.services.014", "বিধবা ও স্বামী নিগৃহীতা মহিলা ভাতা।") },
  { t: text("routes.services.015", "প্রতিবন্ধী ভাতা"), d: text("routes.services.016", "প্রতিবন্ধী ব্যক্তিদের জন্য ভাতা কর্মসূচি।") },
]; return (
    <FeatureGate flag="services" pageKey="services" title={text("routes.services.019", "নাগরিক সেবা")}>
    <StaticPage title={text("routes.services.020", "নাগরিক সেবা")} subtitle={text("routes.services.021", "প্রয়োজনীয় কাগজপত্র, আবেদন প্রক্রিয়া ও সরকারি ফি যাচাই করে যুক্ত করা হচ্ছে।")}>
      <div className="grid gap-3 sm:grid-cols-2">
        {services.map((s) => (
          <div key={s.t} className="rounded-xl border bg-card p-4">
            <div className="flex items-center gap-2"><FileText className="size-5 text-primary" /><p className="font-semibold">{s.t}</p></div>
            <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
            <p className="mt-2 text-xs text-muted-foreground">{text("routes.services.022", "ফি: যাচাইকৃত সরকারি ফি এখনো যুক্ত হয়নি — ইউনিয়ন পরিষদে জেনে নিন।")}</p>
          </div>
        ))}
      </div>
    </StaticPage>
    </FeatureGate>
  ); },
});
