import { jest } from "@jest/globals";
import { MODEL_INDICATOR_KEYS } from "../model-features.ts";

const postJson = jest.fn<(...args: unknown[]) => Promise<unknown>>();
const toModelIndicators = jest.fn<() => unknown>();
const actual = await import("../model-features.ts");
const indicators = (value: number | null) =>
  Object.fromEntries(MODEL_INDICATOR_KEYS.map((key) => [key, value]));

jest.unstable_mockModule("../model-features.ts", () => ({
  ...actual,
  default: toModelIndicators,
}));
jest.unstable_mockModule("../../../services/ai/ai-api-client.ts", () => ({
  aiApiClient: { postJson },
  AiApiError: class extends Error {},
  AiConfigurationError: class extends Error {},
}));
jest.unstable_mockModule("../get-all-indicators.ts", () => ({
  default: jest.fn(async () => ({ userId: "u", from: "", to: "" })),
}));
jest.unstable_mockModule("../get-assessments-summary.ts", () => ({
  default: jest.fn(async () => null),
}));
jest.unstable_mockModule("../indicator-context.ts", () => ({
  default: jest.fn(async () => ({ studentId: 1 })),
}));

const { default: predictOutcome } = await import("../predict-outcome.ts");

describe("analyse sans donnée exploitable", () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([
    ["absentes", null],
    ["à zéro", 0],
  ])("est refusée sans appeler le service IA : variables %s", async (_, value) => {
    toModelIndicators.mockReturnValue({
      indicators: indicators(value),
      missing: {},
    });

    await expect(predictOutcome("u")).rejects.toMatchObject({
      statusCode: 422,
    });
    expect(postJson).not.toHaveBeenCalled();
  });

  it("est lancée dès qu'une seule variable porte une valeur", async () => {
    toModelIndicators.mockReturnValue({
      indicators: { ...indicators(0), quiz_interaction_count: 1 },
      missing: {},
    });
    postJson.mockResolvedValue({
      outcome: { prediction: "graduate", probabilities: {} },
      alert: { effective_level: 0, fired: [] },
      evaluated_at: "",
    });

    await expect(predictOutcome("u")).resolves.toBeDefined();
    expect(postJson).toHaveBeenCalledTimes(1);
  });
});
