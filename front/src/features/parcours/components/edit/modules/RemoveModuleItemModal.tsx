import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import Modal from "../../../../../components/UI/modal/modal";

type Props = {
  title: string;
  message: ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function RemoveModuleItemModal({
  title,
  message,
  onCancel,
  onConfirm,
}: Readonly<Props>) {
  // Hors de la carte, dont l'effet de survol enfermerait la modale.
  return createPortal(
    <Modal
      title={title}
      leftLabel="Annuler"
      rightLabel="Retirer"
      rightClassName="btn-error"
      onLeftClick={onCancel}
      onRightClick={onConfirm}
    >
      <p className="py-4">{message}</p>
    </Modal>,
    document.body,
  );
}
