import { useContent } from '@/lib/cms/ContentProvider';
import {createFileRoute} from '@tanstack/react-router';
import {civicQuery} from '@/lib/phase5/query';
import {ProjectDirectory,CivicError} from '@/components/site/CivicViews';
import {FeatureGate} from '@/lib/controls';
import {meta} from '@/components/site/StaticPage';
export const Route=createFileRoute('/projects')({
 loader:({context})=>context.queryClient.ensureQueryData(civicQuery('projects')),
 head:({ matches }) =>{ const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return meta(text("routes.projects.001", "উন্নয়ন প্রকল্প"),text("routes.projects.002", "চরকেওয়ার ইউনিয়নের উৎসসহ নাগরিক তথ্য।")); },
 errorComponent:CivicError,notFoundComponent:()=> { const text = useContent(); return <p>{text("routes.projects.003", "তথ্য পাওয়া যায়নি।")}</p>; },component:()=> { const text = useContent(); return <FeatureGate flag="projects" pageKey="projects" title={text("routes.projects.004", "তথ্য")}><ProjectDirectory/></FeatureGate>; }
});

