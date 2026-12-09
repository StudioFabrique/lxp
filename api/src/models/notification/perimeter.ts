import { and } from "@prisma/orm-postgres/orm-client";
import { prisma } from "../../utils/db.ts";
import Group from "../../utils/interfaces/db/group.ts";
import { type IRole } from "../../utils/interfaces/db/role.ts";
import { getTeacherAccessScope } from "../../utils/services/permissions/accessible-parcours.ts";

export type NotificationActor = { userId: string; userRoles: IRole[] };

export const isNotificationAdmin = (actor: NotificationActor) =>
  (actor.userRoles[0]?.rank ?? 4) <= 1;

/**
 * `null` : aucune restriction (administrateurs). Les identifiants sont ceux de Mongo ;
 * le rang et l'état actif des comptes restent à contrôler par l'appelant.
 */
export type NotificationPerimeter = {
  parcoursIds: number[];
  groupIds: string[];
  studentIds: string[];
  teacherIds: string[];
} | null;

async function findParcoursGroupIds(parcoursIds: number[]) {
  const links = await prisma.orm.public.GroupsOnParcours.where((row) =>
    row.parcoursId.in(parcoursIds),
  )
    .select("groupId")
    .include("group", (group) => group.select("idMdb"))
    .all();
  return [...new Set(links.map((link) => link.group!.idMdb))];
}

async function findColleagueIds(parcoursIds: number[], userId: string) {
  const contacts = await prisma.orm.public.Contact.where((contact) =>
    and(
      contact.idMdb.neq(userId),
      contact.parcours.some((link) => link.parcoursId.in(parcoursIds)),
    ),
  )
    .select("idMdb")
    .all();
  return contacts.map((contact) => contact.idMdb);
}

/**
 * Périmètre d'un formateur : ses collègues des mêmes parcours, les groupes rattachés
 * à ces parcours et leurs membres. Un groupe non rattaché n'ouvre aucun destinataire,
 * sans quoi en créer un suffirait à écrire à n'importe quel apprenant.
 */
export async function resolveNotificationPerimeter(
  actor: NotificationActor,
): Promise<NotificationPerimeter> {
  if (isNotificationAdmin(actor)) return null;

  const { parcoursIds } = await getTeacherAccessScope(actor.userId);
  if (parcoursIds.length === 0) {
    return { parcoursIds, groupIds: [], studentIds: [], teacherIds: [] };
  }

  const [groupIds, teacherIds] = await Promise.all([
    findParcoursGroupIds(parcoursIds),
    findColleagueIds(parcoursIds, actor.userId),
  ]);
  const groups = await Group.find({ _id: { $in: groupIds } }).select("users");

  return {
    parcoursIds,
    groupIds,
    teacherIds,
    studentIds: [
      ...new Set(groups.flatMap((group) => (group.users ?? []).map(String))),
    ],
  };
}
