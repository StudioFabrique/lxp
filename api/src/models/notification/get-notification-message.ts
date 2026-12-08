import { toDisplayName } from "../../helpers/notification-variables.ts";
import getUserIdentitiesByIds from "../user/get-user-identities-by-ids.ts";
import visibleMessages from "./message-visibility.ts";
import {
  resolveNotificationPerimeter,
  type NotificationActor,
} from "./perimeter.ts";

export default async function getNotificationMessage(
  actor: NotificationActor,
  messageId: number,
) {
  const perimeter = await resolveNotificationPerimeter(actor);
  const message = await visibleMessages(actor, perimeter)
    .where({ id: messageId })
    .include("deliveries", (deliveries) =>
      deliveries.select("userId", "status").orderBy((row) => row.id.asc()),
    )
    .first();
  if (!message) {
    throw { statusCode: 404, message: "Ce message est introuvable." };
  }

  // Un formateur tiers ne voit que les destinataires de son périmètre.
  const restricted =
    perimeter &&
    message.audience === "students" &&
    message.senderId !== actor.userId;
  const allowed = new Set(perimeter?.studentIds);
  const deliveries = restricted
    ? message.deliveries.filter(({ userId }) => allowed.has(userId))
    : message.deliveries;
  const identities = new Map(
    (await getUserIdentitiesByIds(deliveries.map(({ userId }) => userId))).map(
      (identity) => [identity.id, identity],
    ),
  );

  return {
    id: message.id,
    senderName: message.senderName,
    audience: message.audience,
    subject: message.subject,
    body: message.body,
    groupName: message.groupName,
    parcoursTitle: message.parcoursTitle,
    formationTitle: message.formationTitle,
    createdAt: message.createdAt,
    hiddenRecipientCount: message.deliveries.length - deliveries.length,
    recipients: deliveries.map(({ userId, status }) => {
      const identity = identities.get(userId);
      return {
        id: userId,
        name: identity
          ? toDisplayName(`${identity.firstname} ${identity.lastname}`)
          : "Compte supprimé",
        status,
      };
    }),
  };
}
