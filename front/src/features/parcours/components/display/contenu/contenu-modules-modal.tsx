import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import type Module from "../../../../../utils/interfaces/module";
import ContenuItem from "./contenu-item";

type Props = {
  modules: Module[];
  isStudent: boolean;
  selectedModuleId: number | undefined;
  onSelect: (module: Module) => void;
  onClose: () => void;
};

/** Liste complète des modules du parcours ; choisir un module ferme la modale. */
const ContenuModulesModal = ({
  modules,
  isStudent,
  selectedModuleId,
  onSelect,
  onClose,
}: Props) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <div className="modal-box flex max-h-[85vh] max-w-2xl flex-col gap-y-4 bg-base-200">
        <div className="flex items-center justify-between gap-4">
          <h3 id={titleId} className="text-lg font-bold text-primary">
            Tous les modules
          </h3>
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-circle"
            aria-label="Fermer la liste des modules"
            onClick={onClose}
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex flex-col gap-y-2 overflow-y-auto p-1">
          {modules.map((module, i) => (
            <ContenuItem
              key={module.id}
              module={module}
              isStudent={isStudent}
              hideLink
              selectedModuleId={selectedModuleId}
              iterationCount={i + 1}
              setSelectedModule={(value) => {
                const next = typeof value === "function" ? value(null) : value;
                if (next) {
                  onSelect(next);
                  onClose();
                }
              }}
            />
          ))}
        </div>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button type="submit" aria-label="Fermer">
          Fermer
        </button>
      </form>
    </dialog>
  );
};

export default ContenuModulesModal;
