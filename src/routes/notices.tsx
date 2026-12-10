import { RouteLoadError } from "@/components/site/RouteLoadError";
import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute } from "@tanstack/react-router";
import { FeatureGate } from "@/lib/controls";
import { PublishedList } from "@/components/site/PublishedList";
import { preload } from "@/lib/public-queries";
import { publishedQuery } from "@/lib/queries";

export const Route = createFileRoute("/notices")({
  head: ({ matches }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return ({
    meta: [
      { title: text("routes.notices.001", "নোটিশ — আমাদের চরকেওয়ার") },
      { name: "description", content: text("routes.notices.002", "ইউনিয়ন ও সংশ্লিষ্ট দপ্তরের যাচাইকৃত নোটিশ।") },
      { property: "og:title", content: text("routes.notices.003", "নোটিশ — আমাদের চরকেওয়ার") },
      { property: "og:description", content: text("routes.notices.004", "ইউনিয়ন ও সংশ্লিষ্ট দপ্তরের যাচাইকৃত নোটিশ।") },
    ],
  }); },
  loader: ({ context }) => preload([context.queryClient.ensureQueryData(publishedQuery("notices"))]),
  errorComponent: RouteLoadError,
  notFoundComponent: RouteLoadError,
  component: () => { const text = useContent(); return <FeatureGate flag="notices" pageKey="notices" title={text("routes.notices.005", "নোটিশ")}><PublishedList table="notices" title={text("routes.notices.006", "নোটিশ")} subtitle={text("routes.notices.007", "ইউনিয়ন ও সংশ্লিষ্ট দপ্তরের যাচাইকৃত নোটিশ।")} empty={text("routes.notices.008", "এখনো কোনো নোটিশ প্রকাশিত হয়নি")} /></FeatureGate>; },
});
