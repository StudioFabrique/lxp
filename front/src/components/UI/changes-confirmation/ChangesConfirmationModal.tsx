import { ArrowRight, LoaderCircle } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Change } from "./describe-changes";
import ModalSubject from "../modal/modal-subject";

type Props = {
  changes: Change[];
  onConfirm: () => void;
  onCancel: () => void;
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Action confirmée en cours : les boutons sont désactivés. */
  isPending?: boolean;
};

export default function ChangesConfirmationModal({
  changes,
  onConfirm,
  onCancel,
  title = "Confirmer les modifications",
  description = "Les informations suivantes seront enregistrées :",
  confirmLabel = "Confirmer",
  cancelLabel = "Annuler",
  isPending = false,
}: Readonly<Props>) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    // `showModal` place la confirmation au-dessus des modales et tiroirs ouverts.
    if (typeof dialog?.showModal === "function") dialog.showModal();
    else dialog?.setAttribute("open", "");
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="modal text-base-content"
      aria-labelledby="changes-confirmation-title"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <div className="modal-box max-w-xl">
        <h3 id="changes-confirmation-title" className="text-lg font-bold">
          {title}
        </h3>
        <p className="py-4">{description}</p>
        <ul className="max-h-[50vh] divide-y divide-base-300 overflow-y-auto rounded-lg border border-base-300 bg-base-200 px-4 text-sm">
          {changes.map(({ label, before, after }, index) => (
            <li key={`${label}-${index}`} className="flex flex-col gap-1 py-3">
              <ModalSubject>{label}</ModalSubject>
              {before !== undefined && after !== undefined ? (
                <span className="flex flex-wrap items-center gap-2 break-words">
                  <span className="min-w-0 text-base-content/60 line-through">
                    <span className="sr-only">Avant : </span>
                    {before}
                  </span>
                  <ArrowRight
                    className="size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="sr-only">Après : </span>
                    {after}
                  </span>
                </span>
              ) : (
                <span className="text-base-content/60">Modifié</span>
              )}
            </li>
          ))}
        </ul>
        <div className="modal-action">
          <button
            type="button"
            className="btn btn-outline btn-primary"
            disabled={isPending}
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={isPending}
            onClick={onConfirm}
          >
            {confirmLabel}
            {isPending ? (
              <LoaderCircle className="size-5 animate-spin" />
            ) : null}
          </button>
        </div>
      </div>
    </dialog>
  );
}
