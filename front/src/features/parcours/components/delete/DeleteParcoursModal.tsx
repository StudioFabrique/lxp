import { useId, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Copy } from "lucide-react";
import toast from "react-hot-toast";

import Modal from "../../../../components/UI/modal/modal";
import { getApiErrorMessage } from "../../../../utils/helpers/api-error-message";
import { formatTitle } from "../../../../utils/helpers/text-helpers";
import { parcoursApi } from "../../api/parcours.api";
import ModalSubject from "../../../../components/UI/modal/modal-subject";
import DeletionImpactList from "../../../../components/UI/modal/DeletionImpactList";

type Props = {
  parcours: { id: number; title: string };
  onClose: () => void;
  onDeleted?: () => void;
};

/** Suppression d'un parcours, confirmée par la saisie de son titre. */
export default function DeleteParcoursModal({
  parcours,
  onClose,
  onDeleted,
}: Readonly<Props>) {
  const queryClient = useQueryClient();
  const [confirmation, setConfirmation] = useState("");
  const isConfirmed = confirmation.trim() === parcours.title;
  const inputId = useId();
  const [isCopied, setIsCopied] = useState(false);

  const copyTitle = async () => {
    try {
      await navigator.clipboard.writeText(parcours.title);
      setIsCopied(true);
    } catch {
      toast.error("Le titre n'a pas pu être copié.");
    }
  };

  const deletion = useMutation({
    mutationFn: () => parcoursApi.mutations.deleteParcours(parcours.id),
    onSuccess: (response) => {
      toast.success(response.message);
      void queryClient.invalidateQueries({ queryKey: ["root-parcours"] });
      onClose();
      onDeleted?.();
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "Le parcours n'a pas pu être supprimé."),
      ),
  });

  return (
    <Modal
      title={`Supprimer le parcours « ${formatTitle(parcours.title)} »`}
      leftLabel="Annuler"
      rightLabel="Supprimer"
      rightDisabled={!isConfirmed}
      rightDisabledReason="Saisissez le titre du parcours pour confirmer"
      isSubmitting={deletion.isPending}
      onLeftClick={() => {
        if (!deletion.isPending) onClose();
      }}
      onRightClick={() => {
        if (isConfirmed) deletion.mutate();
      }}
      modalBoxStyle="max-w-xl"
    >
      <div className="flex flex-col gap-4 py-5">
        <p>Les éléments suivants seront définitivement supprimés :</p>
        <DeletionImpactList type="parcours" id={parcours.id} />
        <div className="flex flex-col gap-2">
          {/* Le bouton reste hors du `label`, qui désignerait sinon le bouton au lieu du champ. */}
          <p className="text-sm font-semibold">
            <label htmlFor={inputId}>Saisissez </label>«&nbsp;
            <ModalSubject>{parcours.title}</ModalSubject>
            <button
              type="button"
              className="btn btn-ghost btn-xs btn-square mx-1 align-middle"
              onClick={() => void copyTitle()}
              aria-label={isCopied ? "Titre copié" : "Copier le titre"}
              title={isCopied ? "Titre copié" : "Copier le titre"}
            >
              {isCopied ? (
                <Check className="size-3.5 text-success" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5" aria-hidden="true" />
              )}
            </button>
            » <label htmlFor={inputId}>pour confirmer.</label>
          </p>
          <input
            id={inputId}
            className="input input-bordered w-full"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="off"
            autoFocus
            disabled={deletion.isPending}
            aria-label={`Saisissez « ${parcours.title} » pour confirmer.`}
          />
        </div>
      </div>
    </Modal>
  );
}
