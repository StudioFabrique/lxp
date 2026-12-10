import Modal from "../../../../../components/UI/modal/modal";
import { BookOpen, TriangleAlert, Users } from "lucide-react";
import ModalDetailList from "../../../../../components/UI/modal/modal-detail-list";

type Props = {
  isSubmitting: boolean;
  /** Aucun cours publié et visible : les apprenants verront un parcours sans contenu. */
  hasNoVisibleCourse?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

const PublishParcoursModal = ({
  isSubmitting,
  hasNoVisibleCourse = false,
  onConfirm,
  onCancel,
}: Props) => (
  <Modal
    title="Publier le parcours"
    leftLabel="Annuler"
    onLeftClick={onCancel}
    rightLabel="Publier"
    rightClassName="btn-primary"
    onRightClick={onConfirm}
    isSubmitting={isSubmitting}
  >
    <p className="py-4">Souhaitez-vous publier ce parcours ?</p>
    <ModalDetailList
      items={[
        {
          icon: Users,
          label: "Le parcours sera visible par les apprenants rattachés",
        },
        hasNoVisibleCourse
          ? {
              icon: TriangleAlert,
              label:
                "Aucun cours n’est publié et visible : les apprenants verront « Pas encore de contenu ». Publiez au moins un cours depuis le contenu du module.",
            }
          : {
              icon: BookOpen,
              label: "Seuls les cours publiés et visibles leur sont proposés",
            },
      ]}
    />
  </Modal>
);

export default PublishParcoursModal;
