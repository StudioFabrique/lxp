import { prisma } from "../../utils/db.ts";
import { imageToDataUrl } from "../../utils/images/image-source.ts";
import Group from "../../utils/interfaces/db/group.ts";
import findStudentFollowUp from "./find-student-follow-up.ts";

/** Formulaires déjà reçus, et ceux des parcours auxquels l'apprenant est inscrit. */
async function candidateFormIds(userIdMdb: string) {
  const student = await prisma.orm.public.Student.where({ idMdb: userIdMdb })
    .select("id")
    .first();
  if (!student) return [];
  const received = await prisma.orm.public.FollowUpInvitation.where({
    studentId: student.id,
  })
    .select("formId")
    .all();
  const groups = await Group.find({ users: userIdMdb }).select("_id");
  const groupIds = groups.map((group) => group.id as string);
  const enrolled = groupIds.length
    ? await prisma.orm.public.FollowUpForm.where((form) =>
        form.parcours.some((parcours) =>
          parcours.groups.some((link) =>
            link.group.some((group) => group.idMdb.in(groupIds)),
          ),
        ),
      )
        .select("id")
        .all()
    : [];
  return [
    ...new Set([
      ...received.map((row) => row.formId),
      ...enrolled.map((form) => form.id),
    ]),
  ];
}

/** Formulaires ouverts à l'apprenant et sans réponse, avec de quoi illustrer leur parcours. */
export default async function getPendingFollowUpForms(userIdMdb: string) {
  const pending = [];
  for (const formId of await candidateFormIds(userIdMdb)) {
    const followUp = await findStudentFollowUp(userIdMdb, { id: formId });
    if (!followUp || followUp.answeredAt) continue;
    const parcours = await prisma.orm.public.Parcours.where({
      id: followUp.parcoursId,
    })
      .select("image", "thumb")
      .include("formation", (formation) => formation.select("title"))
      .first();
    pending.push({
      formId,
      parcoursId: followUp.parcoursId,
      parcoursTitle: followUp.parcoursTitle,
      formationTitle: parcours!.formation!.title,
      image: imageToDataUrl(parcours!.image ?? parcours!.thumb),
    });
  }
  return pending;
}
