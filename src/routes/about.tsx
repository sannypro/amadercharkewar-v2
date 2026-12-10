import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute } from "@tanstack/react-router";
import { StaticPage, meta } from "@/components/site/StaticPage";
import { DISCLAIMER } from "@/components/site/SiteLayout";

export const Route = createFileRoute("/about")({
  head: ({ matches }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return meta(text("routes.about.001", "আমাদের সম্পর্কে"), text("routes.about.002", "আমাদের চরকেওয়ার — চরকেওয়ার ইউনিয়নের একটি স্বাধীন নাগরিক উদ্যোগ।")); },
  component: () => { const text = useContent(); return (
    <StaticPage title={text("routes.about.003", "আমাদের সম্পর্কে")} subtitle={text("routes.about.004", "আমার ইউনিয়ন, আমার অধিকার")}>
      <p className="rounded-lg border-l-4 border-signal bg-card p-4 font-medium">{DISCLAIMER}</p>
      <p>{text("routes.about.005", "আমাদের চরকেওয়ার হলো মুন্সীগঞ্জ সদরের চরকেওয়ার ইউনিয়নের নাগরিকদের জন্য একটি স্বাধীন ডিজিটাল প্ল্যাটফর্ম। এর লক্ষ্য স্থানীয় সমস্যা তুলে ধরা, উন্নয়ন কাজের হিসাব সবার কাছে সহজলভ্য করা এবং জনপ্রতিনিধিদের সাথে নাগরিকদের সংযোগ বাড়ানো।")}</p>
      <h2>{text("routes.about.006", "আমাদের নীতি")}</h2>
      <ul>
        <li>{text("routes.about.007", "কোনো তথ্য বানানো হয় না; প্রতিটি তথ্যের উৎস ও যাচাই অবস্থা দেখানো হয়।")}</li>
        <li>{text("routes.about.008", "অভিযোগকারীর ব্যক্তিগত তথ্য কখনো প্রকাশ করা হয় না।")}</li>
        <li>{text("routes.about.009", "মডারেশনের আগে কোনো অভিযোগ প্রকাশিত হয় না।")}</li>
        <li>{text("routes.about.010", "প্রশাসনিক প্রতিটি পরিবর্তন অডিট লগে সংরক্ষিত থাকে।")}</li>
      </ul>
      <p className="text-sm text-muted-foreground">{text("routes.about.011", "এটি বর্তমানে বেটা সংস্করণে আছে।")}</p>
    </StaticPage>
  ); },
});
