import { publicReadOptions, publicReadSignal } from "@/lib/public-read-policy";
import { queryOptions } from '@tanstack/react-query';
import { publicContent } from './public.functions';
import type { CivicScope } from './public-data-policy';
/** All civic keys share the ['civic-public'] prefix so admin invalidation refreshes every page scope. */
export function civicQuery(scope: CivicScope, id?: string) {
  return queryOptions({ ...publicReadOptions, queryKey: ['civic-public', scope, id ?? null],
    queryFn: ({ signal }) => publicContent({ data: id ? { scope, id } : { scope }, signal: publicReadSignal(signal) }) });
}
