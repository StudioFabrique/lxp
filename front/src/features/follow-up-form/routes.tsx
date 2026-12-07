import { Navigate, type RouteObject } from "react-router";
import RequireRoleRank from "../../components/guards/RequireRoleRank";
import { lazyRoute } from "../../utils/helpers/router-helpers";
import { followUpFormListPath } from "./follow-up-form.paths";

export const adminFollowUpFormRoutes: RouteObject[] = [
  {
    path: "follow-up-forms",
    element: <RequireRoleRank ranks={[0, 1]} />,
    children: [
      { index: true, element: <Navigate replace to={followUpFormListPath} /> },
      { path: "new", lazy: lazyRoute(() => import("./views/FollowUpFormCreate")) },
      { path: ":formId", lazy: lazyRoute(() => import("./views/FollowUpFormEdit")) },
      { path: ":formId/responses", lazy: lazyRoute(() => import("./views/FollowUpResponses")) },
    ],
  },
];

export const studentFollowUpFormRoutes: RouteObject[] = [
  { path: "follow-up/:formId", lazy: lazyRoute(() => import("./views/FollowUpAnswer")) },
];
