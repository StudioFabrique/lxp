import { prisma } from "../../utils/db.ts";

/** Lecture commune : le formulaire, ses questions ordonnées, son parcours et sa formation. */
export default async function findFollowUpForms(
  filter: { id?: number; parcoursId?: number } = {},
) {
  const forms = await prisma.orm.public.FollowUpForm.where(filter)
    .select("id", "parcoursId", "sendDelay", "createdAt", "updatedAt")
    .include("questions", (questions) =>
      questions
        .select("id", "label", "type", "choices")
        .orderBy((row) => row.order.asc()),
    )
    .include("invitations", (invitations) =>
      invitations.where((row) => row.answeredAt.isNotNull()).select("id"),
    )
    .include("parcours", (parcours) =>
      parcours
        .select("id", "title", "endDate")
        .include("formation", (formation) => formation.select("id", "title")),
    )
    .orderBy((row) => row.id.desc())
    .all();

  return forms.map(({ parcours, invitations, ...form }) => ({
    ...form,
    responsesCount: invitations.length,
    parcours: {
      id: parcours!.id,
      title: parcours!.title,
      endDate: parcours!.endDate,
      formation: parcours!.formation!,
    },
  }));
}
