import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageBlocks, type PageBlock } from "./PageBlocks";
import type { ReactNode } from "react";
import { Container, PageHeader } from "./SiteLayout";

export function StaticPage({ title, subtitle, children }: { title: string; subtitle?: string | undefined; children: ReactNode }) {
  const path = typeof window === "undefined" ? "" : window.location.pathname;
  const content = useQuery({queryKey:["builtin-page",path], enabled:!!path, queryFn:async()=>{const {data,error}=await supabase.from("pages").select("title_bn,blocks").eq("route_path",path).eq("status","published").maybeSingle();if(error)throw error;return data;}});
  return (
    <>
      <PageHeader title={content.data?.title_bn??title} subtitle={subtitle} />
      <Container>
        <div className="mx-auto max-w-3xl space-y-4 text-foreground/90 [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc">{content.data ? <PageBlocks blocks={content.data.blocks as PageBlock[]}/> : children}</div>
      </Container>
    </>
  );
}

export function meta(title: string, description: string) {
  return {
    meta: [
      { title: `${title} — আমাদের চরকেওয়ার` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} — আমাদের চরকেওয়ার` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
