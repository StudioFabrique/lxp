import type { FollowUpQuestionInput } from "../../config/follow-up-form.ts";

export default function toQuestionRows(
  formId: number,
  questions: FollowUpQuestionInput[],
) {
  return questions.map(({ label, type, choices }, order) => ({
    formId,
    order,
    label,
    type,
    choices,
  }));
}
