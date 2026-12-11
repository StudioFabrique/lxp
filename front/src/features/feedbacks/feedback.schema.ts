import { z } from "zod";

/** Note facultative : la limite est celle appliquée par le serveur. */
export const feedbackReviewSchema = z.object({
  message: z.string().trim().max(1000, "1 000 caractères maximum."),
});
export type FeedbackReviewValues = z.infer<typeof feedbackReviewSchema>;
