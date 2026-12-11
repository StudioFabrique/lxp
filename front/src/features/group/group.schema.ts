import { z } from "zod";

export const createGroupSchema = z.object({
  name: z
    .string({ error: "Le nom du groupe est obligatoire" })
    .trim()
    .min(1, "Le nom du groupe est obligatoire"),
  desc: z.string(),
  formationId: z.number().int().nonnegative(),
  parcoursId: z.number().int().nonnegative(),
});

export type GroupFormValues = z.infer<typeof createGroupSchema>;

/** Création rapide d'un groupe pendant l'accueil, avec ses apprenants. */
export const onboardingGroupSchema = createGroupSchema
  .pick({ name: true, parcoursId: true })
  .extend({ users: z.record(z.string(), z.boolean()) });
export type OnboardingGroupValues = z.infer<typeof onboardingGroupSchema>;
