import { useContent } from '@/lib/cms/ContentProvider';
import {createFileRoute} from '@tanstack/react-router';
import {civicQuery} from '@/lib/phase5/query';
import {ProjectDetail,CivicError} from '@/components/site/CivicViews';
import {meta} from '@/components/site/StaticPage';
export const Route=createFileRoute('/projects_/$id')({
 loader:({context,params})=>context.queryClient.ensureQueryData(civicQuery('project',params.id)),
 head:({ matches }) =>{ const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return meta(text("routes.projects.id.001", "উন্নয়ন প্রকল্প"),text("routes.projects.id.002", "চরকেওয়ার ইউনিয়নের উৎসসহ নাগরিক তথ্য।")); },
 errorComponent:CivicError,notFoundComponent:()=> { const text = useContent(); return <p>{text("routes.projects.id.003", "তথ্য পাওয়া যায়নি।")}</p>; },component:View
});
function View(){return <ProjectDetail id={Route.useParams().id}/>;}
