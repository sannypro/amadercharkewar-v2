import { useContent } from '@/lib/cms/ContentProvider';
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Container } from "@/components/site/SiteLayout";
import { PageBlocks, type PageBlock } from "@/components/site/PageBlocks";

const pageQuery = (slug: string) =>
  queryOptions({
    queryKey: ["page", slug],
    queryFn: async () => {
      const { data } = await supabase.from("pages").select("*").eq("slug", slug).eq("status", "published").maybeSingle();
      if (!data) { const {data: old}=await supabase.from("page_redirects").select("page_id").eq("old_slug",slug).maybeSingle(); if(old){const {data: target}=await supabase.from("pages").select("slug").eq("id",old.page_id).eq("status","published").maybeSingle();if(target)throw redirect({to:"/p/$slug",params:{slug:target.slug},statusCode:301});} throw notFound(); }
      return data;
    },
  });

export const Route = createFileRoute("/p/$slug")({
  loader: ({ params, context }) => context.queryClient.ensureQueryData(pageQuery(params.slug)),
  head: ({ matches, loaderData }) => { const values = matches[0]?.loaderData as Record<string,string> | undefined; const text = (key: string, fallback: string) => values?.[key] ?? fallback; return ({
    meta: [
      { title: loaderData?.seo_title ?? loaderData?.title_bn ?? text("routes.p.slug.001", "পেজ") },
      { name: "description", content: loaderData?.seo_description ?? loaderData?.title_bn ?? "" },
      { property: "og:title", content: loaderData?.seo_title ?? loaderData?.title_bn ?? "" },
      { property: "og:description", content: loaderData?.seo_description ?? "" },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }); },
  errorComponent: ({reset}) => { const text = useContent(); return <Container><p>{text("routes.p.slug.002", "পাতাটি লোড হয়নি।")}</p><button onClick={reset}>{text("routes.p.slug.003", "আবার চেষ্টা করুন")}</button></Container>; },
  notFoundComponent: () => { const text = useContent(); return <Container><p>{text("routes.p.slug.004", "পাতাটি পাওয়া যায়নি।")}</p></Container>; },
  component: CmsPage,
});

function CmsPage() {
  const { slug } = Route.useParams();
  const { data: page } = useSuspenseQuery(pageQuery(slug));
  return (
    <Container>
      <article className="mx-auto max-w-3xl">
        <h1 className="font-display text-3xl font-bold text-primary-deep sm:text-4xl">{page.title_bn}</h1>
        <div className="mt-6">
          <PageBlocks blocks={(page.blocks ?? []) as PageBlock[]} />
        </div>
      </article>
    </Container>
  );
}
