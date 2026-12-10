import { ChartNoAxesCombined } from "lucide-react";
import EmptyStatePlaceholder from "../../../../components/UI/empty-state-placeholder";
import ElementNotFound from "../../../../components/UI/element-not-found";
import Loader from "../../../../components/loaders/Loader";
import type { Indicator } from "../../interfaces/indicators";
import IndicatorCard from "./IndicatorCard";
import { IndicatorChart } from "./IndicatorChart";

interface IndicatorsGridProps {
  indicators: Record<string, Indicator> | null;
  isLoading: boolean;
  isError: boolean;
}

/**
 * Ordre d'affichage. Les clés absentes de la réponse sont ignorées, celles qui
 * s'y ajouteraient sans être listées ici sont affichées à la suite : ajouter un
 * indicateur côté API suffit à le voir apparaître.
 */
const DISPLAY_ORDER = [
  "session_time",
  "monthly_connection_days",
  "days_since_last_activity",
  "time_on_content",
  "parcours_progression",
  "mood",
  "chatbot_interactions",
  "chatbot_out_of_scope",
  "quiz_interactions",
  "correct_answer_rate",
  "correct_answer_rate_evolution",
];

/** Indicateurs dont la série temporelle mérite un graphique. */
const CHARTED = new Set([
  "session_time",
  "chatbot_interactions",
  "quiz_interactions",
]);

function sortIndicators(indicators: Record<string, Indicator>): Indicator[] {
  const known = DISPLAY_ORDER.filter((key) => key in indicators).map(
    (key) => indicators[key],
  );
  const extra = Object.keys(indicators)
    .filter((key) => !DISPLAY_ORDER.includes(key))
    .map((key) => indicators[key]);

  return [...known, ...extra];
}

export default function IndicatorsGrid({
  indicators,
  isLoading,
  isError,
}: Readonly<IndicatorsGridProps>) {
  if (isLoading)
    return <Loader variant="cards" label="Chargement des indicateurs" />;

  if (isError || !indicators) {
    return (
      <ElementNotFound message="Impossible de charger les indicateurs de cet apprenant." />
    );
  }

  const ordered = sortIndicators(indicators);
  // Que des mesures absentes ou nulles : une grille de zéros n'apprendrait rien.
  const hasData = ordered.some(
    (indicator) => indicator.available && Boolean(indicator.value),
  );
  if (!hasData) {
    return (
      <EmptyStatePlaceholder
        compact
        withBorder={false}
        icon={ChartNoAxesCombined}
        title="Aucune activité à analyser pour le moment"
        description="Les indicateurs apparaîtront dès que l'apprenant aura utilisé la plateforme."
      />
    );
  }
  const charted = ordered.filter(
    (indicator) =>
      CHARTED.has(indicator.key) && (indicator.series?.length ?? 0) > 0,
  );

  return (
    <section className="flex flex-col gap-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {ordered.map((indicator) => (
          <IndicatorCard key={indicator.key} indicator={indicator} />
        ))}
      </div>

      {charted.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {charted.map((indicator) => (
            <div
              key={`chart-${indicator.key}`}
              className="rounded-xl border border-base-300 p-4"
            >
              <IndicatorChart indicator={indicator} />
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
