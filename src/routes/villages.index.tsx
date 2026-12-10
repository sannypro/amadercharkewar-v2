import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loading } from "@/components/site/States";
import { FeatureGate } from "@/lib/controls";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Container, PageHeader } from "@/components/site/SiteLayout";
import { villagesQuery } from "@/lib/queries";
import { bnNum, verificationLabel } from "@/lib/bn";

export const Route = createFileRoute("/villages/")({
  validateSearch: (s: Record<string, unknown>): { q?: string } => (typeof s["q"] === "string" ? { q: s["q"] } : {}),
  head: ({ matches }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return ({
    meta: [
      { title: text("routes.villages.index.001", "সকল গ্রাম — আমাদের চরকেওয়ার") },
      { name: "description", content: text("routes.villages.index.002", "চরকেওয়ার ইউনিয়নের ওয়ার্ডভিত্তিক গ্রাম তালিকা।") },
      { property: "og:title", content: text("routes.villages.index.003", "চরকেওয়ারের সকল গ্রাম") },
      { property: "og:description", content: text("routes.villages.index.004", "চরকেওয়ার ইউনিয়নের ওয়ার্ডভিত্তিক গ্রাম তালিকা।") },
    ],
  }); },
  component: () => { const text = useContent(); return <FeatureGate flag="villages" pageKey="villages" title={text("routes.villages.index.005", "গ্রাম")}><Villages /></FeatureGate>; },
});

function Villages() { const text = useContent(); 
  const { q: initial = "" } = Route.useSearch();
  const [q, setQ] = useState(initial);
  const { data, isLoading } = useQuery(villagesQuery);
  const filtered = (data ?? []).filter((v) => !q || v.name_bn.includes(q.trim()));
  const byWard = new Map<number, typeof filtered>();
  filtered.forEach((v) => {
    const w = v.wards?.number ?? 0;
    byWard.set(w, [...(byWard.get(w) ?? []), v]);
  });

  return (
    <>
      <PageHeader title={text("routes.villages.index.006", "গ্রাম পরিচিতি")} subtitle={text("routes.villages.index.007", "প্রাথমিক তালিকা ইউনিয়নের সরকারি বাতায়নে প্রকাশিত গ্রামের নাম অনুযায়ী তৈরি। যাচাই চলমান।")}>
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={text("routes.villages.index.008", "গ্রামের নাম লিখুন…")} className="mt-5 max-w-md bg-background text-foreground" />
      </PageHeader>
      <Container>
        {isLoading && <Loading rows={4} />}
        <div className="space-y-6">
          {[...byWard.entries()].map(([ward, list]) => (
            <section key={ward}>
              <h2 className="mb-2 text-lg font-bold text-primary-deep">{text("routes.villages.index.009", "ওয়ার্ড ")}{bnNum(ward)}</h2>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((v) => (
                  <Link key={v.id} to="/villages/$slug" params={{ slug: v.slug }} className="flex items-center gap-3 rounded-xl border bg-card p-4 hover:border-primary">
                    <MapPin className="size-5 text-primary" />
                    <div>
                      <p className="font-semibold">{v.name_bn}</p>
                      <p className="text-xs text-muted-foreground">{verificationLabel[v.verification_status]}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
          {!isLoading && filtered.length === 0 && <p className="text-muted-foreground">{text("routes.villages.index.010", "কোনো গ্রাম পাওয়া যায়নি।")}</p>}
        </div>
      </Container>
    </>
  );
}
