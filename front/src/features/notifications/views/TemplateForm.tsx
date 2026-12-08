import { useQuery } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import { Link, useParams } from "react-router";
import Header from "../../../components/headers/Header";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import EmptyStatePlaceholder from "../../../components/UI/empty-state-placeholder";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { notificationApi, notificationKeys } from "../api/notification.api";
import TemplateEditor from "../components/TemplateEditor";
import { templateListPath } from "../notification.paths";

export default function TemplateForm() {
  const { templateId } = useParams();
  const query = useQuery({
    queryKey: notificationKeys.templates(),
    queryFn: notificationApi.templates,
    enabled: Boolean(templateId),
  });
  const template = query.data?.find((item) => String(item.id) === templateId);

  const renderBody = () => {
    if (!templateId) return <TemplateEditor />;
    if (query.isPending) {
      return <LoadingSkeleton variant="detail" label="Chargement du modèle" />;
    }
    if (query.isError) {
      return (
        <ErrorStatePlaceholder
          title="Le modèle n'a pas pu être chargé"
          description={getApiErrorMessage(query.error, "Réessayez dans un instant.")}
          onRetry={() => void query.refetch()}
        />
      );
    }
    if (!template?.canManage) {
      return <EmptyStatePlaceholder icon={FileText} title="Ce modèle n'est pas modifiable" />;
    }
    return <TemplateEditor key={template.id} template={template} />;
  };

  return (
    <PageWrapper as="main">
      <Header
        title={templateId ? "Modifier le modèle" : "Nouveau modèle"}
        icon={FileText}
        keepActionsInPage
      >
        <Link className="btn btn-ghost" to={templateListPath}>
          Annuler
        </Link>
      </Header>
      {renderBody()}
    </PageWrapper>
  );
}
