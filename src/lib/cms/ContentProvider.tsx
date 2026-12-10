import { publicReadOptions, publicReadSignal } from "@/lib/public-read-policy";
import { createContext, useContext, useCallback, type ReactNode } from 'react';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { useRouterState } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { getPublishedContent, getContentPreview } from './content.functions';
import { resolveContent, type ContentMap } from './content';

export const publishedContentQuery = queryOptions({ ...publicReadOptions, queryKey: ['website-published-content'], queryFn: ({ signal }) => getPublishedContent({ signal: publicReadSignal(signal) }) });
const ContentContext = createContext<ContentMap>({});
export function WebsiteContentProvider({ children, preview }: { children: ReactNode; preview?: ContentMap }) {
  const query = useQuery(publishedContentQuery);
  const search = useRouterState({ select: state => state.location.searchStr });
  const getPreview = useServerFn(getContentPreview);
  const previewEnabled = new URLSearchParams(search).get('content-preview') === '1';
  const draft = useQuery({ queryKey: ['website-owner-preview'], queryFn: () => getPreview(), enabled: previewEnabled, retry: false, staleTime: 0 });
  return <ContentContext.Provider value={{ ...query.data, ...(previewEnabled ? draft.data : {}), ...preview }}>{children}</ContentContext.Provider>;
}
export function useContent() {
  const values = useContext(ContentContext);
  return useCallback((key: string, fallback: string) => resolveContent(values, key, fallback), [values]);
}
export function ContentText({ id, fallback }: { id: string; fallback: string }) {
  const text = useContent();
  return <>{text(id, fallback)}</>;
}