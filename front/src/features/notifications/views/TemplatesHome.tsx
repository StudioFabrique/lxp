import { useQuery } from "@tanstack/react-query";
import { FileText, Plus, PlusCircle } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import Header from "../../../components/headers/Header";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import HierarchicalListCard from "../../../components/UI/hierarchical-list-card/HierarchicalListCard";
import EmptyStatePlaceholder from "../../../components/UI/empty-state-placeholder";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { notificationApi, notificationKeys } from "../api/notification.api";
import DeleteTemplateModal from "../components/DeleteTemplateModal";
import TemplateCard from "../components/TemplateCard";
import { newTemplatePath } from "../notification.paths";
import type { NotificationTemplate } from "../notification.types";

export default function TemplatesHome() {
  const [toDelete, setToDelete] = useState<NotificationTemplate | null>(null);
  const query = useQuery({
    queryKey: notificationKeys.templates(),
    queryFn: notificationApi.templates,
  });

  return (
    <PageWrapper as="main">
      <Header
        title="Modèles de messages"
        description="Réutilisez un objet et un contenu, variables comprises"
        icon={FileText}
      >
        <Link className="btn btn-primary" to={newTemplatePath}>
          <PlusCircle className="size-5" aria-hidden="true" />
          Créer un modèle
        </Link>
      </Header>
      {query.isPending && <LoadingSkeleton variant="block" label="Chargement des modèles" />}
      {query.isError && (
        <ErrorStatePlaceholder
          title="Les modèles n'ont pas pu être chargés"
          description={getApiErrorMessage(query.error, "Réessayez dans un instant.")}
          onRetry={() => void query.refetch()}
        />
      )}
      {query.data?.length === 0 && (
        <EmptyStatePlaceholder icon={FileText} title="Aucun modèle">
          <Link className="btn btn-primary" to={newTemplatePath}>
            <PlusCircle className="size-5" aria-hidden="true" />
            Créer un modèle
          </Link>
        </EmptyStatePlaceholder>
      )}
      {query.data && query.data.length > 0 && (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
          {query.data.map((template) => (
            <TemplateCard key={template.id} template={template} onDelete={setToDelete} />
          ))}
          <HierarchicalListCard
            placeholder={
              <Link className="btn btn-dash" to={newTemplatePath}>
                <Plus className="size-[1.2em]" aria-hidden="true" />
                Créer un modèle
              </Link>
            }
          />
        </section>
      )}
      {toDelete && <DeleteTemplateModal template={toDelete} onClose={() => setToDelete(null)} />}
    </PageWrapper>
  );
}
