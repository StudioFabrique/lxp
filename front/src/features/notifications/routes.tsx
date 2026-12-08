import type { RouteObject } from "react-router";
import RequireRoleRank from "../../components/guards/RequireRoleRank";
import { lazyRoute } from "../../utils/helpers/router-helpers";

export const adminNotificationsRoutes: RouteObject[] = [
  {
    path: "notifications",
    element: <RequireRoleRank ranks={[0, 1, 2]} />,
    children: [
      { index: true, lazy: lazyRoute(() => import("./views/NotificationsHome")) },
      { path: "new", lazy: lazyRoute(() => import("./views/MessageCreate")) },
      { path: "messages/:messageId", lazy: lazyRoute(() => import("./views/MessageView")) },
      { path: "templates", lazy: lazyRoute(() => import("./views/TemplatesHome")) },
      { path: "templates/new", lazy: lazyRoute(() => import("./views/TemplateForm")) },
      { path: "templates/:templateId", lazy: lazyRoute(() => import("./views/TemplateForm")) },
    ],
  },
];
