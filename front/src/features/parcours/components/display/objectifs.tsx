import { Target } from "lucide-react";
import BoxWrapper from "../../../../components/wrappers/BoxWrapper";
import { useParams } from "react-router";
import { useParcoursQuery } from "../../hooks/useParcoursQuery";
import EmptyStatePlaceholder from "../../../../components/UI/empty-state-placeholder";
import CollapsibleSection from "./collapsible-section";
import CollapsiblePreviewList from "./collapsible-preview-list";

type Props = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

const Objectifs = ({ open, onOpenChange }: Props) => {
  const { id } = useParams();
  const { data: parcours } = useParcoursQuery(id ? Number(id) : undefined);
  const objectives = parcours?.objectives ?? [];
  const icon = <Target className="size-5 shrink-0" aria-hidden="true" />;

  if (objectives.length === 0) {
    return (
      <BoxWrapper className="h-auto">
        <h2 className="flex items-center gap-2 text-xl font-bold text-primary">
          {icon}
          Objectifs
        </h2>
        <EmptyStatePlaceholder compact withBorder={false} icon={Target} title="Aucun objectif" />
      </BoxWrapper>
    );
  }

  return (
    <BoxWrapper className="h-auto gap-0 overflow-hidden p-0">
      <CollapsibleSection
        title="Objectifs"
        icon={icon}
        className="bg-transparent"
        open={open}
        onOpenChange={onOpenChange}
        preview={
          <CollapsiblePreviewList
            items={objectives.map((objective) => ({
              id: objective.id,
              text: objective.description,
            }))}
          />
        }
      >
        <ul className="flex max-h-96 flex-col gap-y-2 overflow-y-auto">
          {objectives.map((objective) => (
            <li
              key={objective.id}
              className="rounded-xl border border-base-300 p-4 text-base-content"
            >
              <p className="first-letter:uppercase">{objective.description}</p>
            </li>
          ))}
        </ul>
      </CollapsibleSection>
    </BoxWrapper>
  );
};

export default Objectifs;
