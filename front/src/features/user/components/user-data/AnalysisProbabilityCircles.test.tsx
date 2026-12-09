import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import AnalysisProbabilityCircles from "./AnalysisProbabilityCircles";
import type { HistoricalAnalysis } from "./AnalysisHistory.types";

const analysis = {
  evaluatedAt: "2026-12-09T14:03:00.000Z",
  outcome: { prediction: "graduate", probabilities: { graduate: 0.61, fail: 0.12, dropout: 0.27 } },
} as unknown as HistoricalAnalysis;

describe("AnalysisProbabilityCircles", () => {
  it("affiche la date de l'analyse et une jauge par issue", () => {
    const markup = renderToStaticMarkup(<AnalysisProbabilityCircles analysis={analysis} />);
    expect(markup).toContain("Première analyse réalisée le 09 décembre 2026");
    expect(markup).toContain('aria-label="Probabilité de réussite"');
    expect(markup).toContain('aria-valuenow="61"');
    expect(markup).toContain('aria-valuenow="12"');
    expect(markup).toContain('aria-valuenow="27"');
  });
});
