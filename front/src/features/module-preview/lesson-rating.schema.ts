import { z } from "zod";

export const lessonCommentSchema = z.object({
  comment: z.string().trim().max(2000, "2 000 caractères maximum."),
});
export type LessonCommentValues = z.infer<typeof lessonCommentSchema>;
