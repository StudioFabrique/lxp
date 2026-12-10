import Chart from "react-apexcharts";
import { cn } from "../../../../utils/cn";
import type { AnalysisPeriod, IndicatorsPrediction } from "../../interfaces/indicators";

type HistoricalAnalysis = IndicatorsPrediction & { analysisId: string };

const OUTCOMES = [
  { key: "graduate", name: "Réussite", color: "#22c55e" },
  { key: "fail", name: "Échec", color: "#f59e0b" },
  { key: "dropout", name: "Abandon", color: "#ef4444" },
] as const;

/**
 * Bornes de l'axe : du début du parcours le plus tôt à la fin du parcours le plus tard.
 * Une analyse hors de la période élargit la borne concernée, sinon son point disparaîtrait du graphique ;
 * sans période connue, l'axe s'ajuste aux analyses.
 */
const axisBounds = (period: AnalysisPeriod | undefined, times: number[]): { min?: number; max?: number } => {
  const start = period?.startDate ? new Date(period.startDate).getTime() : Number.NaN;
  const end = period?.endDate ? new Date(period.endDate).getTime() : Number.NaN;
  return {
    min: Number.isNaN(start) ? undefined : Math.min(start, ...times),
    max: Number.isNaN(end) ? undefined : Math.max(end, ...times),
  };
};

type Props<T extends HistoricalAnalysis> = Readonly<{
  analyses: T[];
  period?: AnalysisPeriod;
  /** Ouvre l'analyse dont le point a été cliqué. */
  onSelect?: (analysis: T) => void;
}>;

export default function AnalysisTimelineChart<T extends HistoricalAnalysis>({
  analyses,
  period,
  onSelect,
}: Props<T>) {
  const chronological = [...analyses].sort(
    (a, b) => new Date(a.evaluatedAt).getTime() - new Date(b.evaluatedAt).getTime(),
  );
  const series = OUTCOMES.map(({ key, name }) => ({
    name,
    data: chronological.map((analysis) => ({
      x: new Date(analysis.evaluatedAt).getTime(),
      y: Math.round((analysis.outcome.probabilities[key] ?? 0) * 100),
    })),
  }));
  const bounds = axisBounds(period, chronological.map((analysis) => new Date(analysis.evaluatedAt).getTime()));
  // L'infobulle partagée suit la souris : le clic vaut pour l'analyse survolée.
  const select = (_event: unknown, _chart: unknown, config?: { dataPointIndex?: number }) => {
    const analysis = chronological[config?.dataPointIndex ?? -1];
    if (analysis) onSelect?.(analysis);
  };
  const options = {
    chart: { foreColor: "var(--color-base-content)", id: "analysis-timeline", toolbar: { show: false }, zoom: { enabled: false }, animations: { enabled: false }, events: { click: select, markerClick: select } },
    colors: OUTCOMES.map(({ color }) => color),
    dataLabels: { enabled: false },
    stroke: { curve: "smooth" as const, width: 3 },
    markers: { size: chronological.length === 1 ? 5 : 4, hover: { sizeOffset: 2 } },
    grid: { borderColor: "var(--color-base-300)" },
    legend: { position: "top" as const, horizontalAlign: "left" as const },
    xaxis: {
      type: "datetime" as const,
      min: bounds.min,
      max: bounds.max,
      labels: { datetimeUTC: false, format: "dd MMM yy" },
      tooltip: { enabled: false },
    },
    yaxis: {
      min: 0,
      max: 100,
      tickAmount: 4,
      labels: { formatter: (value: number) => `${Math.round(value)} %` },
      title: { text: "Probabilité estimée" },
    },
    tooltip: {
      shared: true,
      x: { format: "dd MMM yyyy, HH:mm" },
      y: { formatter: (value: number) => `${Math.round(value)} %` },
    },
  };

  return <div role="img" aria-label="Évolution chronologique des probabilités de réussite, d'échec et d'abandon" className={cn("min-h-72 w-full", onSelect && "[&_.apexcharts-svg]:cursor-pointer")}>
    <Chart options={options} series={series} type="line" height={300} width="100%" />
  </div>;
}
