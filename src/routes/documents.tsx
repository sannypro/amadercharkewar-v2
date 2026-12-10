import { RouteLoadError } from "@/components/site/RouteLoadError";
import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute } from "@tanstack/react-router";
import { FeatureGate } from "@/lib/controls";
import { PublishedList } from "@/components/site/PublishedList";
import { preload } from "@/lib/public-queries";
import { publishedQuery } from "@/lib/queries";

export const Route = createFileRoute("/documents")({
  head: ({ matches }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return ({
    meta: [
      { title: text("routes.documents.001", "নথি ভাণ্ডার — আমাদের চরকেওয়ার") },
      { name: "description", content: text("routes.documents.002", "বাজেট, বরাদ্দ ও প্রকল্প সংক্রান্ত প্রকাশিত নথি।") },
      { property: "og:title", content: text("routes.documents.003", "নথি ভাণ্ডার — আমাদের চরকেওয়ার") },
      { property: "og:description", content: text("routes.documents.004", "বাজেট, বরাদ্দ ও প্রকল্প সংক্রান্ত প্রকাশিত নথি।") },
    ],
  }); },
  loader: ({ context }) => preload([context.queryClient.ensureQueryData(publishedQuery("documents"))]),
  errorComponent: RouteLoadError,
  notFoundComponent: RouteLoadError,
  component: () => { const text = useContent(); return <FeatureGate flag="documents" pageKey="documents" title={text("routes.documents.005", "নথি")}><PublishedList table="documents" title={text("routes.documents.006", "নথি ভাণ্ডার")} subtitle={text("routes.documents.007", "বাজেট, বরাদ্দ ও প্রকল্প সংক্রান্ত প্রকাশিত নথি।")} empty={text("routes.documents.008", "এখনো কোনো নথি প্রকাশিত হয়নি")} /></FeatureGate>; },
});
