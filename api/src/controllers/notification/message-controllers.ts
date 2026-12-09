import createNotificationMessage, {
  type NotificationMessageInput,
} from "../../models/notification/create-notification-message.ts";
import findNotificationMessages from "../../models/notification/find-notification-messages.ts";
import type { RecipientAudience } from "../../models/notification/find-recipient-accounts.ts";
import getNotificationMessage from "../../models/notification/get-notification-message.ts";
import getTargetGroups from "../../models/notification/get-target-groups.ts";
import previewNotificationMessage from "../../models/notification/preview-notification-message.ts";
import searchRecipients from "../../models/notification/search-recipients.ts";
import notificationAction from "./notification-action.ts";

export const httpGetRecipients = notificationAction(200, (actor, req) =>
  searchRecipients(
    actor,
    req.query.audience as RecipientAudience,
    String(req.query.search ?? "").trim(),
  ),
);

export const httpGetTargetGroups = notificationAction(200, (actor) =>
  getTargetGroups(actor),
);

export const httpGetNotificationMessages = notificationAction(
  200,
  (actor, req) =>
    findNotificationMessages(actor, {
      page: Number(req.query.page ?? 1),
      limit: Number(req.query.limit ?? 10),
      search: String(req.query.search ?? "").trim(),
    }),
);

export const httpGetNotificationMessage = notificationAction(
  200,
  (actor, req) => getNotificationMessage(actor, Number(req.params.messageId)),
);

export const httpPostNotificationMessage = notificationAction(
  201,
  (actor, req) => {
    const { audience, subject, body, align, recipientIds, groupId } = req.body;
    const input: NotificationMessageInput =
      audience === "group"
        ? { audience, subject, body, align, groupId }
        : { audience, subject, body, align, recipientIds };
    return createNotificationMessage(actor, input);
  },
);

/** Aperçu du vrai e-mail : rien n'est enregistré ni envoyé. */
export const httpPostNotificationPreview = notificationAction(
  200,
  (actor, req) => {
    const { audience, subject, body, align, groupId, recipientIds } = req.body;
    return previewNotificationMessage(actor, {
      audience,
      subject,
      body,
      align,
      groupId: audience === "group" ? groupId : undefined,
      recipientIds: audience === "group" ? undefined : recipientIds,
    });
  },
);
