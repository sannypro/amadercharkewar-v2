import { RouteLoadError } from "@/components/site/RouteLoadError";
import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute } from "@tanstack/react-router";
import { FeatureGate } from "@/lib/controls";
import { PublishedList } from "@/components/site/PublishedList";
import { preload } from "@/lib/public-queries";
import { publishedQuery } from "@/lib/queries";

export const Route = createFileRoute("/news")({
  head: ({ matches }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return ({
    meta: [
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
      { title: text("routes.news.001", "স্থানীয় সংবাদ — আমাদের চরকেওয়ার") },
      { name: "description", content: text("routes.news.002", "চরকেওয়ারের খবরাখবর, উৎসসহ।") },
      { property: "og:title", content: text("routes.news.003", "স্থানীয় সংবাদ — আমাদের চরকেওয়ার") },
      { property: "og:description", content: text("routes.news.004", "চরকেওয়ারের খবরাখবর, উৎসসহ।") },
    ],
  }); },
  loader: ({ context }) => preload([context.queryClient.ensureQueryData(publishedQuery("news"))]),
  errorComponent: RouteLoadError,
  notFoundComponent: RouteLoadError,
  component: () => { const text = useContent(); return <FeatureGate flag="news" pageKey="news" title={text("routes.news.005", "সংবাদ")}><PublishedList table="news" title={text("routes.news.006", "স্থানীয় সংবাদ")} subtitle={text("routes.news.007", "চরকেওয়ারের খবরাখবর, উৎসসহ।")} empty={text("routes.news.008", "এখনো কোনো সংবাদ প্রকাশিত হয়নি")} /></FeatureGate>; },
});
