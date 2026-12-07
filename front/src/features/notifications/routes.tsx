import type { RouteObject } from "react-router";
import RequireRoleRank from "../../components/guards/RequireRoleRank";
import { lazyRoute } from "../../utils/helpers/router-helpers";

export const adminNotificationsRoutes: RouteObject[] = [
  {
    path: "notifications",
    element: <RequireRoleRank ranks={[0, 1]} />,
    children: [
      { index: true, lazy: lazyRoute(() => import("./views/NotificationsHome")) },
    ],
  },
];
