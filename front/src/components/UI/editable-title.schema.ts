import { z } from "zod";

/** Renommage en place : seul un titre vide est refusé. */
export const editableTitleSchema = z.object({
  title: z.string().trim().min(1, "Le titre est obligatoire."),
});
export type EditableTitleValues = z.infer<typeof editableTitleSchema>;
