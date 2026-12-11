import { z } from "zod";
import { optionalWebUrl } from "../utils/validation/fields";

export const virtualClassSchema = z.object({
  url: z.string().trim().pipe(optionalWebUrl),
});
