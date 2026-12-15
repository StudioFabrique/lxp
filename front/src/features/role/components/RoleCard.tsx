import {
  Copy,
  Pencil,
  RefreshCcw,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UsersRound,
} from "lucide-react";
import { useContext } from "react";

import PermissionGuard from "../../../components/guards/PermissionGuard";
import HierarchicalListCard from "../../../components/UI/hierarchical-list-card/HierarchicalListCard";
import { AbilityContext } from "../../../rbac/AbilityProvider";
import { formatNumber } from "../../../utils/helpers/format-number";
import type { RoleCounts } from "../api/role.api";
import { roleModelIcons } from "../helpers/role-models";
import { useRoleLabels } from "../hooks/useRoleLabels";

type RoleCardProps = {
  role: RoleCounts;
  onOpenCapabilities: (role: RoleCounts) => void;
  onEdit: (role: RoleCounts) => void;
  onReset: (role: RoleCounts) => void;
  onDuplicate: (role: RoleCounts) => void;
  onDelete: (role: RoleCounts) => void;
  onViewUsers: (role: RoleCounts) => void;
};

export default function RoleCard({
  role,
  onOpenCapabilities,
  onEdit,
  onReset,
  onDuplicate,
  onDelete,
  onViewUsers,
}: Readonly<RoleCardProps>) {
  const { getRoleLabel } = useRoleLabels();
  const canReadUsers = useContext(AbilityContext).can("read", "user");
  const RoleIcon = roleModelIcons[role.rank] ?? ShieldCheck;

  return (
    <HierarchicalListCard
      label="Rôle"
      title={role.label}
      titleIcon={<RoleIcon className="size-5 text-primary" />}
      labelAccessory={
        role.protection >= 1 ? (
          <span
            data-tip="Rôle protégé"
            className="tooltip tooltip-right mb-0.5"
          >
            <ShieldCheck className="size-3 text-primary" />
          </span>
        ) : undefined
      }
      description={<span className="capitalize">Modèle {getRoleLabel(role.rank, role.model)}</span>}
      action={
        <div className="flex items-center gap-0.5">
          <PermissionGuard action="update" object="role">
            <button
              type="button"
              className="btn btn-square btn-sm btn-ghost tooltip tooltip-left"
              data-tip="Modifier les détails"
              aria-label={`Modifier les détails du rôle ${role.label}`}
              onClick={() => onEdit(role)}
            >
              <Pencil className="size-[1.15em]" />
            </button>
          </PermissionGuard>

          <PermissionGuard action="update" object="role">
            <button
              type="button"
              className="btn btn-square btn-sm btn-ghost tooltip tooltip-left"
              data-tip="Réinitialiser les permissions"
              aria-label={`Réinitialiser les permissions du rôle ${role.label}`}
              onClick={() => onReset(role)}
            >
              <RefreshCcw className="size-[1.15em]" />
            </button>
          </PermissionGuard>

          <PermissionGuard action="write" object="role">
            <button
              type="button"
              className="btn btn-square btn-sm btn-ghost tooltip tooltip-left"
              data-tip="Dupliquer"
              aria-label={`Dupliquer le rôle ${role.label}`}
              onClick={() => onDuplicate(role)}
            >
              <Copy className="size-[1.15em]" />
            </button>
          </PermissionGuard>

          {role.protection < 1 ? (
            <PermissionGuard action="delete" object="role">
              <button
                type="button"
                className="btn btn-square btn-sm btn-ghost text-error tooltip tooltip-left"
                data-tip="Supprimer"
                aria-label={`Supprimer le rôle ${role.label}`}
                onClick={() => onDelete(role)}
              >
                <Trash2 className="size-[1.15em]" />
              </button>
            </PermissionGuard>
          ) : null}
        </div>
      }
      items={[
        {
          id: "capabilities",
          title: "Droits du rôle",
          icon: <SlidersHorizontal className="text-primary" strokeWidth={1.7} />,
          onClick: () => onOpenCapabilities(role),
          ariaLabel: `Gérer les droits du rôle ${role.label}`,
        },
        ...(canReadUsers
          ? [
              {
                id: "users",
                title: "Utilisateurs associés",
                icon: <UsersRound className="text-primary" strokeWidth={1.7} />,
                action: (
                  <span className="badge badge-sm badge-ghost tabular-nums">
                    {formatNumber(role.userCount)}
                  </span>
                ),
                onClick: () => onViewUsers(role),
                ariaLabel: `Voir les utilisateurs associés au rôle ${role.label} : ${formatNumber(role.userCount)}`,
              },
            ]
          : []),
      ]}
      showMore={false}
      hideLastItemDivider
      fitContent
    />
  );
}
