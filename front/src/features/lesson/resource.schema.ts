import { z } from "zod";
import { regexGeneric } from "../../config/constantes";

export const resourceLabelSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, "Le nom de la ressource est requis.")
    .regex(regexGeneric, {
      message: "Le nom de la ressource contient des caractères non autorisés.",
    }),
});
export type ResourceLabelValues = z.infer<typeof resourceLabelSchema>;
