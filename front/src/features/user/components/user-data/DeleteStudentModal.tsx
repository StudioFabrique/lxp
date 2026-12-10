import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useNavigate } from "react-router";
import DeletionImpactList from "../../../../components/UI/modal/DeletionImpactList";
import Modal from "../../../../components/UI/modal/modal";
import ModalSubject from "../../../../components/UI/modal/modal-subject";
import { getApiErrorMessage } from "../../../../utils/helpers/api-error-message";
import { userApi } from "../../api/user.api";

type Props = {
  studentId: string;
  studentName: string;
  onClose: () => void;
};

export default function DeleteStudentModal({
  studentId,
  studentName,
  onClose,
}: Readonly<Props>) {
  const navigate = useNavigate();
  const deletion = useMutation({
    mutationFn: () => userApi.mutations.deleteOne(studentId),
    onSuccess: () => {
      toast.success("Apprenant supprimé avec succès");
      void navigate("/admin/user", { replace: true });
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "Impossible de supprimer cet apprenant."),
      ),
  });

  return (
    <Modal
      title="Supprimer l'apprenant"
      leftLabel="Annuler"
      rightLabel="Supprimer"
      rightClassName="btn-error"
      isSubmitting={deletion.isPending}
      onLeftClick={() => {
        if (!deletion.isPending) onClose();
      }}
      onRightClick={() => deletion.mutate()}
    >
      <p className="py-4">
        Le compte de <ModalSubject>{studentName}</ModalSubject> sera
        définitivement supprimé, ainsi que :
      </p>
      <DeletionImpactList type="user" id={studentId} />
    </Modal>
  );
}
