import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";
import { preload, featureFlagsQuery, pageVisibilityQuery, siteSettingsQuery, menuItemsQuery } from "@/lib/public-queries";
import { WebsiteContentProvider, publishedContentQuery, useContent } from '@/lib/cms/ContentProvider';

function NotFoundComponent() {
  const text = useContent();
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-6xl font-bold text-primary-deep">{text('routes.root.001','৪০৪')}</h1>
        <p className="mt-4 text-muted-foreground">{text('routes.root.002','এই পাতাটি খুঁজে পাওয়া যায়নি।')}</p>
        <Link to="/" className="mt-6 inline-block rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground">
          {text('routes.root.003','প্রথম পাতায় ফিরুন')}
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  const text = useContent();
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">{text('routes.root.004','পাতাটি লোড হয়নি')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{text('routes.root.005','কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।')}</p>
        <button
          onClick={() => {
            router.invalidate();
            reset();
          }}
          className="mt-6 rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground"
        >
          {text('routes.root.006','আবার চেষ্টা করুন')}
        </button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: async ({ context }) => {
    const content = context.queryClient.ensureQueryData(publishedContentQuery).catch((): Record<string, string> => ({}));
    await preload([context.queryClient.ensureQueryData(featureFlagsQuery), context.queryClient.ensureQueryData(pageVisibilityQuery), context.queryClient.ensureQueryData(siteSettingsQuery), context.queryClient.ensureQueryData(menuItemsQuery)]).catch(() => {});
    try { return await content; }
    catch { return {}; /* Original copy remains a controlled fallback; inventory reports missing records. */ }
  },
  head: ({ loaderData }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: loaderData?.['routes.root.007'] ?? "আমাদের চরকেওয়ার" },
      { name: "description", content: loaderData?.['routes.root.008'] ?? "চরকেওয়ার ইউনিয়নের স্বাধীন নাগরিক জবাবদিহি প্ল্যাটফর্ম।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#1f5c3e" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700&family=Noto+Serif+Bengali:wght@500;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="bn">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      if (event === "SIGNED_OUT") queryClient.clear();
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <WebsiteContentProvider>
      <SiteLayout>
        <Outlet />
      </SiteLayout>
      </WebsiteContentProvider>
      <Toaster />
    </QueryClientProvider>
  );
}
