import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Inbox, Undo2 } from "lucide-react";
import { Link, useParams } from "react-router";
import Header from "../../../components/headers/Header";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import EmptyStatePlaceholder from "../../../components/UI/empty-state-placeholder";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { formatNumber } from "../../../utils/helpers/format-number";
import { formatTitle } from "../../../utils/helpers/text-helpers";
import { followUpFormApi, followUpFormKeys } from "../api/follow-up-form.api";
import QuestionSummaryCard from "../components/QuestionSummaryCard";
import StudentResponse from "../components/StudentResponse";
import { followUpFormListPath } from "../follow-up-form.paths";
import { summarizeResponses } from "../responses-summary";

export default function FollowUpResponses() {
  const formId = Number(useParams().formId);
  const query = useQuery({
    queryKey: followUpFormKeys.responses(formId),
    queryFn: () => followUpFormApi.responses(formId),
  });

  const renderBody = () => {
    if (query.isPending) {
      return <LoadingSkeleton variant="rows" label="Chargement des réponses" />;
    }
    if (query.isError) {
      return (
        <ErrorStatePlaceholder
          title="Les réponses n'ont pas pu être chargées"
          description={getApiErrorMessage(query.error, "Réessayez dans un instant.")}
          onRetry={() => void query.refetch()}
        />
      );
    }
    const { responses, sentCount, failedCount } = query.data;
    const stats = [
      { label: "Formulaires envoyés", value: sentCount },
      { label: "Réponses reçues", value: responses.length },
      { label: "Échecs d'envoi", value: failedCount },
    ];
    return (
      <>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-box border border-base-300 bg-base-200 p-4">
              <dt className="text-sm text-base-content/70">{stat.label}</dt>
              <dd className="text-2xl font-extrabold text-primary">{formatNumber(stat.value)}</dd>
            </div>
          ))}
        </dl>
        {responses.length === 0 ? (
          <EmptyStatePlaceholder
            icon={Inbox}
            title="Aucune réponse pour l'instant"
            description="Les réponses apparaîtront ici dès que des apprenants auront répondu."
          />
        ) : (
          <>
            <h3 className="text-xl font-bold text-primary">Synthèse par question</h3>
            {summarizeResponses(responses).map((summary) => (
              <QuestionSummaryCard key={summary.key} summary={summary} />
            ))}
            <h3 className="text-xl font-bold text-primary">Réponses par apprenant</h3>
            {responses.map((response) => (
              <StudentResponse key={response.id} response={response} />
            ))}
          </>
        )}
      </>
    );
  };

  return (
    <PageWrapper as="main">
      <Header
        title="Réponses au formulaire de suivi"
        description={
          query.data
            ? `Parcours : ${formatTitle(query.data.parcours.title)}`
            : "Consultez les retours des apprenants"
        }
        icon={ClipboardList}
      >
        <Link className="btn btn-outline btn-primary" to={followUpFormListPath}>
          <Undo2 className="size-4" aria-hidden="true" /> Retour
        </Link>
      </Header>
      {renderBody()}
    </PageWrapper>
  );
}
