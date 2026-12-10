import { LoaderCircle } from "lucide-react";
import { Link } from "react-router";
import { cn } from "../../utils/cn";
import PermissionGuard from "../guards/PermissionGuard";
import type { HeaderAction } from "./header-actions";

/** Action d'en-tête affichée seule (bouton ou lien contour primaire). */
const HeaderActionButton = ({ action }: { action: HeaderAction }) => {
  const Icon = action.pending ? LoaderCircle : action.icon;
  const content = (
    <>
      <Icon className={cn("size-5", action.pending && "animate-spin")} aria-hidden="true" />
      {action.label}
    </>
  );
  const element = action.to ? (
    <Link className="btn btn-outline btn-primary" to={action.to}>
      {content}
    </Link>
  ) : (
    <button
      type="button"
      className={cn(
        "btn btn-outline",
        action.danger ? "btn-error" : "btn-primary",
      )}
      disabled={action.pending}
      onClick={action.onSelect}
    >
      {content}
    </button>
  );

  return action.permission ? (
    <PermissionGuard {...action.permission}>{element}</PermissionGuard>
  ) : (
    element
  );
};

export default HeaderActionButton;
