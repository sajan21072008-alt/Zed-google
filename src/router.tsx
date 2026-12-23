import { QueryClient, dehydrate, hydrate, type DehydratedState } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
      },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
    dehydrate: () => ({
      queryClientState: JSON.stringify(
        dehydrate(queryClient, {
          shouldDehydrateMutation: () => false,
        }),
      ),
    }),
    hydrate: (dehydrated) => {
      const raw: unknown = dehydrated.queryClientState;
      if (typeof raw === "string") {
        hydrate(queryClient, JSON.parse(raw) as DehydratedState);
      }
    },
  });

  return router;
};
