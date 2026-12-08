import {
  createNotificationTemplate,
  deleteNotificationTemplate,
  findNotificationTemplates,
  updateNotificationTemplate,
  type NotificationTemplateInput,
} from "../../models/notification/notification-templates.ts";
import notificationAction from "./notification-action.ts";

const toInput = ({
  name,
  subject,
  body,
}: NotificationTemplateInput): NotificationTemplateInput => ({
  name,
  subject,
  body,
});

export const httpGetNotificationTemplates = notificationAction(200, (actor) =>
  findNotificationTemplates(actor),
);

export const httpPostNotificationTemplate = notificationAction(
  201,
  async (actor, req) => ({
    id: await createNotificationTemplate(actor, toInput(req.body)),
  }),
);

export const httpPutNotificationTemplate = notificationAction(
  200,
  async (actor, req) => {
    await updateNotificationTemplate(
      actor,
      Number(req.params.templateId),
      toInput(req.body),
    );
    return { message: "Modèle enregistré." };
  },
);

export const httpDeleteNotificationTemplate = notificationAction(
  200,
  async (actor, req) => {
    await deleteNotificationTemplate(actor, Number(req.params.templateId));
    return { message: "Modèle supprimé." };
  },
);
