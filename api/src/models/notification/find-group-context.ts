import { prisma } from "../../utils/db.ts";

export type GroupContext = {
  parcoursId: number;
  parcoursTitle: string;
  formationTitle: string;
};

/** Parcours et formation de chaque groupe rattaché, indexés par identifiant Mongo. */
export default async function findGroupContexts(groupIds: string[]) {
  const groups = await prisma.orm.public.Group.where((row) =>
    row.idMdb.in(groupIds),
  )
    .select("idMdb")
    .include("parcours", (links) =>
      links
        .select("parcoursId")
        .include("parcours", (parcours) =>
          parcours
            .select("title")
            .include("formation", (formation) => formation.select("title")),
        ),
    )
    .all();

  const contexts = new Map<string, GroupContext>();
  for (const group of groups) {
    const link = group.parcours[0];
    if (!link?.parcours) continue;
    contexts.set(group.idMdb, {
      parcoursId: link.parcoursId,
      parcoursTitle: link.parcours.title,
      formationTitle: link.parcours.formation!.title,
    });
  }
  return contexts;
}
