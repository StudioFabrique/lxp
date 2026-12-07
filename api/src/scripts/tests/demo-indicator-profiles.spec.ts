import {
  DEMO_PROFILES,
  earlierIndicators,
  firedRules,
  predictedOutcome,
} from "../demo-indicator-profiles.ts";
import {
  DEMO_ASSIGNMENTS,
  submissionDay,
} from "../demo-assignment-scenarios.ts";
import {
  MODEL_INDICATOR_KEYS,
  type ModelIndicators,
} from "../../models/indicators/model-features.ts";

const indicators = (values: Partial<ModelIndicators>): ModelIndicators => ({
  ...(Object.fromEntries(
    MODEL_INDICATOR_KEYS.map((key) => [key, null]),
  ) as ModelIndicators),
  ...values,
});

describe("scénarios d'indicateurs de la démonstration", () => {
  it("ne signale une règle que si les données la vérifient", () => {
    const profile = DEMO_PROFILES.disengaged;

    expect(
      firedRules(profile, indicators({ days_since_last_activity: 19 }), 3),
    ).toHaveLength(1);
    expect(
      firedRules(profile, indicators({ days_since_last_activity: 5 }), 3),
    ).toHaveLength(0);
    expect(firedRules(profile, indicators({}), 3)).toHaveLength(0);
  });

  it("termine chaque historique au niveau d'alerte du profil", () => {
    for (const profile of Object.values(DEMO_PROFILES)) {
      expect(profile.history.at(-1)!.level).toBe(profile.level);
      expect(profile.history.at(-1)!.daysAgo).toBeGreaterThan(0);
    }
  });

  it("retient l'issue la plus probable", () => {
    expect(predictedOutcome({ graduate: 0.1, fail: 0.2, dropout: 0.7 })).toBe(
      "dropout",
    );
  });

  it("préserve les données absentes des analyses antérieures", () => {
    expect(earlierIndicators(indicators({}), 7).pass_rate).toBeNull();
    expect(
      earlierIndicators(indicators({ days_since_last_activity: 19 }), 7)
        .days_since_last_activity,
    ).toBe(12);
  });
});

describe("devoirs de la démonstration", () => {
  const [graded, toGrade, upcoming] = DEMO_ASSIGNMENTS;

  it("fait noter chaque profil sur le devoir classé évalué", () => {
    for (const [name, profile] of Object.entries(DEMO_PROFILES)) {
      expect(submissionDay(graded!, profile.connectionDaysAgo)).not.toBeNull();
      expect(graded!.grades).toHaveProperty(name);
    }
  });

  it("ne fait rien rendre à un apprenant décrocheur depuis son absence", () => {
    const days = DEMO_PROFILES.disengaged.connectionDaysAgo;

    expect(submissionDay(toGrade!, days)).toBeNull();
    expect(submissionDay(upcoming!, days)).toBeNull();
  });
});
