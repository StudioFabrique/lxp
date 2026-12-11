import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useFormContext } from "react-hook-form";
import BoxWrapper from "../../../../../src/components/wrappers/BoxWrapper";
import { ExternalLink } from "lucide-react";
import { groupApi } from "../../api/group.api";
import type { GroupFormValues } from "../../group.schema";
import { formatTitle } from "../../../../utils/helpers/text-helpers";
import ModifiedIndicator from "../../../../components/form/ModifiedIndicator";

const GroupFormDetails = () => {
  const {
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<GroupFormValues>();
  const formationId = watch("formationId");
  const selectedParcoursId = watch("parcoursId");

  const handleFormation = (id: number) => {
    setValue("formationId", id, { shouldDirty: true });
    setValue("parcoursId", 0, { shouldDirty: true, shouldValidate: true });
  };

  const { data: formations = [], isLoading: isLoadingFormations } = useQuery({
    queryKey: ["formations", "group-form"],
    queryFn: groupApi.queries.getFormations,
  });

  const { data: parcoursList = [], isLoading: isLoadingParcours } = useQuery({
    queryKey: ["parcours", "by-formation", formationId],
    queryFn: () => groupApi.queries.getParcoursByFormation(formationId),
    enabled: formationId > 0,
  });

  const selectedParcours = useMemo(
    () => parcoursList.find((parcours) => parcours.id === selectedParcoursId),
    [parcoursList, selectedParcoursId],
  );

  return (
    <BoxWrapper>
      <div className="flex flex-col gap-6" data-chatbot-target="group-parcours">
        <div>
          <h2 className="font-bold text-xl">Parcours associé</h2>
          <p className="mt-1 text-sm text-base-content/65">
            Vous pouvez associer un parcours au groupe maintenant ou plus tard.
          </p>
        </div>

        <div>
          <label className="flex w-full flex-col gap-2">
            <span className="text-sm font-semibold">Formation<ModifiedIndicator name="formationId" format={(id) => id === 0 ? "Aucune" : formations.find((item) => item.id === id)?.title} /></span>
            <select
              aria-invalid={Boolean(errors.formationId)}
              className="select select-sm select-bordered w-full"
              value={formationId}
              disabled={isLoadingFormations}
              onChange={(event) => handleFormation(Number(event.target.value))}
            >
              <option value={0}>
                {isLoadingFormations
                  ? "Chargement des formations…"
                  : "Sélectionner une formation"}
              </option>
              {formations.map((formation) => (
                <option key={formation.id} value={formation.id}>
                  {formatTitle(formation.title)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-end gap-2">
          <label className="flex min-w-0 flex-1 flex-col gap-2">
            <span className="text-sm font-semibold">Parcours<ModifiedIndicator name="parcoursId" format={(id) => id === 0 ? "Aucun" : parcoursList.find((item) => item.id === id)?.title} /></span>
            <select
              aria-invalid={Boolean(errors.parcoursId)}
              className="select select-sm select-bordered w-full"
              disabled={!formationId || isLoadingParcours}
              value={selectedParcoursId}
              onChange={(event) =>
                setValue("parcoursId", Number(event.target.value), {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
            >
              <option value={0}>
                {isLoadingParcours
                  ? "Chargement des parcours…"
                  : formationId
                    ? "Aucun parcours"
                    : "Choisissez d'abord une formation"}
              </option>
              {parcoursList.map((parcours) => (
                <option key={parcours.id} value={parcours.id}>
                  {formatTitle(parcours.title)}
                </option>
              ))}
            </select>
            {errors.parcoursId && (
              <span className="text-xs text-error">
                {errors.parcoursId.message}
              </span>
            )}
          </label>
          {selectedParcours && (
            <a
              href={`/admin/parcours/view/${selectedParcours.id}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost btn-square btn-sm text-primary tooltip tooltip-left"
              data-tip="Voir le parcours"
              aria-label={`Voir le parcours ${formatTitle(selectedParcours.title)} dans un nouvel onglet`}
            >
              <ExternalLink className="h-5 w-5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </BoxWrapper>
  );
};
export default GroupFormDetails;
