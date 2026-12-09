import type {
  NotificationAlignment,
  NotificationAudience,
  NotificationVariable,
} from "../../config/notification.ts";
import {
  findUnavailableVariables,
  toDisplayName,
} from "../../helpers/notification-variables.ts";
import { prisma } from "../../utils/db.ts";
import Group from "../../utils/interfaces/db/group.ts";
import User from "../../utils/interfaces/db/user.ts";
import findGroupContexts from "./find-group-context.ts";
import { findRecipientIds } from "./find-recipient-accounts.ts";
import {
  resolveNotificationPerimeter,
  type NotificationActor,
  type NotificationPerimeter,
} from "./perimeter.ts";

export type NotificationMessageInput = {
  subject: string;
  body: string;
  align?: NotificationAlignment;
} & (
  | { audience: Exclude<NotificationAudience, "group">; recipientIds: string[] }
  | { audience: "group"; groupId: string }
);

const recipientNotFound = {
  statusCode: 404,
  message: "L'un des destinataires est introuvable ou hors de votre périmètre.",
};
const groupNotFound = {
  statusCode: 404,
  message: "Le groupe est introuvable ou hors de votre périmètre.",
};

async function resolveTarget(
  input: NotificationMessageInput,
  actor: NotificationActor,
  perimeter: NotificationPerimeter,
) {
  if (input.audience !== "group") {
    const requested = [...new Set(input.recipientIds)];
    const allowed =
      perimeter &&
      new Set(
        input.audience === "students"
          ? perimeter.studentIds
          : perimeter.teacherIds,
      );
    if (
      requested.includes(actor.userId) ||
      (allowed && !requested.every((id) => allowed.has(id)))
    ) {
      throw recipientNotFound;
    }
    const recipientIds = await findRecipientIds(input.audience, requested);
    if (recipientIds.length !== requested.length) throw recipientNotFound;
    return { recipientIds, group: {} };
  }

  if (perimeter && !perimeter.groupIds.includes(input.groupId)) {
    throw groupNotFound;
  }
  const group = await Group.findById(input.groupId).select("name users");
  if (!group) throw groupNotFound;
  const recipientIds = await findRecipientIds(
    "students",
    (group.users ?? []).map(String),
  );
  if (recipientIds.length === 0) {
    throw {
      statusCode: 409,
      message: "Ce groupe ne compte aucun apprenant actif.",
    };
  }
  const context = (await findGroupContexts([input.groupId])).get(input.groupId);
  return {
    recipientIds,
    group: { groupIdMdb: input.groupId, groupName: group.name, ...context },
  };
}

export default async function createNotificationMessage(
  actor: NotificationActor,
  input: NotificationMessageInput,
) {
  const perimeter = await resolveNotificationPerimeter(actor);
  const { recipientIds, group } = await resolveTarget(input, actor, perimeter);

  const available: NotificationVariable[] = [
    "prenom",
    "nom",
    "expediteur",
    "organisation",
  ];
  if ("groupName" in group) available.push("groupe");
  if ("parcoursTitle" in group) available.push("parcours", "formation");
  const unavailable = findUnavailableVariables(
    [input.subject, input.body],
    available,
  );
  if (unavailable.length > 0) {
    throw {
      statusCode: 400,
      message: `Variables indisponibles pour cet envoi : ${unavailable
        .map((name) => `{{${name}}}`)
        .join(", ")}.`,
    };
  }

  const sender = await User.findById(actor.userId).select("firstname lastname");
  if (!sender) throw { statusCode: 401, message: "Session absente" };

  const id = await prisma.transaction(async (tx) => {
    const message = await tx.orm.public.NotificationMessage.create({
      senderId: actor.userId,
      senderName: toDisplayName(`${sender.firstname} ${sender.lastname}`),
      audience: input.audience,
      subject: input.subject,
      body: input.body,
      bodyAlign: input.align ?? "left",
      ...group,
    });
    await tx.orm.public.NotificationDelivery.createAndCount(
      recipientIds.map((userId) => ({ messageId: message.id, userId })),
    );
    return message.id;
  });

  return { id, recipientCount: recipientIds.length };
}
