import { followUpFormListPath } from "../follow-up-form.paths";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardList } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate, useParams } from "react-router";
import Header from "../../../components/headers/Header";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { followUpFormApi, followUpFormKeys } from "../api/follow-up-form.api";
import FollowUpFormEditor from "../components/FollowUpFormEditor";
import { toFormValues } from "../follow-up-form.schema";
import type { FollowUpFormPayload } from "../follow-up-form.types";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import { skipUnsavedChangesWarning } from "../../../components/UI/unsaved-changes/unsaved-changes";

export default function FollowUpFormEdit() {
  const formId = Number(useParams().formId);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const form = useQuery({
    queryKey: followUpFormKeys.detail(formId),
    queryFn: () => followUpFormApi.detail(formId),
  });

  const update = useMutation({
    mutationFn: (payload: FollowUpFormPayload) =>
      followUpFormApi.update(formId, payload),
    onSuccess: async () => {
      toast.success("Formulaire de suivi enregistré.");
      await queryClient.invalidateQueries({ queryKey: followUpFormKeys.all });
      skipUnsavedChangesWarning();
      await navigate(followUpFormListPath);
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Le formulaire n'a pas pu être enregistré.")),
  });

  return (
    <PageWrapper as="main">
      <Header
        title="Formulaire de suivi"
        description="Modifiez le formulaire de suivi de ce parcours"
        icon={ClipboardList}
      />
      {form.isPending ? (
        <LoadingSkeleton variant="cards" label="Chargement du formulaire" />
      ) : form.isError ? (
        <ErrorStatePlaceholder
          title="Le formulaire n'a pas pu être chargé"
          description={getApiErrorMessage(form.error, "Réessayez dans un instant.")}
          onRetry={() => void form.refetch()}
        />
      ) : (
        <FollowUpFormEditor
          key={form.data.id}
          parcours={form.data.parcours}
          defaultValues={toFormValues(form.data.questions, form.data.sendDelay)}
          submitLabel="Enregistrer"
          permission="update"
          isSaving={update.isPending}
          onSubmit={update.mutate}
        />
      )}
    </PageWrapper>
  );
}
