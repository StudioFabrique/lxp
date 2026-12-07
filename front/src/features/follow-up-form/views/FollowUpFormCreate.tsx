import { followUpFormListPath } from "../follow-up-form.paths";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardList } from "lucide-react";
import toast from "react-hot-toast";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import Header from "../../../components/headers/Header";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import EmptyStatePlaceholder from "../../../components/UI/empty-state-placeholder";
import PageWrapper from "../../../components/wrappers/PageWrapper";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { followUpFormApi, followUpFormKeys } from "../api/follow-up-form.api";
import FollowUpFormEditor from "../components/FollowUpFormEditor";
import ParcoursPicker from "../components/ParcoursPicker";
import { toFormValues } from "../follow-up-form.schema";
import type { FollowUpFormPayload } from "../follow-up-form.types";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";

export default function FollowUpFormCreate() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedId = Number(searchParams.get("parcoursId"));
  const parcoursId = Number.isInteger(requestedId) && requestedId > 0 ? requestedId : null;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const target = useQuery({
    queryKey: followUpFormKeys.parcours(parcoursId ?? 0),
    queryFn: () => followUpFormApi.byParcours(parcoursId!),
    enabled: parcoursId !== null,
  });

  const creation = useMutation({
    mutationFn: (payload: FollowUpFormPayload) =>
      followUpFormApi.create(parcoursId!, payload),
    onSuccess: async () => {
      toast.success("Formulaire de suivi créé.");
      // La page quitte la création avant le rafraîchissement, qui sinon la redirigerait vers la modification.
      await navigate(followUpFormListPath);
      await queryClient.invalidateQueries({ queryKey: followUpFormKeys.all });
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Le formulaire n'a pas pu être créé.")),
  });

  const renderBody = () => {
    if (parcoursId === null) {
      return <ParcoursPicker onConfirm={(id) => setSearchParams({ parcoursId: String(id) })} />;
    }
    if (target.isPending) {
      return <LoadingSkeleton variant="cards" label="Chargement du parcours" />;
    }
    if (target.isError) {
      return (
        <ErrorStatePlaceholder
          title="Le parcours n'a pas pu être chargé"
          description={getApiErrorMessage(target.error, "Réessayez dans un instant.")}
          onRetry={() => void target.refetch()}
        />
      );
    }
    // Un seul formulaire par parcours : s'il existe, on le modifie.
    if (target.data.form) {
      return <Navigate replace to={`/admin/follow-up-forms/${target.data.form.id}`} />;
    }
    if (!target.data.isPublished) {
      return (
        <EmptyStatePlaceholder
          icon={ClipboardList}
          title="Ce parcours n'est pas publié"
          description="Publiez le parcours avant de créer son formulaire de suivi."
        >
          <Link className="btn btn-primary" to={`/admin/parcours/edit/${parcoursId}`}>
            Ouvrir le parcours
          </Link>
        </EmptyStatePlaceholder>
      );
    }
    return (
      <FollowUpFormEditor
        key={parcoursId}
        parcours={target.data.parcours}
        defaultValues={toFormValues()}
        submitLabel="Créer le formulaire"
        permission="write"
        isSaving={creation.isPending}
        onSubmit={creation.mutate}
      />
    );
  };

  return (
    <PageWrapper as="main">
      <Header
        title="Nouveau formulaire de suivi"
        description="Choisissez un parcours puis rédigez vos questions"
        icon={ClipboardList}
      />
      {renderBody()}
    </PageWrapper>
  );
}
