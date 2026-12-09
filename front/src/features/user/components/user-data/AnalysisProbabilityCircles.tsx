import CircleProgress from "./CircleProgress";
import { formatNumber } from "../../../../utils/helpers/format-number";
import type { HistoricalAnalysis } from "./AnalysisHistory.types";

const OUTCOMES = [
  { key: "graduate", name: "Réussite", color: "text-success" },
  { key: "fail", name: "Échec", color: "text-warning" },
  { key: "dropout", name: "Abandon", color: "text-error" },
] as const;

/** Probabilités d'une analyse unique : un cercle de progression par issue, sous la date de l'analyse. */
export default function AnalysisProbabilityCircles({ analysis }: Readonly<{ analysis: HistoricalAnalysis }>) {
  const date = new Date(analysis.evaluatedAt).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="flex flex-col items-center gap-6">
      <p className="text-center text-sm text-base-content/70">
        Première analyse réalisée le {date}. L'évolution apparaîtra dès la prochaine analyse.
      </p>
      <ul className="flex flex-wrap items-start justify-center gap-10">
        {OUTCOMES.map(({ key, name, color }) => {
          const percent = Math.round((analysis.outcome.probabilities[key] ?? 0) * 100);
          return (
            <li key={key} className="flex flex-col items-center gap-2">
              <CircleProgress
                value={percent}
                label={`Probabilité de ${name.toLocaleLowerCase("fr")}`}
                colorClassName={color}
                size={104}
                thickness={9}
              >
                <span className="text-lg font-semibold">{formatNumber(percent)} %</span>
              </CircleProgress>
              <span className="text-sm font-medium">{name}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
