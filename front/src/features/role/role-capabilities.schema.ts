import { z } from "zod";

export const roleCapabilitiesSchema = z.object({
  capabilities: z.record(
    z.string(),
    z.enum(["granted", "partial", "denied"]),
  ),
});

export type RoleCapabilitiesFormValues = z.infer<typeof roleCapabilitiesSchema>;
