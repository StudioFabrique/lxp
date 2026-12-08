import Group from "../../utils/interfaces/db/group.ts";
import findGroupContexts from "./find-group-context.ts";
import { findRecipientIds } from "./find-recipient-accounts.ts";
import {
  resolveNotificationPerimeter,
  type NotificationActor,
} from "./perimeter.ts";

/** Groupes auxquels l'appelant peut écrire : ceux qui comptent au moins un apprenant actif. */
export default async function getTargetGroups(actor: NotificationActor) {
  const perimeter = await resolveNotificationPerimeter(actor);
  const groups = await Group.find(
    perimeter ? { _id: { $in: perimeter.groupIds } } : {},
  )
    .select("name users")
    .sort({ name: 1 });
  const [students, contexts] = await Promise.all([
    findRecipientIds(
      "students",
      groups.flatMap((group) => (group.users ?? []).map(String)),
    ),
    findGroupContexts(groups.map((group) => group._id.toString())),
  ]);
  const activeStudents = new Set(students);

  return groups
    .map((group) => {
      const id = group._id.toString();
      return {
        id,
        name: group.name,
        studentCount: (group.users ?? []).filter((user) =>
          activeStudents.has(String(user)),
        ).length,
        parcoursTitle: contexts.get(id)?.parcoursTitle ?? null,
        formationTitle: contexts.get(id)?.formationTitle ?? null,
      };
    })
    .filter((group) => group.studentCount > 0);
}
