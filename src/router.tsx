import { createRouter } from "@tanstack/react-router";
import { ErrorPage } from "./components/ErrorPage";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const router = createRouter({
    routeTree,
    context: {},
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    defaultErrorComponent: ErrorPage,
  });

  return router;
};
