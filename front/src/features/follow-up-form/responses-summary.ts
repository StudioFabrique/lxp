import { SCALE_NOTES } from "./follow-up-answer.schema";
import type { FollowUpQuestionType } from "./follow-up-form.schema";
import type { FollowUpResponse } from "./follow-up-form.types";

export type QuestionSummary = {
  key: string;
  label: string;
  type: FollowUpQuestionType;
  total: number;
  /** Réponses par choix ou par note ; vide pour une question libre. */
  distribution: Array<{ value: string; count: number }>;
  /** Moyenne des notes, `null` hors échelle. */
  average: number | null;
  texts: Array<{ responseId: number; author: string; value: string }>;
};

export const responseAuthor = ({ firstname, lastname }: FollowUpResponse) =>
  [firstname, lastname].filter(Boolean).join(" ") || "Apprenant supprimé";

/**
 * Regroupe les réponses par question. Le libellé conservé avec chaque réponse sert de repère :
 * une question inchangée reste regroupée même si le formulaire a été réenregistré.
 */
export function summarizeResponses(responses: FollowUpResponse[]): QuestionSummary[] {
  const groups = new Map<string, QuestionSummary & { values: string[] }>();
  for (const response of responses) {
    for (const answer of response.answers) {
      const key = `${answer.type}:${answer.label}`;
      const group = groups.get(key) ?? {
        key,
        label: answer.label,
        type: answer.type,
        total: 0,
        distribution: [],
        average: null,
        texts: [],
        values: [],
      };
      group.total += 1;
      group.values.push(answer.value);
      if (answer.type === "free") {
        group.texts.push({
          responseId: response.id,
          author: responseAuthor(response),
          value: answer.value,
        });
      }
      groups.set(key, group);
    }
  }

  return [...groups.values()].map(({ values, ...group }) => {
    if (group.type === "free") return group;
    const proposed =
      group.type === "scale" ? SCALE_NOTES.map(String) : [...new Set(values)];
    return {
      ...group,
      distribution: proposed.map((value) => ({
        value,
        count: values.filter((item) => item === value).length,
      })),
      average:
        group.type === "scale"
          ? values.reduce((sum, value) => sum + Number(value), 0) / values.length
          : null,
    };
  });
}
