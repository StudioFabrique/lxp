import Modal from "../../../../../components/UI/modal/modal";
import { BookOpen, TriangleAlert, Users } from "lucide-react";
import ModalDetailList from "../../../../../components/UI/modal/modal-detail-list";
import ModalSubject from "../../../../../components/UI/modal/modal-subject";

type Props = {
  isSubmitting: boolean;
  parcoursTitle?: string;
  /** Aucun cours publié et visible : les apprenants verront un parcours sans contenu. */
  hasNoVisibleCourse?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

const PublishParcoursModal = ({
  isSubmitting,
  parcoursTitle,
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
    <p className="py-4">
      Souhaitez-vous publier{" "}
      {parcoursTitle ? (
        <>
          le parcours «&nbsp;<ModalSubject>{parcoursTitle}</ModalSubject>&nbsp;»
        </>
      ) : (
        "ce parcours"
      )}{" "}
      ?
    </p>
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
