import { Router } from "express";
import {
  httpGetNotificationMessage,
  httpGetNotificationMessages,
  httpGetRecipients,
  httpGetTargetGroups,
  httpPostNotificationMessage,
  httpPostNotificationPreview,
} from "../../../controllers/notification/message-controllers.ts";
import {
  httpDeleteNotificationTemplate,
  httpGetNotificationTemplates,
  httpPostNotificationTemplate,
  httpPutNotificationTemplate,
} from "../../../controllers/notification/template-controllers.ts";
import checkPermissions from "../../../middleware/check-permissions.ts";
import checkRoleRank from "../../../middleware/check-role-rank.ts";
import rateLimiter, { clientIp } from "../../../middleware/rate-limiter.ts";
import {
  listMessagesValidator,
  messageIdValidator,
  postMessageValidator,
  previewMessageValidator,
  recipientsValidator,
  templateIdValidator,
  templateValidator,
} from "./notification.validators.ts";

const notificationRouter = Router();

/**
 * Administrateurs et formateurs. La permission exigée reste la lecture des parcours,
 * y compris pour écrire : un formateur n'a pas le droit de créer un parcours.
 */
const staff = [
  checkPermissions("parcours", "read"),
  checkRoleRank(
    [0, 1, 2],
    "Cette opération est réservée aux administrateurs et aux formateurs.",
  ),
];

const sendLimiter = rateLimiter(20, 10 * 60_000, (req) => `notification:${clientIp(req)}`);

notificationRouter.get("/recipients", staff, recipientsValidator, httpGetRecipients);
notificationRouter.get("/groups", staff, httpGetTargetGroups);

notificationRouter.get("/messages", staff, listMessagesValidator, httpGetNotificationMessages);
notificationRouter.get("/messages/:messageId", staff, messageIdValidator, httpGetNotificationMessage);
notificationRouter.post("/messages/preview", staff, previewMessageValidator, httpPostNotificationPreview);
notificationRouter.post("/messages", staff, sendLimiter, postMessageValidator, httpPostNotificationMessage);

notificationRouter.get("/templates", staff, httpGetNotificationTemplates);
notificationRouter.post("/templates", staff, templateValidator, httpPostNotificationTemplate);
notificationRouter.put("/templates/:templateId", staff, templateIdValidator, templateValidator, httpPutNotificationTemplate);
notificationRouter.delete("/templates/:templateId", staff, templateIdValidator, httpDeleteNotificationTemplate);

export default notificationRouter;
