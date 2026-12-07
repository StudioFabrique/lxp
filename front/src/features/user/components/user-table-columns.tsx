import { formatTitle, toTitleCase } from "../../../utils/helpers/text-helpers";
import type { ColumnDef, StockFeatures } from "@tanstack/react-table";
import {
  LoaderCircle,
  MailCheck,
  Pencil,
  RotateCw,
  Send,
  Trash2,
} from "lucide-react";
import { Link } from "react-router";
import type User from "../../../utils/interfaces/user";
import PermissionGuard from "../../../components/guards/PermissionGuard";
import type { ColumnBreakpoint } from "../../../components/table/DataTable";
import { personSelectionColumn } from "../../../components/table/person-selection-column";
import UserStatusToggle from "./UserStatusToggle";

/**
 * Colonnes secondaires masquées quand la largeur disponible diminue, pour
 * éviter le défilement horizontal. Prénom, nom, statut et actions restent
 * toujours visibles ; le rôle reste filtrable par les onglets.
 */
export const USER_COLUMN_BREAKPOINTS: Record<string, ColumnBreakpoint> = {
  email: "3xl",
  roles: "5xl",
  formation: "6xl",
  parcours: "7xl",
};

export const getUsersColumns = (
  onDelete: (id: string) => void,
  onSendInvitation: (id: string) => void,
  onSendResetPassword: (id: string) => void,
  currentUserId?: string,
  currentUserRank?: number,
): ColumnDef<StockFeatures, User>[] => [
  personSelectionColumn<User>(
    "Sélectionner tous les utilisateurs affichés",
    (user) => canManageUser(user, currentUserRank),
  ),
  {
    accessorKey: "firstname",
    header: "Prénom",
    cell: (info) => (
      <span className="capitalize">{toTitleCase(info.getValue() as string)}</span>
    ),
  },
  {
    accessorKey: "lastname",
    header: "Nom",
    cell: (info) => (
      <span className="capitalize">{toTitleCase(info.getValue() as string)}</span>
    ),
  },
  {
    accessorKey: "email",
    header: "Email",
    cell: (info) => {
      const email = info.getValue() as string;
      return (
        <span className="tooltip tooltip-bottom" data-tip={email}>
          {email.length > 20 ? `${email.slice(0, 20)}...` : email}
        </span>
      );
    },
  },
  {
    accessorKey: "formation",
    header: "Formation",
    cell: (info) => {
      const value = info.getValue() as string | undefined;
      return <span>{value ? formatTitle(value) : "ND"}</span>;
    },
  },
  {
    accessorKey: "parcours",
    header: "Promotion",
    cell: (info) => {
      const value = info.getValue() as string | undefined;
      return <span>{value ? formatTitle(value) : "ND"}</span>;
    },
  },
  {
    id: "roles",
    header: "Rôle(s)",
    cell: ({ row }) => {
      const roles = row.original.roles;
      const label = roles[0]?.label ?? "";
      return <span className="truncate max-w-24">{label || "ND"}</span>;
    },
    enableSorting: false,
  },
  {
    id: "status",
    header: "Status",
    cell: ({ row }) => {
      const user = row.original;
      return <UserStatusToggle isActive={user.isActive} />;
    },
    enableSorting: false,
  },
  {
    id: "actions",
    header: () => <div className="text-center">Actions</div>,
    cell: ({ row }) => {
      const user = row.original;
      const userId = user._id;
      if (!userId) return null;
      const canManage = canManageUser(user, currentUserRank);

      return (
        <div className="flex gap-2 justify-center items-center">
          {/* Les actions indisponibles gardent leur place pour aligner les colonnes d'icônes. */}
          {!canManage ? (
            <span className="size-6 shrink-0" aria-hidden="true" />
          ) : (
            (user.isActive ? (
              <button
                onClick={() => onSendResetPassword(userId)}
                className="btn btn-ghost btn-xs btn-square text-primary tooltip"
                data-tip="Envoyer une demande de réinitialisation de mot de passe"
              >
                <RotateCw className="w-4 h-4 text-warning" />
              </button>
            ) : user.invitationPending ? (
              <span
                className="btn btn-ghost btn-xs btn-square tooltip"
                data-tip="Invitation en cours d'envoi"
                role="status"
                aria-label={`Invitation en cours d'envoi à ${user.firstname} ${user.lastname}`}
              >
                <LoaderCircle className="w-4 h-4 animate-spin text-primary" />
              </span>
            ) : (
              <button
                onClick={() => onSendInvitation(userId)}
                className="btn btn-ghost btn-xs btn-square tooltip"
                data-tip={
                  user.invitationSent
                    ? "L'invitation a déjà été envoyée. Cliquez pour renvoyer."
                    : "Envoyer une invitation"
                }
              >
                {user.invitationSent ? (
                  <MailCheck className="w-4 h-4 text-success" />
                ) : (
                  <Send className="w-4 h-4 text-primary" />
                )}
              </button>
            ))
          )}
          <PermissionGuard object="user" action="update">
            {!canManage ? (
              <span
                className="btn btn-ghost btn-xs btn-square text-base-content/60 tooltip"
                data-tip={
                  userId === currentUserId
                    ? "Votre propre compte ne peut pas être modifié depuis cette liste"
                    : "Vous ne pouvez pas modifier un utilisateur de rang égal ou supérieur"
                }
                aria-label={
                  userId === currentUserId
                    ? "Modification de votre propre compte indisponible"
                    : "Modification indisponible pour ce rang"
                }
              >
                <Pencil className="w-4 h-4" />
              </span>
            ) : (
              <Link
                to={`/admin/user/edit/${userId}`}
                className="btn btn-ghost btn-xs btn-square tooltip"
                data-tip="Modifier"
              >
                <Pencil className="w-4 h-4" />
              </Link>
            )}
          </PermissionGuard>
          <PermissionGuard object="user" action="delete">
            {canManage ? (
              <button
                onClick={() => onDelete(userId)}
                className="btn btn-ghost btn-xs btn-square text-error tooltip"
                data-tip="Supprimer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            ) : (
              <span className="size-6 shrink-0" aria-hidden="true" />
            )}
          </PermissionGuard>
        </div>
      );
    },
    enableSorting: false,
  },
];

export function canManageUser(user: User, currentUserRank?: number): boolean {
  if (currentUserRank === undefined) return true;
  const targetRank = user.roles[0]?.rank ?? 4;
  return targetRank > currentUserRank;
}
