import { followUpFormListPath } from "../follow-up-form.paths";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, GraduationCap, Rocket, Undo2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import FloatingBottomNavigation from "../../../components/buttons/FloatingBottomNavigation";
import SelectableSubCard from "../../../components/UI/selectable-sub-card";
import LoadingSkeleton from "../../../components/loaders/LoadingSkeleton";
import { courseApi } from "../../course/api/course.api";
import { followUpFormApi, followUpFormKeys } from "../api/follow-up-form.api";
import ErrorStatePlaceholder from "../../../components/UI/error-state-placeholder";
import EmptyStatePlaceholder from "../../../components/UI/empty-state-placeholder";
import NoPublishedParcours from "./NoPublishedParcours";

type Item = {
  id: number;
  title: string;
  isPublished?: boolean;
  canManage?: boolean;
};

/** Choix de la formation puis du parcours, présenté comme dans l'import de cours. */
const ParcoursPicker = ({
  onConfirm,
}: {
  onConfirm: (parcoursId: number) => void;
}) => {
  const [formationId, setFormationId] = useState<number | null>(null);
  const [parcoursId, setParcoursId] = useState<number | null>(null);

  const formations = useQuery({
    queryKey: ["course-import", "formations"],
    queryFn: courseApi.queries.formationsList,
  });
  const parcours = useQuery({
    queryKey: ["course-import", "parcours", formationId],
    queryFn: () => courseApi.queries.parcoursByFormationId(formationId!),
    enabled: formationId !== null,
  });
  const forms = useQuery({
    queryKey: followUpFormKeys.list(),
    queryFn: followUpFormApi.list,
  });

  const formationsList = (formations.data ?? []) as Item[];
  const formationParcours = (parcours.data?.data ?? []) as Item[];
  // Seuls les parcours publiés peuvent recevoir un formulaire.
  const parcoursList = formationParcours.filter((item) => item.isPublished);
  const drafts = formationParcours.filter(
    (item) => !item.isPublished && item.canManage !== false,
  );
  const existingForm = forms.data?.find(
    (form) => form.parcoursId === parcoursId,
  );

  if (formations.isPending) {
    return (
      <LoadingSkeleton variant="cards" label="Chargement des formations" />
    );
  }
  if (formations.isError || parcours.isError) {
    return (
      <ErrorStatePlaceholder
        title="Les formations et parcours n'ont pas pu être chargés"
        onRetry={() => {
          void formations.refetch();
          if (formationId !== null) void parcours.refetch();
        }}
      />
    );
  }

  if (formationsList.length === 0) {
    return (
      <EmptyStatePlaceholder icon={GraduationCap} title="Aucune formation disponible">
        <Link className="btn btn-outline btn-primary" to={followUpFormListPath}>
          <Undo2 className="size-4" aria-hidden="true" /> Retour
        </Link>
      </EmptyStatePlaceholder>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-4 rounded-xl border border-base-300 p-4">
        <h3 className="text-lg font-bold">Choisir une formation</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {formationsList.map((formation) => (
            <SelectableSubCard
              key={formation.id}
              data={formation}
              icon={<GraduationCap size={20} />}
              isSelected={formation.id === formationId}
              onSelect={() => {
                setFormationId(formation.id);
                setParcoursId(null);
              }}
            />
          ))}
        </div>
      </section>

      {formationId !== null && (
        <section className="flex flex-col gap-4 rounded-xl border border-base-300 p-4">
          <h3 className="text-lg font-bold">Choisir un parcours *</h3>
          {parcours.isPending ? (
            <LoadingSkeleton variant="cards" label="Chargement des parcours" />
          ) : formationParcours.length === 0 ? (
            <EmptyStatePlaceholder compact withBorder={false} icon={Rocket} title="Aucun parcours créé pour cette formation" />
          ) : parcoursList.length === 0 ? (
            <NoPublishedParcours drafts={drafts} />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {parcoursList.map((item) => (
                <SelectableSubCard
                  key={item.id}
                  data={item}
                  icon={<Rocket size={20} />}
                  isSelected={item.id === parcoursId}
                  onSelect={() => setParcoursId(item.id)}
                />
              ))}
            </div>
          )}
          {existingForm && (
            <p role="status" className="alert alert-info text-sm">
              Ce parcours a déjà un formulaire de suivi. Continuez pour le
              modifier.
            </p>
          )}
        </section>
      )}

      <FloatingBottomNavigation
        startActions={
          <Link className="btn btn-outline" to={followUpFormListPath}>
            <Undo2 className="size-4" aria-hidden="true" /> Retour
          </Link>
        }
        endActions={
          <button
            type="button"
            className="btn btn-primary"
            disabled={parcoursId === null}
            onClick={() => parcoursId !== null && onConfirm(parcoursId)}
          >
            Continuer <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        }
      />
    </div>
  );
};

export default ParcoursPicker;
