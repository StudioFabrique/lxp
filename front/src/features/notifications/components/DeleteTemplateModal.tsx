import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import Modal from "../../../components/UI/modal/modal";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { notificationApi, notificationKeys } from "../api/notification.api";
import type { NotificationTemplate } from "../notification.types";
import ModalSubject from "../../../components/UI/modal/modal-subject";

type Props = { template: NotificationTemplate; onClose: () => void };

const DeleteTemplateModal = ({ template, onClose }: Props) => {
  const queryClient = useQueryClient();
  const deletion = useMutation({
    mutationFn: () => notificationApi.removeTemplate(template.id),
    onSuccess: async () => {
      toast.success("Modèle supprimé.");
      onClose();
      await queryClient.invalidateQueries({ queryKey: notificationKeys.templates() });
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Le modèle n'a pas pu être supprimé.")),
  });

  return (
    <Modal
      title="Supprimer le modèle"
      leftLabel="Annuler"
      rightLabel="Supprimer"
      isSubmitting={deletion.isPending}
      onLeftClick={onClose}
      onRightClick={() => deletion.mutate()}
    >
      <p className="py-4">
        Le modèle «&nbsp;<ModalSubject>{template.name}</ModalSubject>&nbsp;» sera supprimé définitivement. Les messages déjà envoyés sont
        conservés.
      </p>
    </Modal>
  );
};

export default DeleteTemplateModal;
