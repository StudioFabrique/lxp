import { z } from "zod";

const editorUrl = z.string().regex(/^(\S+):(\/\/)?\S+$/, "Adresse invalide.");

export const editorLinkSchema = z.object({
  url: editorUrl,
  openInNewTab: z.boolean(),
});
export type EditorLinkValues = z.infer<typeof editorLinkSchema>;

export const sizedUrlSchema = z.object({
  url: editorUrl,
  size: z.enum(["small", "medium", "large"]),
});
export type SizedUrlValues = z.infer<typeof sizedUrlSchema>;
