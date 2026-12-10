import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { ArrowRight, Eye, MessageSquareText, History } from "lucide-react";
import useStudentAnalyses from "../../hooks/useStudentAnalyses";
import AnalysisFeedbackForm from "./AnalysisFeedbackForm";
import {
  formatLikelyOutcome,
  formatProbability,
} from "../../helpers/format-prediction";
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
  const history = useStudentAnalyses(studentId);
  const analyses = history.data?.items ?? [];
  const latest = analyses[0];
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
      {history.isPending ? (
        <output
          aria-label="Chargement de l'historique"
          className="block space-y-3"
        >
          <span className="sr-only">Chargement de l'historique…</span>
          <div className="skeleton h-12 w-full" />
          <div className="skeleton h-12 w-full" />
        </output>
      ) : null}
      {history.isError ? (
        <p role="alert">
          Impossible de charger l'historique.{" "}
          <button className="btn btn-sm" onClick={() => history.refetch()}>
            Réessayer
          </button>
        </p>
      ) : null}
      {history.data?.items.length === 0 ? (
        <EmptyStatePlaceholder
          compact
          withBorder={false}
          icon={History}
          title="Aucune analyse enregistrée"
        />
      ) : null}
      {/* Une seule analyse n'a pas d'évolution à tracer : ses probabilités se lisent directement. */}
      {analyses.length === 1 ? (
        <AnalysisProbabilityCircles analysis={analyses[0]!} />
      ) : null}
      {analyses.length > 1 ? (
        <AnalysisTimelineChart
          onSelect={setSelectedAnalysis}
          analyses={analyses}
          period={history.data?.period}
        />
      ) : null}
      {latest ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">Détail de la dernière analyse</h3>
            <Link
              to={`/admin/user/data/${studentId}/analyses`}
              className="btn btn-outline btn-primary btn-sm"
            >
              Afficher toutes les analyses ({formatNumber(analyses.length)})
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <article className="flex flex-col gap-4 rounded-xl border border-base-300 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <div className="min-w-0">
                <p className="font-semibold">
                  Analyse du{" "}
                  {new Date(latest.evaluatedAt).toLocaleDateString("fr-FR", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                  })}
                </p>
                <p className="text-sm text-base-content/60">
                  {new Date(latest.evaluatedAt).toLocaleTimeString("fr-FR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {", le plus probable : "}
                  {formatLikelyOutcome(latest.outcome.prediction)}
                  {" ("}
                  {formatProbability(
                    latest.outcome.probabilities[latest.outcome.prediction] ??
                      0,
                  )}
                  {")"}
                </p>
                <div className="mt-2 flex items-center gap-1 text-xs text-base-content/60">
                  <MessageSquareText className="size-3.5" aria-hidden="true" />
                  {latest.feedback.length
                    ? `${formatNumber(latest.feedback.length)} retour${latest.feedback.length > 1 ? "s" : ""}`
                    : "Aucun retour"}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
              <AnalysisFeedbackForm
                prediction={latest}
                hasExistingFeedback={latest.hasMyFeedback}
              />
              <button
                type="button"
                className="btn btn-primary btn-sm gap-2"
                onClick={() => setSelectedAnalysis(latest)}
              >
                <Eye className="size-4" aria-hidden="true" />
                Voir les détails
              </button>
            </div>
          </article>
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
