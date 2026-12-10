import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute } from "@tanstack/react-router";
import { StaticPage, meta } from "@/components/site/StaticPage";
import { DISCLAIMER } from "@/components/site/SiteLayout";

export const Route = createFileRoute("/terms")({
  head: ({ matches }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return meta(text("routes.terms.001", "ব্যবহারের শর্ত"), text("routes.terms.002", "আমাদের চরকেওয়ার প্ল্যাটফর্ম ব্যবহারের শর্তাবলি।")); },
  component: () => { const text = useContent(); return (
    <StaticPage title={text("routes.terms.003", "ব্যবহারের শর্ত")}>
      <p className="font-medium">{DISCLAIMER}</p>
      <ul>
        <li>{text("routes.terms.004", "সত্য ও নির্ভুল তথ্য দিয়ে অভিযোগ বা প্রশ্ন করুন।")}</li>
        <li>{text("routes.terms.005", "কারো বিরুদ্ধে মানহানিকর, ঘৃণাসূচক বা মিথ্যা তথ্য দেওয়া যাবে না।")}</li>
        <li>{text("routes.terms.006", "মডারেটর যেকোনো অভিযোগ প্রকাশ না করার বা ব্যাখ্যাসহ প্রত্যাখ্যান করার অধিকার রাখেন।")}</li>
        <li>{text("routes.terms.007", "এখানে প্রকাশিত তথ্য সরকারি ঘোষণা নয়; সরকারি সিদ্ধান্তের জন্য সংশ্লিষ্ট দপ্তরে যোগাযোগ করুন।")}</li>
      </ul>
    </StaticPage>
  ); },
});
