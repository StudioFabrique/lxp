import type { DemoProfileName } from "./demo-indicator-profiles.ts";

/**
 * Devoirs fictifs de la démonstration, un de chaque état par parcours.
 * `dueDaysAgo` négatif désigne une échéance à venir.
 */
export type DemoAssignment = {
  instructions: string;
  dueDaysAgo: number;
  /** Ancienneté maximale de la connexion pendant laquelle le travail est rendu. */
  submittedWithinDays: number;
  /** Profils dont le travail est noté, avec la part du barème obtenue. */
  grades: Partial<Record<DemoProfileName, number>>;
};

export const DEMO_MAX_SCORE = 20;

export const DEMO_ASSIGNMENTS: DemoAssignment[] = [
  {
    instructions:
      "Rédigez une synthèse d'une page présentant les notions essentielles du cours, illustrée d'un exemple.",
    dueDaysAgo: 15,
    submittedWithinDays: 30,
    // La page « Évaluations » ne classe un devoir comme évalué que si chaque
    // apprenant a une note : tous les profils doivent en recevoir une.
    grades: { engaged: 0.8, watch: 0.35, failing: 0.25, disengaged: 0.55 },
  },
  {
    instructions:
      "Traitez le cas pratique proposé en séance et justifiez vos choix.",
    dueDaysAgo: 3,
    submittedWithinDays: 10,
    grades: { engaged: 0.85 },
  },
  {
    instructions:
      "Préparez un court dossier appliquant le cours à une situation professionnelle de votre choix.",
    dueDaysAgo: -10,
    submittedWithinDays: 1,
    grades: {},
  },
];

export const DEMO_FEEDBACK = {
  passed: "Travail clair et bien argumenté. Continuez ainsi.",
  failed:
    "Les notions principales ne sont pas encore acquises. Revoyons-les ensemble.",
};

/**
 * Jour de remise : la connexion la plus récente qui précède l'échéance, ou
 * `null` quand l'apprenant ne s'est pas connecté assez récemment.
 */
export function submissionDay(
  assignment: DemoAssignment,
  connectionDaysAgo: readonly number[],
): number | null {
  const candidates = connectionDaysAgo.filter(
    (day) =>
      day >= assignment.dueDaysAgo && day <= assignment.submittedWithinDays,
  );
  return candidates.length ? Math.min(...candidates) : null;
}
