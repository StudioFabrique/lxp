import { useQuery } from "@tanstack/react-query";
import { ExternalLink, FileText } from "lucide-react";
import { useFormContext } from "react-hook-form";
import { Link } from "react-router";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import EmptyStatePlaceholder from "../../../components/UI/empty-state-placeholder";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import Modal from "../../../components/UI/modal/modal";
import { cn } from "../../../utils/cn";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { notificationApi, notificationKeys } from "../api/notification.api";
import { templateListPath } from "../notification.paths";
import type { MessageFormValues } from "../notification.schema";
import type { NotificationTemplate } from "../notification.types";
import TemplateOption from "./TemplateOption";

/** À rendre hors du formulaire : les boutons de la modale ne doivent pas le soumettre. */
const TemplateLibraryModal = ({ onClose }: { onClose: () => void }) => {
  const { setValue, formState } = useFormContext<MessageFormValues>();
  const query = useQuery({
    queryKey: notificationKeys.templates(),
    queryFn: notificationApi.templates,
    // Les modèles ont pu changer dans l'onglet de gestion.
    refetchOnMount: "always",
    // Retour depuis l'onglet de gestion : la liste se met à jour au focus.
    refetchOnWindowFocus: true,
  });

  const apply = ({ subject, body }: NotificationTemplate) => {
    const options = { shouldDirty: true, shouldValidate: formState.isSubmitted };
    setValue("subject", subject, options);
    setValue("body", body, options);
    onClose();
  };

  return (
    <Modal
      title="Modèles de messages"
      leftLabel="Fermer"
      onLeftClick={onClose}
      headerActions={
        // Nouvel onglet : la notification en cours de rédaction est conservée.
        <Link className="btn btn-outline btn-primary btn-sm" to={templateListPath} target="_blank">
          Gérer les modèles
          <span className="sr-only">(nouvel onglet)</span>
          <ExternalLink className="size-4" aria-hidden="true" />
        </Link>
      }
    >
      <div
        className={cn("flex flex-col gap-3", query.data?.length === 0 ? "pt-12" : "py-4")}
      >
        {query.isPending && <LoadingSkeleton variant="rows" label="Chargement des modèles" />}
        {query.isError && (
          <ErrorStatePlaceholder
            compact
            title="Les modèles n'ont pas pu être chargés"
            description={getApiErrorMessage(query.error, "Réessayez dans un instant.")}
            onRetry={() => void query.refetch()}
          />
        )}
        {query.data?.length === 0 && (
          <EmptyStatePlaceholder compact withBorder={false} icon={FileText} title="Aucun modèle" />
        )}
        {Boolean(query.data?.length) && (
          <p className="text-sm text-base-content/70">
            Utiliser un modèle remplace l'objet et le message saisis.
          </p>
        )}
        {query.data?.map((template) => (
          <TemplateOption key={template.id} template={template} onUse={apply} />
        ))}
      </div>
    </Modal>
  );
};

export default TemplateLibraryModal;
