import { z } from "zod";
import { requiredText } from "../../utils/validation/fields";

/** Les lignes cochées doivent chacune porter une description valide. */
export const createImportedRowsSchema = (rows: { description: string }[]) =>
  z
    .object({
      selected: z
        .array(z.number().int().nonnegative())
        .min(1, "Sélectionnez au moins une ligne."),
    })
    .superRefine(({ selected }, context) =>
      selected.forEach((index) => {
        const result = requiredText("La description est obligatoire.").safeParse(
          rows[index]?.description,
        );
        if (!result.success)
          context.addIssue({
            code: "custom",
            path: ["selected"],
            message: `Ligne ${index + 1} : ${result.error.issues[0].message}`,
          });
      }),
    );
