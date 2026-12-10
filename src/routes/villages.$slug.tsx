import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute, Link } from "@tanstack/react-router";
import { FeatureGate } from "@/lib/controls";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Container, EmptyState, PageHeader } from "@/components/site/SiteLayout";
import { Badge } from "@/components/ui/badge";
import { bnDate, bnNum, statusLabel, verificationLabel } from "@/lib/bn";
import { publicComplaintsQuery } from "@/lib/queries";

export const Route = createFileRoute("/villages/$slug")({
  head: ({ matches }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return ({
    meta: [
      { title: text("routes.villages.slug.001", "গ্রামের তথ্য — আমাদের চরকেওয়ার") },
      { name: "description", content: text("routes.villages.slug.002", "চরকেওয়ার ইউনিয়নের গ্রামভিত্তিক তথ্য, অভিযোগ ও উন্নয়ন প্রকল্প।") },
      { property: "og:title", content: text("routes.villages.slug.003", "গ্রামের তথ্য — আমাদের চরকেওয়ার") },
      { property: "og:description", content: text("routes.villages.slug.004", "গ্রামভিত্তিক তথ্য, অভিযোগ ও উন্নয়ন প্রকল্প।") },
    ],
  }); },
  component: () => { const text = useContent(); return <FeatureGate flag="villages" pageKey="villages" title={text("routes.villages.slug.005", "গ্রাম")}><VillagePage /></FeatureGate>; },
});

function VillagePage() { const text = useContent(); 
  const { slug } = Route.useParams();
  const village = useQuery({
    queryKey: ["village", slug],
    queryFn: async () => {
      const { data, error } = await supabase.from("villages").select("*, wards(number)").eq("slug", slug).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const v = village.data;
  const complaints = useQuery({ ...publicComplaintsQuery(v?.id), enabled: !!v?.id });
  const projects = useQuery({
    queryKey: ["village-projects", v?.id],
    enabled: !!v?.id,
    queryFn: async () => (await supabase.from("projects").select("id,title,status").eq("village_id", v!.id).eq("is_published", true)).data ?? [],
  });

  if (village.isLoading) return <Container><p className="text-muted-foreground">{text("routes.villages.slug.006", "লোড হচ্ছে…")}</p></Container>;
  if (!v) return <Container><EmptyState title={text("routes.villages.slug.007", "গ্রামটি পাওয়া যায়নি")} /><Link to="/villages" className="mt-4 inline-block text-primary">{text("routes.villages.slug.008", "সকল গ্রাম")}</Link></Container>;

  const info = [
    { k: text("routes.villages.slug.009", "পরিচিতি"), v: v.description },
    { k: text("routes.villages.slug.010", "সরকারি সুবিধা"), v: v.public_facilities },
    { k: text("routes.villages.slug.011", "শিক্ষা প্রতিষ্ঠান"), v: v.education },
    { k: text("routes.villages.slug.012", "স্বাস্থ্যসেবা"), v: v.health },
    { k: text("routes.villages.slug.013", "অবকাঠামো"), v: v.infrastructure },
  ];

  return (
    <>
      <PageHeader title={v.name_bn} subtitle={`${text('routes.villages.slug.014','ওয়ার্ড ')}${bnNum(v.wards?.number)}${text('routes.villages.slug.015',' · চরকেওয়ার ইউনিয়ন')}`}>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <Badge variant="secondary">{verificationLabel[v.verification_status]}</Badge>
          <span className="opacity-80">{text("routes.villages.slug.016", "সর্বশেষ হালনাগাদ: ")}{bnDate(v.updated_at)}</span>
        </div>
      </PageHeader>
      <Container>
        <div className="grid gap-3 md:grid-cols-2">
          {info.map((i) => (
            <div key={i.k} className="rounded-xl border bg-card p-4">
              <p className="text-sm font-semibold text-primary-deep">{i.k}</p>
              <p className="mt-1 text-sm text-muted-foreground">{i.v || text("routes.villages.slug.017", "যাচাইকৃত তথ্য এখনো যুক্ত হয়নি।")}</p>
            </div>
          ))}
        </div>
        {v.source_url && (
          <p className="mt-3 text-xs text-muted-foreground">
            {text("routes.villages.slug.018", "উৎস: ")}<a href={v.source_url} target="_blank" rel="noreferrer" className="underline">{v.source_url}</a>
          </p>
        )}

        <h2 className="mt-10 mb-3 text-xl font-bold">{text("routes.villages.slug.019", "প্রকাশিত অভিযোগ")}</h2>
        {complaints.data?.length ? (
          <ul className="space-y-2">
            {complaints.data.map((c) => (
              <li key={c.id} className="rounded-lg border bg-card p-3">
                <p className="font-medium">{c.title}</p>
                <p className="text-xs text-muted-foreground">{c.category} · {statusLabel[c.status]} · {bnDate(c.created_at)}</p>
              </li>
            ))}
          </ul>
        ) : <EmptyState title={text("routes.villages.slug.020", "এই গ্রামের কোনো অভিযোগ এখনো প্রকাশিত হয়নি")} />}

        <h2 className="mt-10 mb-3 text-xl font-bold">{text("routes.villages.slug.021", "উন্নয়ন প্রকল্প")}</h2>
        {projects.data?.length ? (
          <ul className="space-y-2">{projects.data.map((p) => <li key={p.id} className="rounded-lg border bg-card p-3">{p.title}</li>)}</ul>
        ) : <EmptyState title={text("routes.villages.slug.022", "যাচাইকৃত প্রকল্পের তথ্য নেই")} />}

        <h2 className="mt-10 mb-3 text-xl font-bold">{text("routes.villages.slug.023", "যাচাইকৃত ছবি")}</h2>
        <EmptyState title={text("routes.villages.slug.024", "এখনো কোনো যাচাইকৃত ছবি নেই")} />
      </Container>
    </>
  );
}
