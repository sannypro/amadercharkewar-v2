import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { featureFlagsQuery, pageVisibilityQuery } from "@/lib/public-queries";
import { Container, PageHeader } from "@/components/site/SiteLayout";
import { Loading, ErrorState } from "@/components/site/States";

export type FeatureFlag = {
  key: string;
  label_bn: string;
  description: string | null;
  state: "enabled" | "hidden" | "maintenance" | "disabled";
  maintenance_message: string | null;
  unavailable_message: string | null;
  updated_at: string;
};

export type PageVisibility = {
  route_key: string;
  title_bn: string;
  visible: boolean;
  nav_visible: boolean;
  noindex: boolean;
  unavailable_message: string | null;
  publish_at: string | null;
  hide_at: string | null;
  updated_at: string;
};

export function useFeatureFlags() {
  return useQuery({ ...featureFlagsQuery, select: (d) => d as FeatureFlag[] | null });
}

export function usePageVisibility() {
  return useQuery({ ...pageVisibilityQuery, select: (d) => d as PageVisibility[] | null });
}

export function flagState(flags: FeatureFlag[] | null | undefined, key: string): FeatureFlag["state"] {
  return flags?.find((f) => f.key === key)?.state ?? "enabled";
}

export function pageVisible(pages: PageVisibility[] | null | undefined, routeKey: string): { visible: boolean; navVisible: boolean; message: string | null } {
  const p = pages?.find((x) => x.route_key === routeKey);
  if (!p) return { visible: true, navVisible: true, message: null };
  const now = Date.now();
  const scheduledOff = (p.hide_at && new Date(p.hide_at).getTime() <= now) || (p.publish_at && new Date(p.publish_at).getTime() > now);
  const visible = p.visible && !scheduledOff;
  return { visible, navVisible: p.nav_visible && visible, message: p.unavailable_message };
}

/** Gates a public page behind its feature flag and page-visibility settings. */
export function FeatureGate({ flag, pageKey, title, children }: { flag?: string; pageKey?: string; title: string; children: ReactNode }) {
  const flags = useFeatureFlags();
  const pages = usePageVisibility();
  if (flags.isLoading || pages.isLoading) return <Container><Loading rows={2} /></Container>;
  if (flags.isError || pages.isError) return <Container><ErrorState onRetry={() => { void flags.refetch(); void pages.refetch(); }} /></Container>;

  const state = flag ? flagState(flags.data, flag) : "enabled";
  const page = pageKey ? pageVisible(pages.data, pageKey) : { visible: true, navVisible: true, message: null };
  const flagRow = flag ? flags.data?.find((f) => f.key === flag) : undefined;

  if (state === "maintenance") {
    return <Unavailable title={title} message={flagRow?.maintenance_message ?? "এই সেবাটি সাময়িকভাবে রক্ষণাবেক্ষণের জন্য বন্ধ আছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।"} />;
  }
  if (state === "disabled") {
    return <Unavailable title={title} message={flagRow?.unavailable_message ?? "এই সেবাটি এই মুহূর্তে বন্ধ আছে।"} />;
  }
  if (!page.visible) {
    return <Unavailable title={title} message={page.message ?? "এই পৃষ্ঠাটি এই মুহূর্তে উপলব্ধ নয়।"} />;
  }
  return <>{children}</>;
}

function Unavailable({ title, message }: { title: string; message: string }) {
  return (
    <>
      <PageHeader title={title} />
      <Container>
        <div className="mx-auto max-w-md rounded-xl border bg-card p-8 text-center">
          <p className="text-muted-foreground">{message}</p>
        </div>
      </Container>
    </>
  );
}
