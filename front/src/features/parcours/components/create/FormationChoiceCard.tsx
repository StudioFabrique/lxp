import { CheckCircle2 } from "lucide-react";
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

/** Carte compacte, de la hauteur de son contenu : toute la carte choisit la formation. */
const FormationChoiceCard = ({ formation, isSelected, onSelect }: Props) => {
  const parcours = formation.parcours ?? [];
  const remaining = parcours.length - SHOWN_PARCOURS;

  return (
    <div
      className={cn(
        "min-w-0 self-start rounded-box border bg-base-100",
        isSelected
          ? "border-primary bg-primary/10 ring-1 ring-primary"
          : "border-base-300 hover:border-primary/50",
      )}
    >
      <button
        type="button"
        className="flex w-full cursor-pointer flex-col justify-start gap-0.5 rounded-box px-3 py-2.5 text-left"
        aria-pressed={isSelected}
        aria-label={`Choisir la formation ${formatTitle(formation.title)}`}
        onClick={() => onSelect(formation.id)}
      >
        <span className="flex w-full items-center gap-2">
          <span className="min-w-0 truncate text-sm font-bold" title={formatTitle(formation.title)}>{formatTitle(formation.title)}</span>
          {isSelected && (
            <CheckCircle2 className="ml-auto size-4 shrink-0 text-primary" aria-hidden="true" />
          )}
        </span>
        {parcours.length === 0 ? (
          <span className="text-xs font-normal text-base-content/60">Aucun parcours associé</span>
        ) : (
          parcours.slice(0, SHOWN_PARCOURS).map((item) => (
            <span key={item.id} className="w-full truncate text-xs font-normal text-base-content/80">
              {formatTitle(item.title)}
            </span>
          ))
        )}
        {remaining > 0 && (
          <span className="text-xs font-normal text-base-content/60">
            + {formatNumber(remaining)} {remaining > 1 ? "autres parcours" : "autre parcours"}
          </span>
        )}
      </button>
    </div>
  );
};

export default FormationChoiceCard;
