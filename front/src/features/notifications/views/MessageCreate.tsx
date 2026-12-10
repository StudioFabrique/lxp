import { useQuery } from "@tanstack/react-query";
import { Eye, Send } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import Header from "../../../components/headers/Header";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { notificationApi, notificationKeys } from "../api/notification.api";
import MessageForm from "../components/MessageForm";
import { messageFormId } from "../message-form";
import { messageListPath } from "../notification.paths";
import DisabledReason from "../../../components/UI/disabled-reason";

export default function MessageCreate() {
  const [hasChanges, setHasChanges] = useState(false);
  const groups = useQuery({
    queryKey: notificationKeys.groups(),
    queryFn: notificationApi.groups,
  });

  return (
    <PageWrapper as="main">
      <Header
        title="Nouvelle notification"
        description="Le message est envoyé par e-mail à chaque destinataire"
        icon={Send}
        keepActionsInPage
      >
        <div className="flex gap-2">
          <Link className="btn btn-outline" to={messageListPath}>
            Annuler
          </Link>
          {/* Rattaché au formulaire par `form` : le bouton est hors de la balise, Entrée reste valide. */}
          <DisabledReason reason={hasChanges ? undefined : "Rédigez le message avant de l'envoyer"} position="bottom">
<button type="submit" form={messageFormId} className="btn btn-primary" disabled={!groups.data || !hasChanges}>
            <Eye className="size-5" aria-hidden="true" />
            Afficher l'aperçu et envoyer
          </button>
</DisabledReason>
        </div>
      </Header>
      {groups.isPending && <LoadingSkeleton variant="detail" label="Chargement du formulaire" />}
      {groups.isError && (
        <ErrorStatePlaceholder
          title="Le formulaire d'envoi n'a pas pu être chargé"
          description={getApiErrorMessage(groups.error, "Réessayez dans un instant.")}
          onRetry={() => void groups.refetch()}
        />
      )}
      {groups.data && <MessageForm groups={groups.data} onHasChanges={setHasChanges} />}
    </PageWrapper>
  );
}
