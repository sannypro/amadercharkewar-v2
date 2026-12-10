import { useContent } from '@/lib/cms/ContentProvider';
import { useSuspenseQuery } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { publishedQuery } from "@/lib/queries";
import { Container, EmptyState, PageHeader } from "./SiteLayout";
import { bnDate } from "@/lib/bn";
import { Loading, ErrorState } from "./States";
import { Link } from '@tanstack/react-router';

export function PublishedList({ table, title, subtitle, empty }: { table: "notices" | "news" | "documents"; title: string; subtitle: string; empty: string }) { const text = useContent(); 
  const { data, isLoading, isError, refetch } = useSuspenseQuery(publishedQuery(table));
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      <Container>
        {isLoading ? <><p className="sr-only">{text("components.site.PublishedList.001", "লোড হচ্ছে…")}</p><Loading rows={4} /></> : isError ? <ErrorState onRetry={() => refetch()} /> : data?.length ? (
          <ul className="space-y-3">
            {data.map((d) => {
              const link = d.file_url ?? d.source_url;
              return (
                <li key={d.id} className="overflow-hidden rounded-lg border bg-card p-4">
                  {d.featured_image && <img src={d.featured_image} alt={d.title} loading="lazy" className="mb-4 aspect-video w-full rounded object-cover" />}
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold">{table === 'news' ? <Link to="/news/$slug" params={{slug:d.slug??d.id}}>{d.title}</Link> : d.title}</p>
                    {d.is_demo && <span className="rounded bg-warning/30 px-2 text-xs">{text("components.site.PublishedList.002", "নমুনা তথ্য")}</span>}
                  </div>
                  {(d.summary??d.body) && <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{d.summary??d.body}</p>}
                  {table==='news'&&<p className="mt-2 text-xs text-muted-foreground">{d.source_name} · সর্বশেষ আপডেট {bnDate(d.updated_at)}{d.ai_assisted?' · AI সহায়তায় প্রস্তুত':''}</p>}
                  <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                    <span>{bnDate(d.published_at ?? d.created_at)}</span>
                    {link && <a href={link} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-primary">{text("components.site.PublishedList.003", "উৎস ")}<ExternalLink className="size-3" /></a>}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : <EmptyState title={empty} />}
      </Container>
    </>
  );
}
