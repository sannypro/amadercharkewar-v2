import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute, Link } from '@tanstack/react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { emptySearch, searchPage, searchQuery, type SearchHit } from '@/lib/phase5/search-query';
import { Container, PageHeader } from '@/components/site/SiteLayout';
import { CivicError } from '@/components/site/CivicViews';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { meta } from '@/components/site/StaticPage';

export const Route = createFileRoute('/search')({
  validateSearch: (s: Record<string, unknown>): { q?: string; page?: number } => ({
    q: typeof s['q'] === 'string' ? s['q'] : '',
    page: searchPage(s['page']),
  }),
  // No loaderDeps: changing the query must not suspend (and blur) the search box; the query cache refreshes results.
  loader: ({ context, location }) => { const s = location.search as { q?: string; page?: number }; return context.queryClient.ensureQueryData(searchQuery(s.q ?? '', searchPage(s.page))); },
  head: ({ matches }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return meta(text("routes.search.001", "খুঁজুন"), text("routes.search.002", "চরকেওয়ারের প্রকাশিত নাগরিক তথ্য খুঁজুন।")); },
  errorComponent: CivicError,
  notFoundComponent: () => { const text = useContent(); return <p>{text("routes.search.003", "কোনো ফলাফল নেই।")}</p>; },
  component: SearchPage,
});

type Hit = { key: string; type: string; title: string; to?: string; params?: Record<string, string>; href?: string };

function SearchPage() { const text = useContent(); 
  const { q = '', page = 1 } = Route.useSearch();
  // The loader fills the first result; later typing keeps old results visible instead of suspending the input.
  const result = useQuery({ ...searchQuery(q, page), placeholderData: keepPreviousData });
  if (result.isError) throw result.error;
  const data = result.data ?? emptySearch;
  const navigate = Route.useNavigate();
  const [term, setTerm] = useState(q);
  const sent = useRef(q);
  // Only external navigation (back/forward, links) replaces what the person is typing.
  useEffect(() => { if (q !== sent.current) setTerm(q); sent.current = q; }, [q]);
  useEffect(() => {
    if (term === sent.current) return;
    const timer = window.setTimeout(() => { sent.current = term; navigate({ search: { q: term, page: 1 }, replace: true }); }, 300);
    return () => window.clearTimeout(timer);
  }, [term, navigate]);
  const toHit = (h: SearchHit): Hit => {
    const p = h.param ?? '';
    switch (h.kind) {
      case 'village': return { key: h.key, type: text("routes.search.004", "গ্রাম"), title: h.title, to: '/villages/$slug', params: { slug: p } };
      case 'project': return { key: h.key, type: text("routes.search.005", "প্রকল্প"), title: h.title, to: '/projects/$id', params: { id: p } };
      case 'representative': return { key: h.key, type: text("routes.search.006", "জনপ্রতিনিধি"), title: h.title, to: '/representatives/$id', params: { id: p } };
      case 'page': return { key: h.key, type: text("routes.search.007", "পেজ"), title: h.title, to: '/p/$slug', params: { slug: p } };
      case 'news': return { key: h.key, type: text("routes.search.008", "সংবাদ"), title: h.title, to: '/news' };
      case 'notice': return { key: h.key, type: text("routes.search.009", "নোটিশ"), title: h.title, to: '/notices' };
      default: return { key: h.key, type: text("routes.search.010", "নথি"), title: h.title, href: h.href ?? '' };
    }
  };
  const items = data.items.map(toHit);
  const { total, pages, current } = data;
  const go = (p: number) => navigate({ search: { q, page: p } });

  return (
    <>
      <PageHeader title={text("routes.search.011", "তথ্য খুঁজুন")} />
      <Container>
        <form role="search" onSubmit={(e) => e.preventDefault()}>
          <Input aria-label={text("routes.search.012", "খুঁজুন")} placeholder={text("routes.search.013", "গ্রাম, প্রকল্প, জনপ্রতিনিধি, নথি…")} value={term} onChange={(e) => setTerm(e.target.value)} className="mb-6 max-w-xl" />
        </form>
        {q.trim() && (
          <div aria-live="polite">
            <p className="mb-4 text-sm text-muted-foreground">{text("routes.search.014", "মোট ")}{total.toLocaleString('bn-BD')}{text("routes.search.015", "টি ফলাফল")}</p>
            {!total && <p role="status">“{q}{text("routes.search.016", "” এর জন্য কোনো প্রকাশিত তথ্য পাওয়া যায়নি।")}</p>}
            <ul className="divide-y rounded-lg border bg-card">
              {items.map((h) => (
                <li key={h.key} className="flex flex-wrap items-center gap-3 p-4">
                  <span className="rounded bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">{h.type}</span>
                  {h.href ? (
                    <a className="text-primary underline-offset-2 hover:underline" href={h.href} target="_blank" rel="noreferrer">{h.title}</a>
                  ) : (
                    <Link className="text-primary underline-offset-2 hover:underline" to={h.to as any} params={h.params as any}>{h.title}</Link>
                  )}
                </li>
              ))}
            </ul>
            {pages > 1 && (
              <nav aria-label={text("routes.search.017", "পৃষ্ঠা")} className="mt-4 flex items-center gap-3">
                <Button variant="outline" disabled={current <= 1} onClick={() => go(current - 1)}>{text("routes.search.018", "আগের")}</Button>
                <span>{text("routes.search.019", "পৃষ্ঠা ")}{current.toLocaleString('bn-BD')} / {pages.toLocaleString('bn-BD')}</span>
                <Button variant="outline" disabled={current >= pages} onClick={() => go(current + 1)}>{text("routes.search.020", "পরের")}</Button>
              </nav>
            )}
          </div>
        )}
      </Container>
    </>
  );
}
