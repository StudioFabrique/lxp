import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";

import AnalysisTimelineChart from "./AnalysisTimelineChart";

type ClickHandler = (
  event: unknown,
  chart: unknown,
  config: { dataPointIndex: number },
) => void;
let click: ClickHandler;
vi.mock("react-apexcharts", () => ({
  default: ({
    options,
  }: {
    options: { chart: { events: { markerClick: ClickHandler } } };
  }) => {
    click = options.chart.events.markerClick;
    return null;
  },
}));

const analysis = (analysisId: string, evaluatedAt: string) => ({
  analysisId,
  evaluatedAt,
  userId: "u",
  from: "",
  to: "",
  indicators: {},
  missing: {},
  coverage: { available: 0, total: 0 },
  outcome: { prediction: "graduate", probabilities: {} },
  alert: { effectiveLevel: 0, fired: [] },
  model: {
    championName: null,
    trainedAt: null,
    metricValue: null,
    featureCount: null,
  },
});

describe("AnalysisTimelineChart", () => {
  it("ouvre l'analyse du point cliqué, dans l'ordre chronologique", async () => {
    const onSelect = vi.fn();
    const root = createRoot(document.createElement("div"));
    await act(async () =>
      root.render(
        <AnalysisTimelineChart
          analyses={[
            analysis("recente", "2026-02-01"),
            analysis("ancienne", "2026-01-01"),
          ]}
          onSelect={onSelect}
        />,
      ),
    );

    click(null, null, { dataPointIndex: 0 });
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ analysisId: "ancienne" }),
    );

    // Un clic hors de tout point ne fait rien.
    click(null, null, { dataPointIndex: -1 });
    expect(onSelect).toHaveBeenCalledTimes(1);
    act(() => root.unmount());
  });
});
