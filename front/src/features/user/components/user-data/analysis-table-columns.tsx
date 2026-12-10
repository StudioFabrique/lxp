import type { ColumnDef, StockFeatures } from "@tanstack/react-table";
import type { ColumnBreakpoint } from "../../../../components/table/DataTable";
import { formatNumber } from "../../../../utils/helpers/format-number";
import {
  formatProbability,
  formatRiskLevel,
  riskLevel,
} from "../../helpers/format-prediction";
import AnalysisFeedbackForm from "./AnalysisFeedbackForm";
import type { HistoricalAnalysis } from "./AnalysisHistory.types";

/** `_id` sert d'identifiant de ligne au tableau. */
export type AnalysisRow = HistoricalAnalysis & { _id: string };

export const ANALYSIS_COLUMN_BREAKPOINTS: Record<string, ColumnBreakpoint> = {
  fail: "5xl",
  dropout: "4xl",
  graduate: "4xl",
  feedback: "5xl",
};

const probabilityColumn = (
  key: "graduate" | "fail" | "dropout",
  header: string,
): ColumnDef<StockFeatures, AnalysisRow> => ({
  id: key,
  accessorFn: (row) => row.outcome.probabilities[key] ?? 0,
  header,
  cell: ({ row }) =>
    formatProbability(row.original.outcome.probabilities[key] ?? 0),
});

/** Fond de la ligne selon le niveau de risque, du plus rassurant au plus grave. */
const RISK_ROW_CLASSNAMES = ["bg-success/15", "bg-info/15", "bg-warning/20"];

export const getAnalysisRowClassName = (row: AnalysisRow) =>
  RISK_ROW_CLASSNAMES[riskLevel(row)] ?? "bg-error/20";

export const getAnalysisColumns = (): ColumnDef<
  StockFeatures,
  AnalysisRow
>[] => [
  {
    accessorKey: "evaluatedAt",
    header: "Date",
    cell: ({ row }) => (
      <span className="font-semibold whitespace-nowrap">
        {/* La couleur de la ligne dit le risque : il est aussi énoncé. */}
        <span className="sr-only">
          {formatRiskLevel(riskLevel(row.original))},{" "}
        </span>
        {new Date(row.original.evaluatedAt).toLocaleDateString("fr-FR", {
          day: "2-digit",
          month: "long",
          year: "numeric",
        })}
      </span>
    ),
  },
  probabilityColumn("graduate", "Réussite"),
  probabilityColumn("fail", "Échec"),
  probabilityColumn("dropout", "Abandon"),
  {
    id: "feedback",
    accessorFn: (row) => row.feedback.length,
    header: "Retours",
    cell: ({ row }) => formatNumber(row.original.feedback.length),
  },
  {
    id: "actions",
    header: () => <div className="text-center">Actions</div>,
    enableSorting: false,
    cell: ({ row }) => (
      <div className="flex items-center justify-end gap-2">
        <AnalysisFeedbackForm
          prediction={row.original}
          hasExistingFeedback={row.original.hasMyFeedback}
        />
      </div>
    ),
  },
];
