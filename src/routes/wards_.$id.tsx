import { useContent } from '@/lib/cms/ContentProvider';
import {createFileRoute} from '@tanstack/react-router';
import {civicQuery} from '@/lib/phase5/query';
import {WardView,CivicError} from '@/components/site/CivicViews';
import {meta} from '@/components/site/StaticPage';
export const Route=createFileRoute('/wards_/$id')({
 loader:({context,params})=>context.queryClient.ensureQueryData(civicQuery('ward',params.id)),
 head:({ matches }) =>{ const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return meta(text("routes.wards.id.001", "ওয়ার্ড তথ্য"),text("routes.wards.id.002", "চরকেওয়ার ইউনিয়নের উৎসসহ নাগরিক তথ্য।")); },
 errorComponent:CivicError,notFoundComponent:()=> { const text = useContent(); return <p>{text("routes.wards.id.003", "তথ্য পাওয়া যায়নি।")}</p>; },component:View
});
function View(){return <WardView id={Route.useParams().id}/>;}
