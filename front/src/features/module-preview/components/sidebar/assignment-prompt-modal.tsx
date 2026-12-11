import TableActionsModal from "../../../../components/table/TableActionsModal";

type Props = {
  isOpen: boolean;
  onAccept: () => void;
  onDecline: () => void;
};

/** Proposée une fois le cours créé ; le devoir reste ajoutable depuis le menu du cours. */
export default function AssignmentPromptModal({
  isOpen,
  onAccept,
  onDecline,
}: Readonly<Props>) {
  if (!isOpen) return null;

  return (
    <TableActionsModal
      isOpen
      onCancel={onDecline}
      title="Exiger la remise d’un devoir ?"
      description="Le devoir devient la dernière étape obligatoire du cours. Vous pourrez aussi l’ajouter plus tard depuis le menu du cours."
    >
      <button type="button" className="btn btn-primary" onClick={onAccept}>
        Exiger un devoir
      </button>
    </TableActionsModal>
  );
}
