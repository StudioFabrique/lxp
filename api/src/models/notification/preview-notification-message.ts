import type {
  NotificationAlignment,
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
import { recipientAccountsFilter } from "./find-recipient-accounts.ts";
import findGroupContexts from "./find-group-context.ts";
import {
  resolveNotificationPerimeter,
  type NotificationActor,
} from "./perimeter.ts";

export type NotificationPreviewInput = {
  audience: NotificationAudience;
  subject: string;
  body: string;
  align?: NotificationAlignment;
  groupId?: string;
  /** Destinataires choisis (hors groupe) : leurs prénoms et noms remplissent les variables. */
  recipientIds?: string[];
};

/** Au-delà, la liste des noms d'un groupe est tronquée : l'aperçu reste lisible. */
const MAX_GROUP_NAMES = 200;

/** Sans destinataire résolu (groupe vide), l'aperçu garde un exemple. */
const SAMPLE_RECIPIENT = { prenom: "Camille", nom: "Durand" };

const recipientNotFound = {
  statusCode: 404,
  message: "Le destinataire est introuvable ou hors de votre périmètre.",
};

/**
 * E-mail avec les vraies valeurs : `{{prenom}}` et `{{nom}}` listent ceux de tous les destinataires, séparés
 * par des virgules (chacun ne recevra que le sien). Mêmes règles d'accès et de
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
  const values: Partial<Record<NotificationVariable, string>> = {};
  let people: { firstname: string; lastname: string }[] = [];
  let truncated = false;

  if (input.audience !== "group" && input.recipientIds?.length) {
    // Même périmètre qu'à l'envoi : on ne révèle pas le nom d'un compte hors de portée.
    const requested = [...new Set(input.recipientIds)];
    const perimeter = await resolveNotificationPerimeter(actor);
    const allowed =
      perimeter &&
      new Set(
        input.audience === "students" ? perimeter.studentIds : perimeter.teacherIds,
      );
    if (
      requested.includes(actor.userId) ||
      (allowed && !requested.every((id) => allowed.has(id)))
    ) {
      throw recipientNotFound;
    }
    const found = await User.find(
      await recipientAccountsFilter(input.audience, requested),
    ).select("firstname lastname");
    if (found.length !== requested.length) throw recipientNotFound;
    const byId = new Map(found.map((user) => [user._id.toString(), user]));
    people = requested.flatMap((id) => byId.get(id) ?? []);
  }

  if (input.audience === "group") {
    const perimeter = await resolveNotificationPerimeter(actor);
    const group =
      input.groupId && (!perimeter || perimeter.groupIds.includes(input.groupId))
        ? await Group.findById(input.groupId).select("name users")
        : null;
    if (!group || !input.groupId) {
      throw {
        statusCode: 404,
        message: "Le groupe est introuvable ou hors de votre périmètre.",
      };
    }
    available.push("groupe");
    values.groupe = group.name;
    const students = await User.find(
      await recipientAccountsFilter("students", (group.users ?? []).map(String)),
    )
      .select("firstname lastname")
      .sort({ lastname: 1, firstname: 1 })
      .limit(MAX_GROUP_NAMES + 1);
    truncated = students.length > MAX_GROUP_NAMES;
    people = students.slice(0, MAX_GROUP_NAMES);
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
  const join = (names: string[]) => names.join(", ") + (truncated ? "…" : "");
  values.prenom = people.length
    ? join(people.map(({ firstname }) => toDisplayName(firstname)))
    : SAMPLE_RECIPIENT.prenom;
  values.nom = people.length
    ? join(people.map(({ lastname }) => toDisplayName(lastname)))
    : SAMPLE_RECIPIENT.nom;

  return previewNotificationEmail({
    subject: input.subject,
    body: input.body,
    values,
    align: input.align,
  });
}
