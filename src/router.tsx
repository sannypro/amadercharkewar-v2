import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { routeTree } from "./routeTree.gen";
import { Loading } from "./components/site/States";

export const getRouter = () => {
  // Per-request client: server-loaded data is dehydrated into the HTML so the browser
  // hydrates with identical content instead of refetching (avoids text mismatches and shifts).
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    defaultPendingComponent: () => <div className="mx-auto max-w-5xl px-4"><Loading rows={4} /></div>,
    defaultPendingMs: 300,
  });

  setupRouterSsrQueryIntegration({ router, queryClient, wrapQueryClient: false });

  return router;
};
