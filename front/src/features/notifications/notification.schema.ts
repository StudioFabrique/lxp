import { z } from "zod";
import {
  allVariables,
  findUnavailableVariables,
  formatVariable,
  groupVariables,
  type NotificationVariable,
} from "./notification-variables";
import type { MessagePayload, PreviewPayload, TargetGroup } from "./notification.types";

// Mêmes bornes que `api/src/config/notification.ts`.
export const notificationLimits = {
  subject: 200,
  body: 5000,
  templateName: 100,
  recipients: 200,
  search: 100,
} as const;

const requiredText = (max: number, missing: string, tooLong: string) =>
  z.string().trim().min(1, missing).max(max, tooLong);

const contentShape = {
  subject: requiredText(
    notificationLimits.subject,
    "Renseignez l'objet.",
    "L'objet est trop long.",
  ),
  body: requiredText(
    notificationLimits.body,
    "Rédigez le message.",
    "Le message est trop long.",
  ),
};

const checkVariables = (
  values: { subject: string; body: string },
  available: readonly NotificationVariable[],
  context: z.RefinementCtx,
) => {
  for (const field of ["subject", "body"] as const) {
    const unavailable = findUnavailableVariables(values[field], available);
    if (unavailable.length > 0) {
      context.addIssue({
        code: "custom",
        path: [field],
        message: `Variables indisponibles ici : ${unavailable.map(formatVariable).join(", ")}.`,
      });
    }
  }
};

export const templateSchema = z
  .object({
    name: requiredText(
      notificationLimits.templateName,
      "Nommez le modèle.",
      "Le nom est trop long.",
    ),
    ...contentShape,
  })
  .superRefine((values, context) => checkVariables(values, allVariables, context));

export type TemplateFormValues = z.infer<typeof templateSchema>;

/** Les variables disponibles dépendent du public et du rattachement du groupe choisi. */
export function availableVariables(
  audience: MessagePayload["audience"],
  group: TargetGroup | undefined,
) {
  return allVariables.filter((name) => {
    if (!groupVariables.includes(name)) return true;
    if (audience !== "group") return false;
    return name === "groupe" || !group || group.parcoursTitle !== null;
  });
}

export const createMessageSchema = (groups: TargetGroup[]) =>
  z
    .object({
      audience: z.enum(["students", "teachers", "group"]),
      recipients: z
        .array(z.object({ id: z.string(), name: z.string() }))
        .max(
          notificationLimits.recipients,
          `Choisissez au plus ${notificationLimits.recipients} destinataires.`,
        ),
      groupId: z.string(),
      align: z.enum(["left", "center", "right"]),
      ...contentShape,
    })
    .superRefine((values, context) => {
      if (values.audience === "group") {
        if (!values.groupId) {
          context.addIssue({ code: "custom", path: ["groupId"], message: "Choisissez un groupe." });
        }
      } else if (values.recipients.length === 0) {
        context.addIssue({
          code: "custom",
          path: ["recipients"],
          message: "Choisissez au moins un destinataire.",
        });
      }
      checkVariables(
        values,
        availableVariables(
          values.audience,
          groups.find((group) => group.id === values.groupId),
        ),
        context,
      );
    });

export type MessageFormValues = z.infer<ReturnType<typeof createMessageSchema>>;

export const emptyMessage: MessageFormValues = {
  audience: "students",
  recipients: [],
  groupId: "",
  subject: "",
  body: "",
  align: "left",
};

/** Le contenu et les destinataires, sans rien enregistrer. */
export const toPreviewPayload = ({
  audience,
  recipients,
  groupId,
  subject,
  body,
  align,
}: MessageFormValues): PreviewPayload =>
  audience === "group"
    ? { audience, groupId, subject, body, align }
    : { audience, recipientIds: recipients.map(({ id }) => id), subject, body, align };

export const toMessagePayload = ({
  audience,
  recipients,
  groupId,
  subject,
  body,
  align,
}: MessageFormValues): MessagePayload =>
  audience === "group"
    ? { audience, groupId, subject, body, align }
    : { audience, recipientIds: recipients.map(({ id }) => id), subject, body, align };
