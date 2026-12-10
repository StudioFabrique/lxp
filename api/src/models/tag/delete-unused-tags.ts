import { prisma } from "../../utils/db.ts";
import getUnusedTags from "./get-unused-tags.ts";
import type { TagActor } from "./tag-access.ts";

/**
 * Seules les lignes de tags sont supprimées : si l'un d'eux vient d'être
 * rattaché à un contenu, la contrainte de la base refuse la suppression au lieu
 * d'emporter ce contenu.
 */
export default async function deleteUnusedTags(actor: TagActor) {
  const ids = (await getUnusedTags(actor)).map(({ id }) => id);
  if (ids.length === 0) return 0;

  await prisma.orm.public.Tag.where((row) => row.id.in(ids)).deleteAndCount();
  return ids.length;
}
