import { or } from "@prisma/orm-postgres/orm-client";
import { findUnavailableVariables } from "../../helpers/notification-variables.ts";
import { prisma } from "../../utils/db.ts";
import { isNotificationAdmin, type NotificationActor } from "./perimeter.ts";

export type NotificationTemplateInput = {
  name: string;
  subject: string;
  body: string;
};

type TemplateRow = { authorId: string; isShared: boolean };

/** Chacun gère ses modèles ; les administrateurs gèrent aussi les modèles partagés. */
const canManage = (actor: NotificationActor, template: TemplateRow) =>
  template.authorId === actor.userId ||
  (template.isShared && isNotificationAdmin(actor));

const assertKnownVariables = ({ subject, body }: NotificationTemplateInput) => {
  const unknown = findUnavailableVariables([subject, body]);
  if (unknown.length > 0) {
    throw {
      statusCode: 400,
      message: `Variables inconnues : ${unknown.map((name) => `{{${name}}}`).join(", ")}.`,
    };
  }
};

async function findManageableTemplate(
  actor: NotificationActor,
  templateId: number,
) {
  const template = await prisma.orm.public.NotificationTemplate.where({
    id: templateId,
  }).first();
  // Un modèle personnel d'autrui n'est pas révélé.
  if (!template || (!template.isShared && template.authorId !== actor.userId)) {
    throw { statusCode: 404, message: "Ce modèle est introuvable." };
  }
  if (!canManage(actor, template)) {
    throw {
      statusCode: 403,
      message: "Ce modèle partagé est réservé aux administrateurs.",
    };
  }
  return template;
}

export async function findNotificationTemplates(actor: NotificationActor) {
  const templates = await prisma.orm.public.NotificationTemplate.where((row) =>
    or(row.authorId.eq(actor.userId), row.isShared.eq(true)),
  )
    .orderBy((row) => row.name.asc())
    .all();

  return templates.map((template) => ({
    id: template.id,
    name: template.name,
    subject: template.subject,
    body: template.body,
    isShared: template.isShared,
    canManage: canManage(actor, template),
  }));
}

export async function createNotificationTemplate(
  actor: NotificationActor,
  input: NotificationTemplateInput,
) {
  assertKnownVariables(input);
  const template = await prisma.orm.public.NotificationTemplate.create({
    ...input,
    authorId: actor.userId,
    isShared: isNotificationAdmin(actor),
  });
  return template.id;
}

export async function updateNotificationTemplate(
  actor: NotificationActor,
  templateId: number,
  input: NotificationTemplateInput,
) {
  assertKnownVariables(input);
  await findManageableTemplate(actor, templateId);
  await prisma.orm.public.NotificationTemplate.where({ id: templateId }).update(
    input,
  );
}

export async function deleteNotificationTemplate(
  actor: NotificationActor,
  templateId: number,
) {
  await findManageableTemplate(actor, templateId);
  await prisma.orm.public.NotificationTemplate.where({
    id: templateId,
  }).deleteAndCount();
}
