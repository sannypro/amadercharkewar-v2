import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';
import { publicReadOptions, publicReadSignal } from '@/lib/public-read-policy';
import { searchPublished } from './public.functions';
export const searchInput = z.object({ q: z.string(), page: z.number().int().min(1).max(2147483647) });
export type SearchHit = { key: string; kind: 'village'|'project'|'representative'|'page'|'news'|'notice'|'document'; title: string; param: string|null; href: string|null };
export type SearchResult = { items: SearchHit[]; total: number; pages: number; current: number };
export function normalizeSearch(q: string) { return q.normalize('NFC').trim().toLowerCase(); }
export function searchPage(value: unknown) {
  const page = Number(value);
  return Number.isFinite(page) ? Math.min(2147483647, Math.max(1, Math.floor(page))) : 1;
}
export const emptySearch = { items: [], total: 0, pages: 1, current: 1 } satisfies SearchResult;
export function searchQuery(q: string, page: number) {
  const normalized = normalizeSearch(q);
  return queryOptions({ ...publicReadOptions, queryKey: ['civic-public', 'search', normalized, page],
    queryFn: ({ signal }) => normalized ? searchPublished({ data: { q: normalized, page }, signal: publicReadSignal(signal) }) : Promise.resolve(emptySearch),
  });
}
