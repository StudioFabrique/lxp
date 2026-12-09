import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, type LucideIcon } from "lucide-react";
import { cn } from "../../utils/cn";
import { formatNumber } from "../../utils/helpers/format-number";
import { formatTitle } from "../../utils/helpers/text-helpers";

type ParcoursFilterBadgesProps = {
  parcours: string[];
  allowAll?: boolean;
  /** Libellé à préciser lorsque les badges filtrent autre chose que des parcours. */
  groupLabel?: string;
  /** Icône de certains badges, indexée par leur libellé. */
  icons?: Record<string, LucideIcon>;
  /** Conserve l'ordre fourni au lieu du tri alphabétique. */
  keepOrder?: boolean;
  selectedParcours: string | null;
  onSelect: (parcours: string | null) => void;
};

const INITIAL_PARCOURS_COUNT = 5;

const ParcoursFilterBadges = ({
  parcours,
  allowAll = true,
  groupLabel = "Filtres par parcours",
  icons,
  keepOrder = false,
  selectedParcours,
  onSelect,
}: ParcoursFilterBadgesProps) => {
  const [showAll, setShowAll] = useState(false);
  const uniqueParcours = useMemo(
    () =>
      [...new Set(parcours)]
        .filter(Boolean)
        .sort((first, second) =>
          keepOrder ? 0 : first.localeCompare(second, "fr", { sensitivity: "base" }),
        ),
    [parcours, keepOrder],
  );
  const hasMore = uniqueParcours.length > INITIAL_PARCOURS_COUNT;
  const collapsedParcours = uniqueParcours.slice(0, INITIAL_PARCOURS_COUNT);
  // Le parcours sélectionné reste visible même replié : il remplace le dernier badge affiché.
  const selectedIsHidden =
    !!selectedParcours &&
    uniqueParcours.includes(selectedParcours) &&
    !collapsedParcours.includes(selectedParcours);
  let visibleParcours = collapsedParcours;
  if (showAll) visibleParcours = uniqueParcours;
  else if (selectedIsHidden)
    visibleParcours = [...collapsedParcours.slice(0, -1), selectedParcours];

  if (uniqueParcours.length <= 1) return null;

  return (
    <fieldset className="flex flex-col gap-2">
      <div
        className="flex flex-wrap items-center justify-center gap-2"
        aria-label={groupLabel}
        role="group"
      >
        {allowAll && <button
          type="button"
          className={cn("btn btn-sm cursor-pointer", selectedParcours === null
              ? "btn-primary"
              : "btn-outline")}
          aria-pressed={selectedParcours === null}
          onClick={() => onSelect(null)}
        >
          Tous les parcours
        </button>}

        {visibleParcours.map((parcoursTitle) => {
          const isSelected = selectedParcours === parcoursTitle;
          const Icon = icons?.[parcoursTitle];

          return (
            <button
              key={parcoursTitle}
              type="button"
              className={cn("btn btn-sm cursor-pointer", isSelected
                  ? "btn-primary"
                  : "btn-outline")}
              aria-pressed={isSelected}
              onClick={() => onSelect(isSelected && allowAll ? null : parcoursTitle)}
            >
              {Icon && <Icon className="size-4" aria-hidden="true" />}
              {formatTitle(parcoursTitle)}
            </button>
          );
        })}

        {hasMore ? (
          <button
            type="button"
            className="btn btn-secondary btn-soft btn-sm cursor-pointer gap-1"
            aria-expanded={showAll}
            onClick={() => setShowAll((current) => !current)}
          >
            {showAll ? (
              <>
                <ChevronUp className="size-3.5" aria-hidden />
                Réduire
              </>
            ) : (
              <>
                <ChevronDown className="size-3.5" aria-hidden />
                Afficher plus de parcours (
                {formatNumber(uniqueParcours.length - INITIAL_PARCOURS_COUNT)})
              </>
            )}
          </button>
        ) : null}
      </div>
    </fieldset>
  );
};

export default ParcoursFilterBadges;
