import { z } from "zod";

// Même borne que `api/src/config/follow-up-form.ts`.
export const ANSWER_MAX_LENGTH = 2000;
export const SCALE_NOTES = Array.from({ length: 10 }, (_, index) => index + 1);

export const followUpAnswersSchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.number().int().positive(),
      value: z
        .string({ error: "Répondez à cette question." })
        .trim()
        .min(1, "Répondez à cette question.")
        .max(ANSWER_MAX_LENGTH, "Votre réponse est trop longue."),
    }),
  ),
});

export type FollowUpAnswersValues = z.infer<typeof followUpAnswersSchema>;
