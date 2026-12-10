import { describe, expect, it } from "vitest";

import type { AnalysisRow } from "../components/user-data/analysis-table-columns";
import { sortAnalyses } from "./sort-analyses";

const row = (id: string, evaluatedAt: string, dropout: number) =>
  ({
    _id: id,
    evaluatedAt,
    feedback: [],
    outcome: { prediction: "graduate", probabilities: { dropout } },
    alert: { effectiveLevel: 0, fired: [] },
  }) as unknown as AnalysisRow;

const rows = [row("a", "2026-01-01", 0.8), row("b", "2026-02-01", 0.1)];
const ids = (sorted: AnalysisRow[]) => sorted.map((item) => item._id);

describe("sortAnalyses", () => {
  it("trie par date, de la plus récente à la plus ancienne", () => {
    expect(ids(sortAnalyses(rows, { id: "evaluatedAt", desc: true }))).toEqual([
      "b",
      "a",
    ]);
  });

  it("trie par probabilité d'abandon", () => {
    expect(ids(sortAnalyses(rows, { id: "dropout", desc: true }))).toEqual([
      "a",
      "b",
    ]);
  });
});
