import { useContext } from "react";
import { Navigate, Outlet } from "react-router";
import { AuthContext } from "../../store/AuthProvider";
import { hasRoleRank } from "../../utils/helpers/user-role";

/** Routes réservées à certains rangs, sans permission RBAC dédiée. */
export default function RequireRoleRank({
  ranks,
}: Readonly<{ ranks: readonly number[] }>) {
  const { user } = useContext(AuthContext);
  if (!hasRoleRank(user, ranks)) {
    return <Navigate replace to="/access-denied" />;
  }
  return <Outlet />;
}
