import { useContent } from '@/lib/cms/ContentProvider';
import {createFileRoute} from '@tanstack/react-router';
import {civicQuery} from '@/lib/phase5/query';
import {RepresentativesView,CivicError} from '@/components/site/CivicViews';
import {FeatureGate} from '@/lib/controls';
import {meta} from '@/components/site/StaticPage';
export const Route=createFileRoute('/representatives')({
 loader:({context})=>context.queryClient.ensureQueryData(civicQuery('representatives')),
 head:({ matches }) =>{ const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return meta(text("routes.representatives.001", "জনপ্রতিনিধি"),text("routes.representatives.002", "চরকেওয়ার ইউনিয়নের উৎসসহ নাগরিক তথ্য।")); },
 errorComponent:CivicError,notFoundComponent:()=> { const text = useContent(); return <p>{text("routes.representatives.003", "তথ্য পাওয়া যায়নি।")}</p>; },component:()=> { const text = useContent(); return <FeatureGate flag="representatives" pageKey="representatives" title={text("routes.representatives.004", "তথ্য")}><RepresentativesView/></FeatureGate>; }
});

