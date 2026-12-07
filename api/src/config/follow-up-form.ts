export const followUpQuestionTypes = ["free", "choice", "scale"] as const;
export type FollowUpQuestionType = (typeof followUpQuestionTypes)[number];

export type FollowUpQuestionInput = {
  label: string;
  type: FollowUpQuestionType;
  /** Choix proposés ; vide hors QCM. */
  choices: string[];
};

/** Délai d'envoi après la fin du parcours : immédiat, en semaines (`w`) ou en mois (`m`). */
export const followUpSendDelays = [
  "immediate",
  "1w",
  "2w",
  "3w",
  "1m",
  "2m",
  "3m",
  "4m",
  "5m",
  "6m",
] as const;
export type FollowUpSendDelay = (typeof followUpSendDelays)[number];

export const followUpLimits = {
  questions: 50,
  label: 500,
  minChoices: 2,
  maxChoices: 10,
  choice: 200,
  answer: 2000,
  scaleMin: 1,
  scaleMax: 10,
} as const;

export type FollowUpAnswerInput = { questionId: number; value: string };
