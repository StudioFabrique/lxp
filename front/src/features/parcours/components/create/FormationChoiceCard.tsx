import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { cn } from "../../../../utils/cn";
import { formatNumber } from "../../../../utils/helpers/format-number";
import { formatTitle } from "../../../../utils/helpers/text-helpers";
import type { FormationChoice } from "./FormationCardPicker";

type Props = {
  formation: FormationChoice;
  isSelected: boolean;
  onSelect: (formationId: number) => void;
};

const SHOWN_PARCOURS = 2;

/** Carte compacte : toute la carte choisit la formation. */
const FormationChoiceCard = ({ formation, isSelected, onSelect }: Props) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const parcours = formation.parcours ?? [];
  const remaining = parcours.length - SHOWN_PARCOURS;

  return (
    <div
      className={cn(
        "min-w-0 rounded-box border bg-base-100",
        isSelected
          ? "border-primary bg-primary/10 ring-1 ring-primary"
          : "border-base-300 hover:border-primary/50",
      )}
    >
      <button
        type="button"
        className="flex w-full cursor-pointer flex-col gap-1 rounded-box p-3 text-left"
        aria-pressed={isSelected}
        aria-label={`Choisir la formation ${formatTitle(formation.title)}`}
        onClick={() => onSelect(formation.id)}
      >
        <span className="flex w-full items-center gap-2">
          <span className="min-w-0 truncate text-sm font-bold">{formatTitle(formation.title)}</span>
          {isSelected && (
            <CheckCircle2 className="ml-auto size-4 shrink-0 text-primary" aria-hidden="true" />
          )}
        </span>
        {parcours.length === 0 ? (
          <span className="text-xs font-normal text-base-content/60">Aucun parcours associé</span>
        ) : (
          parcours.slice(0, isExpanded ? parcours.length : SHOWN_PARCOURS).map((item) => (
            <span key={item.id} className="w-full truncate text-xs font-normal text-base-content/80">
              {formatTitle(item.title)}
            </span>
          ))
        )}
      </button>
      {remaining > 0 && (
        <button
          type="button"
          className="btn btn-ghost btn-xs mb-2 ml-1 text-primary"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((expanded) => !expanded)}
        >
          {isExpanded ? "Réduire" : `Afficher plus de parcours (${formatNumber(remaining)})`}
        </button>
      )}
    </div>
  );
};

export default FormationChoiceCard;
