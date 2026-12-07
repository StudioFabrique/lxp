import Modal from "../../../components/UI/modal/modal";

type Props = {
  onCancel: () => void;
  onConfirm: () => void;
};

const FollowUpFormMissingModal = ({ onCancel, onConfirm }: Props) => (
  <Modal
    title="Formulaire de suivi"
    leftLabel="Annuler"
    rightLabel="Commencer la création"
    onLeftClick={onCancel}
    onRightClick={onConfirm}
  >
    <p className="py-4">
      Aucun formulaire de suivi n'a été encore créé pour ce parcours, voulez-vous commencer sa
      création ?
    </p>
  </Modal>
);

export default FollowUpFormMissingModal;
