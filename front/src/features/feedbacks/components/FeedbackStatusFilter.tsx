import { cn } from "../../../utils/cn";
import { formatNumber } from "../../../utils/helpers/format-number";

export type FeedbackStatus = "pending" | "reviewed";

const STATUSES = [
  { value: "pending", label: "À traiter", className: "btn-warning" },
  { value: "reviewed", label: "Traités", className: "btn-success" },
] as const;

type Props = {
  selected: FeedbackStatus;
  /** Absent tant que la liste n'est pas chargée. */
  counts: Partial<Record<FeedbackStatus, number>>;
  onSelect: (status: FeedbackStatus) => void;
};

/** Filtre des feedbacks par statut : contour au repos, couleur pleine une fois choisi. */
export default function FeedbackStatusFilter({
  selected,
  counts,
  onSelect,
}: Readonly<Props>) {
  return (
    <div
      className="flex flex-wrap items-center justify-center gap-2"
      role="group"
      aria-label="Filtres par statut"
    >
      {STATUSES.map(({ value, label, className }) => {
        const isSelected = selected === value;
        const count = counts[value];
        return (
          <button
            key={value}
            type="button"
            className={cn("btn btn-sm", className, !isSelected && "btn-outline")}
            aria-pressed={isSelected}
            onClick={() => onSelect(value)}
          >
            {label}
            {count === undefined ? null : ` (${formatNumber(count)})`}
          </button>
        );
      })}
    </div>
  );
}
