import type { PropsWithChildren } from "react";
import RightSideDrawer from "../../../components/UI/right-side-drawer/right-side-drawer";

type Props = {
  title: string;
  disabled: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

/** Panneau de choix des destinataires : rien n'est reporté sans « Valider ». */
const SelectionDrawer = ({
  title,
  disabled,
  onConfirm,
  onClose,
  children,
}: PropsWithChildren<Props>) => (
  <RightSideDrawer
    id="notification-selection-drawer"
    title={title}
    // Assez large pour que le tableau ne se replie pas en cartes.
    panelClassName="sm:min-w-[min(54rem,100vw)]"
    visible={false}
    isOpen
    onCloseDrawer={onClose}
  >
    <div className="flex min-h-full flex-col gap-3">
      {children}
      <div className="mt-auto flex justify-between gap-3 pt-2">
        <button type="button" className="btn btn-outline btn-primary" onClick={onClose}>
          Annuler
        </button>
        <button type="button" className="btn btn-primary" disabled={disabled} onClick={onConfirm}>
          Valider
        </button>
      </div>
    </div>
  </RightSideDrawer>
);

export default SelectionDrawer;
