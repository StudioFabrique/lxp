import { createBrowserRouter, Outlet } from "react-router";
import UnsavedChangesGuard from "../components/UI/unsaved-changes/UnsavedChangesGuard";
import { authRoutes } from "../features/auth/routes";
import { demoRoutes } from "../features/demo/routes";
import { adminRoutes } from "./router.admin";
import { studentRoutes } from "./router.student";
import AccessDenied from "../components/guards/AccessDenied";
import DefaultRedirect from "../components/guards/DefaultRedirect";
import RouterErrorBoundary from "../components/wrappers/layouts/RouterErrorBoundary";

export const router = createBrowserRouter([
  {
    element: (
      <>
        <Outlet />
        <UnsavedChangesGuard />
      </>
    ),
    errorElement: <RouterErrorBoundary />,
    children: [
      ...demoRoutes,
      ...authRoutes,
      ...adminRoutes,
      ...studentRoutes,
      {
        path: "/access-denied",
        element: <AccessDenied />,
        HydrateFallback: () => null,
      },
      // En développement seulement : déclenche une erreur pour consulter la page d'erreur.
      ...(import.meta.env.DEV
        ? [
            {
              path: "/apercu-erreur",
              loader: () => {
                throw new Error("Erreur volontaire, pour consulter cette page.");
              },
              element: null,
              HydrateFallback: () => null,
            },
          ]
        : []),
      {
        path: "*",
        element: <DefaultRedirect />,
        HydrateFallback: () => null,
      },
    ],
  },
]);
