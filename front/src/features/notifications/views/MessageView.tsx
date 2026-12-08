import { useQuery } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import { Link, useParams } from "react-router";
import Header from "../../../components/headers/Header";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { notificationApi, notificationKeys } from "../api/notification.api";
import MessageContent from "../components/MessageContent";
import MessageRecipients from "../components/MessageRecipients";
import { messageListPath } from "../notification.paths";

export default function MessageView() {
  const messageId = Number(useParams().messageId);
  const query = useQuery({
    queryKey: notificationKeys.message(messageId),
    queryFn: () => notificationApi.message(messageId),
  });

  return (
    <PageWrapper as="main">
      <Header title="Message envoyé" icon={Mail}>
        <Link className="btn btn-ghost" to={messageListPath}>
          Retour aux messages
        </Link>
      </Header>
      {query.isPending && <LoadingSkeleton variant="detail" label="Chargement du message" />}
      {query.isError && (
        <ErrorStatePlaceholder
          title="Le message n'a pas pu être chargé"
          description={getApiErrorMessage(query.error, "Réessayez dans un instant.")}
          onRetry={() => void query.refetch()}
        />
      )}
      {query.data && (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[2fr_1fr]">
          <MessageContent message={query.data} />
          <MessageRecipients message={query.data} />
        </div>
      )}
    </PageWrapper>
  );
}
