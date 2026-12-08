import { useQuery } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { Link } from "react-router";
import Header from "../../../components/headers/Header";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { notificationApi, notificationKeys } from "../api/notification.api";
import MessageForm from "../components/MessageForm";
import { messageListPath } from "../notification.paths";

export default function MessageCreate() {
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
        <Link className="btn btn-ghost" to={messageListPath}>
          Annuler
        </Link>
      </Header>
      {groups.isPending && <LoadingSkeleton variant="detail" label="Chargement du formulaire" />}
      {groups.isError && (
        <ErrorStatePlaceholder
          title="Le formulaire d'envoi n'a pas pu être chargé"
          description={getApiErrorMessage(groups.error, "Réessayez dans un instant.")}
          onRetry={() => void groups.refetch()}
        />
      )}
      {groups.data && <MessageForm groups={groups.data} />}
    </PageWrapper>
  );
}
