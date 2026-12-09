import { useEffect, useState, type ReactNode } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { LoaderCircle, Eye, MessageSquareText, History } from "lucide-react";
import { indicatorsApi } from "../../api/indicators.api";
import AnalysisFeedbackForm from "./AnalysisFeedbackForm";
import { formatLikelyOutcome, formatProbability } from "../../helpers/format-prediction";
import AnalysisTimelineChart from "./AnalysisTimelineChart";
import AnalysisProbabilityCircles from "./AnalysisProbabilityCircles";
import { type HistoricalAnalysis } from "./AnalysisHistory.types";
import { AnalysisDetailsModal } from "./AnalysisDetailsModal";
import { formatNumber } from "../../../../utils/helpers/format-number";
import EmptyStatePlaceholder from "../../../../components/UI/empty-state-placeholder";

export default function AnalysisHistory({
  studentId,
  onDailyAnalysisChange,
  action,
}: Readonly<{
  studentId: string;
  onDailyAnalysisChange?: (reached: boolean) => void;
  /** Action posée en haut à droite du titre (déclencheur de l'analyse). */
  action?: ReactNode;
}>) {
  const [selectedAnalysis, setSelectedAnalysis] =
    useState<HistoricalAnalysis | null>(null);
  const [visibleCount, setVisibleCount] = useState(5);
  const history = useInfiniteQuery({
    queryKey: ["analysis-history", studentId],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      indicatorsApi.queries.getAnalysisHistory(studentId, pageParam),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const analyses = history.data?.pages.flatMap((page) => page.items) ?? [];
  const visibleAnalyses = analyses.slice(0, visibleCount);
  const canShowMore = visibleCount < analyses.length || history.hasNextPage;
  const today = new Date().toISOString().slice(0, 10);
  const dailyLimitReached = analyses.some(
    (analysis) => analysis.evaluatedAt.slice(0, 10) === today,
  );
  useEffect(() => {
    onDailyAnalysisChange?.(dailyLimitReached);
  }, [dailyLimitReached, onDailyAnalysisChange]);
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Historique des analyses</h2>
          <p className="text-sm text-base-content/60">
            Évolution des estimations au fil des analyses.
          </p>
        </div>
        {action}
      </div>
      {history.isPending ? <output aria-label="Chargement de l'historique" className="block space-y-3"><span className="sr-only">Chargement de l'historique…</span><div className="skeleton h-12 w-full" /><div className="skeleton h-12 w-full" /></output> : null}
      {history.isError ? (
        <p role="alert">
          Impossible de charger l'historique.{" "}
          <button className="btn btn-sm" onClick={() => history.refetch()}>
            Réessayer
          </button>
        </p>
      ) : null}
      {history.data?.pages[0]?.items.length === 0 ? (
        <EmptyStatePlaceholder compact withBorder={false} icon={History} title="Aucune analyse enregistrée" />
      ) : null}
      {/* Une seule analyse n'a pas d'évolution à tracer : ses probabilités se lisent directement. */}
      {analyses.length === 1 && !history.hasNextPage ? (
        <AnalysisProbabilityCircles analysis={analyses[0]!} />
      ) : null}
      {analyses.length > 1 || (analyses.length === 1 && history.hasNextPage) ? (
        <AnalysisTimelineChart analyses={analyses} period={history.data?.pages[0]?.period} />
      ) : null}
      {analyses.length ? (
        <div className="flex flex-col gap-4">
          <h3 className="font-semibold">Détail des analyses</h3>
          {visibleAnalyses.map((analysis) => (
            <article
              key={analysis.analysisId}
              className="flex flex-col gap-4 rounded-xl border border-base-300 bg-base-100 p-4 shadow-sm transition-shadow hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">
                    Analyse du{" "}
                    {new Date(analysis.evaluatedAt).toLocaleDateString(
                      "fr-FR",
                      { day: "2-digit", month: "long", year: "numeric" },
                    )}
                  </p>
                  <p className="text-sm text-base-content/60">
                    {new Date(analysis.evaluatedAt).toLocaleTimeString(
                      "fr-FR",
                      { hour: "2-digit", minute: "2-digit" },
                    )}{", le plus probable : "}
                    {formatLikelyOutcome(analysis.outcome.prediction)}{" ("}
                    {formatProbability(analysis.outcome.probabilities[analysis.outcome.prediction] ?? 0)}{")"}
                  </p>
                  <div className="mt-2 flex items-center gap-1 text-xs text-base-content/60">
                    <MessageSquareText
                      className="size-3.5"
                      aria-hidden="true"
                    />
                    {analysis.feedback.length
                      ? `${formatNumber(analysis.feedback.length)} retour${analysis.feedback.length > 1 ? "s" : ""}`
                      : "Aucun retour"}
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                <AnalysisFeedbackForm
                  prediction={analysis}
                  hasExistingFeedback={analysis.hasMyFeedback}
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm gap-2"
                  onClick={() => setSelectedAnalysis(analysis)}
                >
                  <Eye className="size-4" aria-hidden="true" />
                  Voir les détails
                </button>
              </div>
            </article>
          ))}
          {canShowMore ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm self-center"
              disabled={history.isFetchingNextPage}
              onClick={async () => {
                if (visibleCount >= analyses.length && history.hasNextPage)
                  await history.fetchNextPage();
                setVisibleCount((count) => count + 5);
              }}
            >
              {history.isFetchingNextPage ? (
                <>
                  <LoaderCircle className="size-3 animate-spin" />{" "}
                  Chargement…
                </>
              ) : (
                "Afficher plus"
              )}
            </button>
          ) : null}
        </div>
      ) : null}
      {selectedAnalysis ? (
        <AnalysisDetailsModal
          analysis={selectedAnalysis}
          onClose={() => setSelectedAnalysis(null)}
        />
      ) : null}
    </section>
  );
}
