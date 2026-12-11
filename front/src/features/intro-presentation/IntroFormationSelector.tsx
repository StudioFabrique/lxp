import { cn } from "../../utils/cn";
import type { IntroFormationOption } from "./intro-example-formations";

type Props = {
  options: readonly IntroFormationOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  /** Dans l'en-tête : petits boutons, et le libellé réservé aux lecteurs d'écran. */
  compact?: boolean;
};

/** Même présentation que le filtre par parcours ; choix unique, sans option « Tous ». */
const IntroFormationSelector = ({ options, selectedId, onSelect, compact = false }: Props) => (
  <fieldset className="flex w-full min-w-0 flex-col gap-2">
    <legend className={cn(compact ? "sr-only" : "mb-2 text-sm font-semibold")}>Formation présentée</legend>
    <div className={cn("flex items-center gap-2", compact ? "min-w-0 justify-end" : "flex-wrap")} role="group" aria-label="Choix de la formation présentée">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          className={cn("btn h-auto cursor-pointer text-left", compact ? "btn-xs min-h-6 min-w-0 shrink flex-nowrap py-1" : "btn-sm min-h-8 py-2", selectedId === option.id ? "btn-primary" : "btn-outline")}
          aria-pressed={selectedId === option.id}
          // Nom complet au survol quand il est raccourci dans l'en-tête.
          title={compact ? option.title : undefined}
          onClick={() => onSelect(option.id)}
        >
          <span className={cn(compact && "truncate")}>
            {option.title}{option.isCurrent ? " (formation actuelle)" : ""}
          </span>
        </button>
      ))}
    </div>
  </fieldset>
);

export default IntroFormationSelector;
