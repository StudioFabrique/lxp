import { cn } from "../../../../utils/cn";
import { formatNumber } from "../../../../utils/helpers/format-number";
import { formatRiskLevel } from "../../helpers/format-prediction";

// Mêmes couleurs que le fond des lignes : contour au repos, plein une fois choisi.
const LEVELS = [
  { level: 0, className: "btn-success" },
  { level: 1, className: "btn-info" },
  { level: 2, className: "btn-warning" },
  { level: 3, className: "btn-error" },
];

type Props = {
  /** Nombre d'analyses par niveau de risque. */
  counts: number[];
  /** `null` : toutes les analyses. */
  selected: number | null;
  onSelect: (level: number | null) => void;
};

/** Filtre des analyses par niveau de risque. */
export default function AnalysisRiskFilter({
  counts,
  selected,
  onSelect,
}: Readonly<Props>) {
  return (
    <div
      className="flex flex-wrap items-center justify-center gap-2"
      role="group"
      aria-label="Filtres par niveau de risque"
    >
      <button
        type="button"
        className={cn(
          "btn btn-sm",
          selected === null ? "btn-primary" : "btn-outline",
        )}
        aria-pressed={selected === null}
        onClick={() => onSelect(null)}
      >
        Toutes les analyses
      </button>
      {LEVELS.map(({ level, className }) => {
        const isSelected = selected === level;
        return (
          <button
            key={level}
            type="button"
            className={cn(
              "btn btn-sm",
              className,
              !isSelected && "btn-outline",
            )}
            aria-pressed={isSelected}
            onClick={() => onSelect(isSelected ? null : level)}
          >
            {formatRiskLevel(level)} ({formatNumber(counts[level] ?? 0)})
          </button>
        );
      })}
    </div>
  );
}
