import { useContent } from '@/lib/cms/ContentProvider';
import {createFileRoute} from '@tanstack/react-router';
import {civicQuery} from '@/lib/phase5/query';
import {FinanceView,CivicError} from '@/components/site/CivicViews';
import {FeatureGate} from '@/lib/controls';
import {meta} from '@/components/site/StaticPage';
export const Route=createFileRoute('/budget')({
 loader:({context})=>context.queryClient.ensureQueryData(civicQuery('finance')),
 head:({ matches }) =>{ const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return meta(text("routes.budget.001", "আর্থিক স্বচ্ছতা"),text("routes.budget.002", "চরকেওয়ার ইউনিয়নের উৎসসহ নাগরিক তথ্য।")); },
 errorComponent:CivicError,notFoundComponent:()=> { const text = useContent(); return <p>{text("routes.budget.003", "তথ্য পাওয়া যায়নি।")}</p>; },component:()=> { const text = useContent(); return <FeatureGate flag="budget" pageKey="budget" title={text("routes.budget.004", "তথ্য")}><FinanceView/></FeatureGate>; }
});

