import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleCheck, ClipboardList } from "lucide-react";
import toast from "react-hot-toast";
import { Link, useParams } from "react-router";
import Header from "../../../components/headers/Header";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import EmptyStatePlaceholder from "../../../components/UI/empty-state-placeholder";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { formatTitle } from "../../../utils/helpers/text-helpers";
import { studentFollowUpApi, studentFollowUpKeys } from "../api/student-follow-up.api";
import FollowUpAnswersForm from "../components/FollowUpAnswersForm";
import type { FollowUpAnswersValues } from "../follow-up-answer.schema";

export default function FollowUpAnswer() {
  const formId = Number(useParams().formId);
  const queryClient = useQueryClient();
  const form = useQuery({
    queryKey: studentFollowUpKeys.detail(formId),
    queryFn: () => studentFollowUpApi.detail(formId),
  });
  const sending = useMutation({
    mutationFn: (answers: FollowUpAnswersValues["answers"]) =>
      studentFollowUpApi.answer(formId, answers),
    onSuccess: async () => {
      toast.success("Vos réponses ont été envoyées.");
      await queryClient.invalidateQueries({ queryKey: studentFollowUpKeys.all });
    },
    // La saisie reste en place pour corriger ou réessayer.
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Vos réponses n'ont pas pu être envoyées.")),
  });

  return (
    <PageWrapper as="main">
      <Header
        title="Formulaire de suivi"
        description={
          form.data ? `Parcours : ${formatTitle(form.data.parcoursTitle)}` : "Donnez votre avis"
        }
        icon={ClipboardList}
      />
      {form.isPending ? (
        <LoadingSkeleton variant="rows" label="Chargement du formulaire" />
      ) : form.isError ? (
        <ErrorStatePlaceholder
          title="Le formulaire n'a pas pu être chargé"
          description={getApiErrorMessage(form.error, "Réessayez dans un instant.")}
          onRetry={() => void form.refetch()}
        />
      ) : form.data.answeredAt ? (
        <EmptyStatePlaceholder icon={CircleCheck} title="Merci, vos réponses sont enregistrées">
          <Link className="btn btn-primary" to="/student/dashboard">
            Retour à l'accueil
          </Link>
        </EmptyStatePlaceholder>
      ) : (
        <FollowUpAnswersForm
          key={formId}
          questions={form.data.questions}
          isSending={sending.isPending}
          onSubmit={sending.mutate}
        />
      )}
    </PageWrapper>
  );
}
