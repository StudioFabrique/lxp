import type { ModelIndicators } from "../models/indicators/model-features.ts";
import type { FiredAlertRule } from "../models/indicators/predict-outcome.ts";

/**
 * Scénarios fictifs des indicateurs de la démonstration.
 *
 * Toutes les dates sont exprimées en « jours avant maintenant » : les
 * indicateurs portent sur les trente derniers jours, des dates figées dans un
 * dump sortiraient de la fenêtre quelques semaines après sa production.
 */

export type DemoProfileName = "engaged" | "watch" | "failing" | "disengaged";

type Probabilities = { graduate: number; fail: number; dropout: number };

type RuleDefinition = {
  ruleId: number;
  name: string;
  level: number;
  conditions: {
    indicator: keyof ModelIndicators;
    op: "<" | ">" | ">=";
    threshold: number;
  }[];
};

export type DemoProfile = {
  connectionDaysAgo: number[];
  sessionMinutes: number;
  contentMinutes: number;
  /** Part des leçons du parcours terminées par un apprenant fictif. */
  lessonCompletion: number;
  quizzes: { daysAgo: number; ratio: number }[];
  moods: { daysAgo: number; level: number; comment?: string }[];
  chatbot: { daysAgo: number; questions: number; outOfScope: number }[];
  /** Niveau d'alerte de la dernière analyse, 3 signalant un cas critique. */
  level: number;
  rules: RuleDefinition[];
  /** Analyses successives, de la plus ancienne à la plus récente. */
  history: { daysAgo: number; level: number; probabilities: Probabilities }[];
};

const probabilities = (
  graduate: number,
  fail: number,
  dropout: number,
): Probabilities => ({ graduate, fail, dropout });

