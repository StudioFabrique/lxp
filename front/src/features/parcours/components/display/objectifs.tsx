import { Target } from "lucide-react";
import BoxWrapper from "../../../../../src/components/wrappers/BoxWrapper";
import { useParams } from "react-router";
import { useParcoursQuery } from "../../hooks/useParcoursQuery";
import EmptyStatePlaceholder from "../../../../components/UI/empty-state-placeholder";

const Objectifs = () => {
  const { id } = useParams();
  const { data: parcours } = useParcoursQuery(id ? Number(id) : undefined);
  const objectives = parcours?.objectives ?? [];

  const objectivesList =
    objectives.length > 0 ? (
      objectives.map((objective) => (
        <div
          key={objective.id}
          className="bg-base-200 border border-base-300 p-4 rounded-lg text-base-content shadow-sm"
        >
          <p className="first-letter:uppercase">{objective.description}</p>
        </div>
      ))
    ) : (
      <EmptyStatePlaceholder compact withBorder={false} icon={Target} title="Aucun objectif" />
    );

  return (
    <BoxWrapper className="h-auto">
      <h2 className="flex items-center gap-2 text-xl font-bold text-primary">
        <Target className="size-5 shrink-0" aria-hidden="true" />
        Objectifs
      </h2>
      <div className="flex flex-col gap-y-2 overflow-y-auto max-h-60">
        {objectivesList}
      </div>
    </BoxWrapper>
  );
};

export default Objectifs;
