import { RouteLoadError } from "@/components/site/RouteLoadError";
import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loading, ErrorState } from "@/components/site/States";
import { preload } from "@/lib/public-queries";
import { FeatureGate } from "@/lib/controls";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Container, EmptyState, PageHeader } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { publicComplaintsQuery } from "@/lib/queries";
import { bnDate, statusLabel } from "@/lib/bn";

export const Route = createFileRoute("/complaints/")({
  head: ({ matches }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: text("routes.complaints.index.001", "নাগরিক অভিযোগ — আমাদের চরকেওয়ার") },
      { name: "description", content: text("routes.complaints.index.002", "মডারেশনের পর প্রকাশিত চরকেওয়ার ইউনিয়নের নাগরিক অভিযোগসমূহ।") },
      { property: "og:title", content: text("routes.complaints.index.003", "নাগরিক অভিযোগ") },
      { property: "og:description", content: text("routes.complaints.index.004", "প্রকাশিত অভিযোগ ও তাদের বর্তমান অবস্থা।") },
    ],
  }); },
  loader: ({ context }) => preload([context.queryClient.ensureQueryData(publicComplaintsQuery())]),
  errorComponent: RouteLoadError,
  notFoundComponent: RouteLoadError,
  component: () => { const text = useContent(); return <FeatureGate flag="public_complaints" title={text("routes.complaints.index.005", "প্রকাশিত অভিযোগ")}><Complaints /></FeatureGate>; },
});

function Complaints() { const text = useContent(); 
  const { data, isLoading, isError, refetch } = useSuspenseQuery(publicComplaintsQuery());
  return (
    <>
      <PageHeader title={text("routes.complaints.index.006", "নাগরিক অভিযোগ")} subtitle={text("routes.complaints.index.007", "শুধুমাত্র অভিযোগকারীর সম্মতি ও মডারেশনের পর অভিযোগ প্রকাশিত হয়।")}>
        <Button asChild variant="signal" className="mt-5"><Link to="/complaints/new">{text("routes.complaints.index.008", "নতুন অভিযোগ")}</Link></Button>
      </PageHeader>
      <Container>
        {isLoading ? <Loading rows={4} /> : isError ? <ErrorState onRetry={() => refetch()} /> : data?.length ? (
          <ul className="space-y-3">
            {data.map((c) => (
              <li key={c.id} className="rounded-xl border bg-card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs">{statusLabel[c.status]}</span>
                  <span className="text-xs text-muted-foreground">{c.category}</span>
                </div>
                <p className="mt-2 font-semibold">{c.title}</p>
                <p className="text-xs text-muted-foreground">{c.villages?.name_bn} · {bnDate(c.created_at)}</p>
              </li>
            ))}
          </ul>
        ) : <EmptyState title={text("routes.complaints.index.009", "এখনো কোনো অভিযোগ প্রকাশিত হয়নি")} />}
      </Container>
    </>
  );
}