export const DEMO_PROFILES: Record<DemoProfileName, DemoProfile> = {
  engaged: {
    connectionDaysAgo: [28, 26, 23, 21, 19, 16, 14, 12, 9, 7, 5, 4, 3, 2, 1],
    sessionMinutes: 55,
    contentMinutes: 35,
    lessonCompletion: 0.7,
    quizzes: [
      { daysAgo: 24, ratio: 0.8 },
      { daysAgo: 18, ratio: 0.8 },
      { daysAgo: 11, ratio: 1 },
      { daysAgo: 6, ratio: 0.8 },
      { daysAgo: 2, ratio: 1 },
    ],
    moods: [
      { daysAgo: 20, level: 4 },
      { daysAgo: 3, level: 5, comment: "Les cours sont clairs, j'avance bien." },
    ],
    chatbot: [
      { daysAgo: 12, questions: 3, outOfScope: 0 },
      { daysAgo: 3, questions: 4, outOfScope: 0 },
    ],
    level: 0,
    rules: [],
    history: [
      { daysAgo: 22, level: 0, probabilities: probabilities(0.74, 0.18, 0.08) },
      { daysAgo: 15, level: 0, probabilities: probabilities(0.79, 0.15, 0.06) },
      { daysAgo: 8, level: 0, probabilities: probabilities(0.83, 0.12, 0.05) },
      { daysAgo: 1, level: 0, probabilities: probabilities(0.87, 0.09, 0.04) },
    ],
  },
  watch: {
    connectionDaysAgo: [27, 22, 17, 12, 9],
    sessionMinutes: 30,
    contentMinutes: 18,
    lessonCompletion: 0.4,
    quizzes: [
      { daysAgo: 25, ratio: 0.8 },
      { daysAgo: 21, ratio: 0.6 },
      { daysAgo: 14, ratio: 0.2 },
      { daysAgo: 10, ratio: 0.2 },
    ],
    moods: [
      { daysAgo: 21, level: 4 },
      { daysAgo: 10, level: 3, comment: "J'ai du mal à garder le rythme." },
    ],
    chatbot: [{ daysAgo: 12, questions: 5, outOfScope: 1 }],
    level: 2,
    rules: [
      {
        ruleId: 5,
        name: "Academic decline",
        level: 2,
        conditions: [{ indicator: "pass_rate", op: "<", threshold: 0.6 }],
      },
      {
        ruleId: 6,
        name: "Early inactivity",
        level: 1,
        conditions: [
          { indicator: "days_since_last_activity", op: ">=", threshold: 7 },
        ],
      },
    ],
    history: [
      { daysAgo: 22, level: 0, probabilities: probabilities(0.71, 0.2, 0.09) },
      { daysAgo: 15, level: 1, probabilities: probabilities(0.58, 0.29, 0.13) },
      { daysAgo: 8, level: 2, probabilities: probabilities(0.43, 0.39, 0.18) },
      { daysAgo: 1, level: 2, probabilities: probabilities(0.31, 0.47, 0.22) },
    ],
  },
  failing: {
    connectionDaysAgo: [24, 20, 15, 10, 5, 2],
    sessionMinutes: 40,
    contentMinutes: 12,
    lessonCompletion: 0.25,
    quizzes: [
      { daysAgo: 23, ratio: 0.6 },
      { daysAgo: 18, ratio: 0.2 },
      { daysAgo: 13, ratio: 0.2 },
      { daysAgo: 8, ratio: 0 },
      { daysAgo: 3, ratio: 0.2 },
    ],
    moods: [
      { daysAgo: 18, level: 3 },
      { daysAgo: 3, level: 2, comment: "Je ne comprends pas les exercices." },
    ],
    chatbot: [
      { daysAgo: 10, questions: 7, outOfScope: 2 },
      { daysAgo: 3, questions: 6, outOfScope: 1 },
    ],
    level: 3,
    rules: [
      {
        ruleId: 2,
        name: "Critical academic failure",
        level: 3,
        conditions: [
          { indicator: "pass_rate", op: "<", threshold: 0.4 },
          { indicator: "score_evolution", op: "<", threshold: 0 },
        ],
      },
    ],
    history: [
      { daysAgo: 22, level: 1, probabilities: probabilities(0.55, 0.31, 0.14) },
      { daysAgo: 15, level: 2, probabilities: probabilities(0.34, 0.45, 0.21) },
      { daysAgo: 8, level: 3, probabilities: probabilities(0.19, 0.55, 0.26) },
      { daysAgo: 1, level: 3, probabilities: probabilities(0.11, 0.61, 0.28) },
    ],
  },
  disengaged: {
    connectionDaysAgo: [29, 26, 23, 19],
    sessionMinutes: 20,
    contentMinutes: 8,
    lessonCompletion: 0.15,
    quizzes: [
      { daysAgo: 28, ratio: 0.6 },
      { daysAgo: 23, ratio: 0.4 },
      { daysAgo: 19, ratio: 0.2 },
    ],
    moods: [
      { daysAgo: 26, level: 3 },
      { daysAgo: 19, level: 1, comment: "Je pense arrêter, je suis perdu." },
    ],
    chatbot: [{ daysAgo: 23, questions: 2, outOfScope: 1 }],
    level: 3,
    rules: [
      {
        ruleId: 3,
        name: "Engagement fade",
        level: 3,
        conditions: [
          { indicator: "days_since_last_activity", op: ">", threshold: 15 },
        ],
      },
    ],
    history: [
      { daysAgo: 22, level: 0, probabilities: probabilities(0.62, 0.23, 0.15) },
      { daysAgo: 15, level: 1, probabilities: probabilities(0.41, 0.27, 0.32) },
      { daysAgo: 8, level: 2, probabilities: probabilities(0.22, 0.24, 0.54) },
      { daysAgo: 1, level: 3, probabilities: probabilities(0.09, 0.19, 0.72) },
    ],
  },
};

export function predictedOutcome(values: Probabilities): keyof Probabilities {
  return (Object.keys(values) as (keyof Probabilities)[]).reduce((best, key) =>
    values[key] > values[best] ? key : best,
  );
}

/**
 * Règles du profil réellement vérifiées par les valeurs fournies : une analyse
 * ne doit pas annoncer un seuil franchi que ses propres données contredisent.
 */
export function firedRules(
  profile: DemoProfile,
  indicators: ModelIndicators,
  level: number,
): FiredAlertRule[] {
  return profile.rules
    .filter((rule) => rule.level <= level)
    .flatMap(({ conditions, ...rule }) => {
      const matched = conditions.map((condition) => ({
        ...condition,
        actual: indicators[condition.indicator],
      }));
      const verified = matched.every(({ actual, op, threshold }) => {
        if (actual === null) return false;
        if (op === "<") return actual < threshold;
        return op === ">" ? actual > threshold : actual >= threshold;
      });
      return verified ? [{ ...rule, description: null, matched }] : [];
    });
}

/** Reconstitue les données d'une analyse antérieure de `daysBefore` jours. */
export function earlierIndicators(
  latest: ModelIndicators,
  daysBefore: number,
): ModelIndicators {
  return {
    ...latest,
    days_since_last_activity:
      latest.days_since_last_activity === null
        ? null
        : Math.max(1, latest.days_since_last_activity - daysBefore),
    pass_rate:
      latest.pass_rate === null
        ? null
        : Math.round(Math.min(1, latest.pass_rate + daysBefore * 0.015) * 1000) /
          1000,
  };
}
