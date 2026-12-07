import { guard, lazyRoute } from "../utils/helpers/router-helpers";
import { Navigate, RouteObject } from "react-router";
import AppLoadingSkeleton from "../components/loaders/AppLoadingSkeleton";
import RouterErrorBoundary from "../components/wrappers/layouts/RouterErrorBoundary";
import { adminGroupRoutes } from "../features/group/routes";
import { adminCourseRoutes } from "../features/course/routes";
import { adminTagsRoutes } from "../features/tags/routes";
import { adminRoleRoutes } from "../features/role/routes";
import { adminUserRoutes } from "../features/user/routes";
import { adminFeedbacksRoutes } from "../features/feedbacks/routes";
import { adminDashboardIARoutes } from "../features/dashboard-ia/routes";
import { adminModuleRoutes } from "../features/module/routes";
import { adminDashboardRoutes } from "../features/dashboard-admin/routes";
import { adminParcoursRoutes } from "../features/parcours/routes";
import { adminMediathequeRoutes } from "../features/mediatheque/routes";
import { adminResourcesRoutes } from "../features/resources/routes";
import { adminProfileRoutes } from "../features/profile/routes";
import { adminObservabilityRoutes } from "../features/observability/routes";
import { adminModulePreviewRoutes } from "../features/module-preview/routes";
import { adminFollowUpFormRoutes } from "../features/follow-up-form/routes";
import { adminNotificationsRoutes } from "../features/notifications/routes";

import { studentCalendarRoutes } from "../features/calendar/routes";
import { teacherAssignmentRoutes } from "../features/assignments/routes";
import InstanceSetupGate from "../components/guards/InstanceSetupGate";
import StaffOnboardingGate from "../components/guards/StaffOnboardingGate";
import RouteGuard from "../components/guards/RouteGuard";

export const adminRoutes: RouteObject[] = [
  {
    element: <InstanceSetupGate />,
    children: [
      {
        element: <RouteGuard area="staff" />,
        children: [
          {
            element: <StaffOnboardingGate />,
            children: [
              {
                path: "/admin",
                HydrateFallback: AppLoadingSkeleton,
                lazy: lazyRoute(() => import("../components/wrappers/layouts/AdminLayout")),
                errorElement: <RouterErrorBoundary />,
                children: [
                  { index: true, element: <Navigate to="./dashboard" replace /> },
                  guard("course", studentCalendarRoutes),
                  guard("course", teacherAssignmentRoutes),
                  guard("stats", adminDashboardRoutes),
                  guard("parcours", adminParcoursRoutes),
                  guard("parcours", adminFollowUpFormRoutes),
                  guard("parcours", adminNotificationsRoutes),
                  guard("module", adminModulePreviewRoutes),
                  guard("group", adminGroupRoutes),
                  guard("module", adminModuleRoutes),
                  guard("course", adminCourseRoutes),
                  guard("tag", adminTagsRoutes),
                  guard("role", adminRoleRoutes),
                  guard("user", adminUserRoutes),
                  guard("feedback", adminFeedbacksRoutes),
                  guard("dashboardIa", adminDashboardIARoutes),
                  guard("mediatheque", adminMediathequeRoutes),
                  guard("resource", adminResourcesRoutes),
                  guard("cursus", adminProfileRoutes),
                  guard("cursus", adminObservabilityRoutes),
                  {
                    path: "*",
                    lazy: lazyRoute(
                      () => import("../features/dashboard-admin/views/AdminNotFound"),
                    ),
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];
