import { prisma } from "../../utils/db.ts";
import { canDeleteTag, type TagActor } from "./tag-access.ts";

/**
 * Tags rattachés à aucune leçon, cours, formation, parcours ni ressource, parmi
 * ceux que l'utilisateur a le droit de supprimer.
 */
export default async function getUnusedTags(actor: TagActor) {
  const tags = await prisma.orm.public.Tag.select("id", "name", "createdBy")
    .include("lessons", (related) => related.select("id"))
    .include("courses", (related) => related.select("courseId"))
    .include("formations", (related) => related.select("formationId"))
    .include("parcours", (related) => related.select("parcoursId"))
    .include("resources", (related) => related.select("resourceId"))
    .orderBy((row) => row.name.asc())
    .all();

  return tags
    .filter(
      (tag) =>
        canDeleteTag(tag, actor) &&
        [
          tag.lessons,
          tag.courses,
          tag.formations,
          tag.parcours,
          tag.resources,
        ].every((uses) => uses.length === 0),
    )
    .map(({ id, name }) => ({ id, name }));
}
