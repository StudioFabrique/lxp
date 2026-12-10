import { PropsWithChildren, useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronRight, TriangleAlert } from "lucide-react";
import ModalDetailList from "../UI/modal/modal-detail-list";

type TableActionsModalProps = {
  title?: string;
  description?: ReactNode;
  descList?: string[];
  error?: string;
  alertMessageBottom?: string;
  isOpen: boolean;
  onCancel: () => void;
  /** Action en cours : « Annuler » et Échap sont désactivés jusqu'à sa fin. */
  isPending?: boolean;
};

const TableActionsModal = ({
  children,
  title,
  description,
  descList,
  error,
  alertMessageBottom,
  isOpen,
  onCancel,
  isPending = false,
}: PropsWithChildren<TableActionsModalProps>) => {
  useEffect(() => {
    if (!isOpen || isPending) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    document.body.addEventListener("keydown", handleEscape);
    return () => document.body.removeEventListener("keydown", handleEscape);
  }, [isOpen, isPending, onCancel]);

  const details = [
    ...(descList ?? []).map((item) => ({
      icon: ChevronRight,
      label: item,
      labelClassName: "capitalize font-bold text-primary",
    })),
    ...(alertMessageBottom
      ? [{ icon: TriangleAlert, label: alertMessageBottom }]
      : []),
  ];

  const modal = (
    <dialog
      id="modal1"
      className="modal z-[100000] bg-neutral/50"
      open={isOpen}
    >
      <div className="modal-box px-8 w-full">
        <h3 className="text-lg font-bold">{title || "Confirmation"}</h3>
        <p className="py-4">{description}</p>
        {details.length > 0 ? <ModalDetailList items={details} /> : null}
        <div className="modal-action flex justify-end overflow-hidden">
          <button
            className="btn btn-outline btn-primary btn-md"
            disabled={isPending}
            onClick={onCancel}
          >
            Annuler
          </button>
          {children}
        </div>
        {error && (
          <p className="mt-3 text-sm text-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </dialog>
  );

  return typeof document === "undefined"
    ? modal
    : createPortal(modal, document.body);
};

export default TableActionsModal;
