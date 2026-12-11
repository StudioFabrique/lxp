import { Edit, LoaderCircle, Trash2 } from "lucide-react";
import { useState } from "react";
import PermissionGuard from "../../../../components/guards/PermissionGuard";
import TableActionsModal from "../../../../components/table/TableActionsModal";
import { usePendingAction } from "../../../../hooks/usePendingAction";

type Props = {
  onEdit: () => void;
  onDelete: () => Promise<void>;
};

export default function AssignmentActions({
  onEdit,
  onDelete,
}: Readonly<Props>) {
  const [isConfirming, setIsConfirming] = useState(false);
  const { isPending, run } = usePendingAction();

  const confirmDelete = () => {
    run(async () => {
      await onDelete();
      setIsConfirming(false);
    }).catch((error: unknown) => console.error(error));
  };

  return (
    <div className="flex items-center gap-1">
      <PermissionGuard action="update" object="course" demoLock={false}>
        <button
          type="button"
          className="btn btn-ghost btn-sm btn-square tooltip tooltip-bottom"
          data-tip="Modifier"
          aria-label="Modifier le devoir"
          onClick={onEdit}
        >
          <Edit className="size-4" />
        </button>
      </PermissionGuard>
      <PermissionGuard action="update" object="course">
        <button
          type="button"
          className="btn btn-ghost btn-sm btn-square text-error hover:bg-error/10 tooltip tooltip-bottom"
          data-tip="Supprimer"
          aria-label="Supprimer le devoir"
          onClick={() => setIsConfirming(true)}
        >
          <Trash2 className="size-4" />
        </button>
      </PermissionGuard>
      {isConfirming && (
        <TableActionsModal
          isOpen
          isPending={isPending}
          onCancel={() => setIsConfirming(false)}
          title="Supprimer le devoir"
          description="Vous allez supprimer le devoir de ce cours. Cette action est irréversible."
        >
          <button
            type="button"
            className="btn btn-error"
            disabled={isPending}
            onClick={confirmDelete}
          >
            {isPending && (
              <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            )}
            Supprimer
          </button>
        </TableActionsModal>
      )}
    </div>
  );
}
