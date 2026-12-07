import type { FollowUpQuestionInput } from "../../config/follow-up-form.ts";

/** Ne retient que les champs autorisés des questions déjà validées. */
export default function toQuestionInputs(
  questions: FollowUpQuestionInput[],
): FollowUpQuestionInput[] {
  return questions.map(({ label, type, choices }) => ({
    label: label.trim(),
    type,
    choices: type === "choice" ? choices.map((choice) => choice.trim()) : [],
  }));
}
