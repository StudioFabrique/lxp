import { riskLevel } from "./format-prediction";
import type { AnalysisRow } from "../components/user-data/analysis-table-columns";

type Sort = { id: string; desc: boolean } | undefined;

function sortValue(row: AnalysisRow, column: string): number {
  if (column === "risk") return riskLevel(row);
  if (column === "feedback") return row.feedback.length;
  if (column === "evaluatedAt") return new Date(row.evaluatedAt).getTime();
  return row.outcome.probabilities[column] ?? 0;
}

export function sortAnalyses(rows: AnalysisRow[], sort: Sort): AnalysisRow[] {
  if (!sort) return rows;
  const direction = sort.desc ? -1 : 1;
  return [...rows].sort(
    (a, b) => direction * (sortValue(a, sort.id) - sortValue(b, sort.id)),
  );
}
