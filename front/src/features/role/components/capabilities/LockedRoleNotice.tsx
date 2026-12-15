import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Copy, LockKeyhole } from "lucide-react";
import { useNavigate } from "react-router";

import PermissionGuard from "../../../../components/guards/PermissionGuard";
import Modal from "../../../../components/UI/modal/modal";
import type Role from "../../../../utils/interfaces/role";
import RoleForm from "../role-form/RoleForm";

type LockedRoleNoticeProps = {
  role: Role;
};

/** Explique pourquoi les droits d'un rôle système sont figés et propose d'en modifier une copie. */
export default function LockedRoleNotice({
  role,
}: Readonly<LockedRoleNoticeProps>) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isDuplicating, setIsDuplicating] = useState(false);

  const handleDuplicated = (createdRoleId?: string) => {
    setIsDuplicating(false);
    void queryClient.invalidateQueries({ queryKey: ["roles"] });
    // La copie s'ouvre sur ses droits, qu'elle permet d'ajuster.
    navigate(createdRoleId ? `/admin/roles/${createdRoleId}` : "/admin/roles");
  };

  return (
    <>
      <div
        role="note"
        className="flex flex-col gap-3 rounded-lg border border-base-300 bg-base-200 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-center gap-3">
          <LockKeyhole
            className="size-5 shrink-0 text-info"
            aria-hidden="true"
          />
          <div className="flex flex-col gap-1 text-sm">
            <p className="font-semibold">
              Les droits de ce rôle système ne sont pas modifiables.
            </p>
            <p className="text-base-content/80">
              Dupliquez-le pour obtenir un rôle personnalisé qui part des mêmes
              droits, que vous pourrez ensuite ajuster.
            </p>
          </div>
        </div>
        <PermissionGuard action="write" object="role" demoBlock>
          <button
            type="button"
            className="btn btn-primary btn-sm shrink-0"
            onClick={() => setIsDuplicating(true)}
          >
            <Copy className="size-4" aria-hidden="true" />
            Dupliquer ce rôle
          </button>
        </PermissionGuard>
      </div>

      {isDuplicating ? (
        <Modal
          title={`Dupliquer le rôle « ${role.label} »`}
          leftLabel="Fermer"
          onLeftClick={() => setIsDuplicating(false)}
          closeButtonAtTop
          modalBoxStyle="max-w-3xl overflow-x-hidden"
          dialogAdditionalClass="z-50"
        >
          <div className="pt-6">
            <RoleForm embedded duplicateFrom={role} onSuccess={handleDuplicated} />
          </div>
        </Modal>
      ) : null}
    </>
  );
}
