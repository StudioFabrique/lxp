import { prisma } from "../../utils/db.ts";
import findFollowUpForms from "./find-follow-up-forms.ts";

/** Parcours demandé et son formulaire de suivi, `null` tant qu'il n'a pas été créé. */
export default async function getParcoursFollowUpForm(parcoursId: number) {
  const parcours = await prisma.orm.public.Parcours.where({ id: parcoursId })
    .select("id", "title", "endDate", "isPublished")
    .include("formation", (formation) => formation.select("id", "title"))
    .first();
  if (!parcours) {
    throw { statusCode: 404, message: "Le parcours n'existe pas." };
  }

  const [form] = await findFollowUpForms({ parcoursId });
  return {
    isPublished: parcours.isPublished,
    parcours: {
      id: parcours.id,
      title: parcours.title,
      endDate: parcours.endDate,
      formation: parcours.formation!,
    },
    form: form ?? null,
  };
}
