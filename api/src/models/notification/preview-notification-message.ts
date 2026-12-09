import type {
  NotificationAudience,
  NotificationVariable,
} from "../../config/notification.ts";
import {
  findUnavailableVariables,
  toDisplayName,
} from "../../helpers/notification-variables.ts";
import { previewNotificationEmail } from "../../services/mailer.ts";
import Group from "../../utils/interfaces/db/group.ts";
import User from "../../utils/interfaces/db/user.ts";
import findGroupContexts from "./find-group-context.ts";
import {
  resolveNotificationPerimeter,
  type NotificationActor,
} from "./perimeter.ts";

export type NotificationPreviewInput = {
  audience: NotificationAudience;
  subject: string;
  body: string;
  groupId?: string;
};

/** Destinataire fictif : l'aperçu ne désigne aucun compte réel. */
const SAMPLE_RECIPIENT = { prenom: "Camille", nom: "Durand" };

/**
 * E-mail tel qu'il sera reçu, pour un destinataire fictif. Mêmes règles d'accès et de
 * variables que l'envoi, sans rien écrire ni envoyer.
 */
export default async function previewNotificationMessage(
  actor: NotificationActor,
  input: NotificationPreviewInput,
) {
  const available: NotificationVariable[] = [
    "prenom",
    "nom",
    "expediteur",
    "organisation",
  ];
  const values: Partial<Record<NotificationVariable, string>> = {
    ...SAMPLE_RECIPIENT,
  };

  if (input.audience === "group") {
    const perimeter = await resolveNotificationPerimeter(actor);
    const group =
      input.groupId && (!perimeter || perimeter.groupIds.includes(input.groupId))
        ? await Group.findById(input.groupId).select("name")
        : null;
    if (!group || !input.groupId) {
      throw {
        statusCode: 404,
        message: "Le groupe est introuvable ou hors de votre périmètre.",
      };
    }
    available.push("groupe");
    values.groupe = group.name;
    const context = (await findGroupContexts([input.groupId])).get(input.groupId);
    if (context) {
      available.push("parcours", "formation");
      values.parcours = context.parcoursTitle;
      values.formation = context.formationTitle;
    }
  }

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
  values.expediteur = toDisplayName(`${sender.firstname} ${sender.lastname}`);

  return previewNotificationEmail({
    subject: input.subject,
    body: input.body,
    values,
  });
}
