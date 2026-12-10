import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import Modal from "../../../components/UI/modal/modal";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { formatTitle } from "../../../utils/helpers/text-helpers";
import { followUpFormApi, followUpFormKeys } from "../api/follow-up-form.api";
import type { FollowUpForm } from "../follow-up-form.types";
import ModalSubject from "../../../components/UI/modal/modal-subject";
import DeletionImpactList from "../../../components/UI/modal/DeletionImpactList";


type Props = {
  form: FollowUpForm;
  onClose: () => void;
};

const DeleteFollowUpFormModal = ({ form, onClose }: Props) => {
  const queryClient = useQueryClient();
  const deletion = useMutation({
    mutationFn: () => followUpFormApi.remove(form.id),
    onSuccess: async () => {
      toast.success("Formulaire de suivi supprimé.");
      onClose();
      await queryClient.invalidateQueries({ queryKey: followUpFormKeys.all });
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Le formulaire n'a pas pu être supprimé.")),
  });

  return (
    <Modal
      title="Supprimer le formulaire de suivi"
      leftLabel="Annuler"
      rightLabel="Supprimer"
      isSubmitting={deletion.isPending}
      onLeftClick={onClose}
      onRightClick={() => deletion.mutate()}
    >
      <p className="py-4">
        Le formulaire de suivi du parcours «&nbsp;<ModalSubject>{formatTitle(form.parcours.title)}</ModalSubject>&nbsp;» sera
        définitivement supprimé, ainsi que :
      </p>
      <DeletionImpactList type="follow-up-form" id={form.id} />
    </Modal>
  );
};

export default DeleteFollowUpFormModal;
