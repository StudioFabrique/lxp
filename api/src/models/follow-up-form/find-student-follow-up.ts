import type { FollowUpSendDelay } from "../../config/follow-up-form.ts";
import { addSendDelay } from "../../helpers/follow-up-schedule.ts";
import { prisma } from "../../utils/db.ts";
import {
  findCompletionDates,
  isEnrolled,
} from "./follow-up-eligibility.ts";

/**
 * Formulaire de suivi ouvert à l'apprenant authentifié : il l'a reçu, ou il est
 * inscrit au parcours publié, l'a terminé et le délai d'envoi est écoulé.
 * L'affichage ne dépend ainsi pas du passage du worker. `null` sinon.
 */
export default async function findStudentFollowUp(
  userIdMdb: string,
  filter: { id: number } | { parcoursId: number },
) {
  const student = await prisma.orm.public.Student.where({ idMdb: userIdMdb })
    .select("id")
    .first();
  if (!student) return null;

  const form = await prisma.orm.public.FollowUpForm.where(filter)
    .select("id", "parcoursId", "sendDelay")
    .include("parcours", (parcours) =>
      parcours.select("title", "isPublished", "endDate"),
    )
    .include("questions", (questions) =>
      questions
        .select("id", "label", "type", "choices")
        .orderBy((row) => row.order.asc()),
    )
    .first();
  if (!form) return null;

  const invitation = await prisma.orm.public.FollowUpInvitation.where({
    formId: form.id,
    studentId: student.id,
  })
    .select("id", "answeredAt")
    .first();

  if (!invitation) {
    const parcours = form.parcours!;
    if (!parcours.isPublished) return null;
    if (!(await isEnrolled(form.parcoursId, userIdMdb))) return null;
    const completions = await findCompletionDates(
      form.parcoursId,
      parcours.endDate,
      [student.id],
    );
    const completedAt = completions.get(student.id);
    if (
      !completedAt ||
      addSendDelay(completedAt, form.sendDelay as FollowUpSendDelay) >
        new Date()
    ) {
      return null;
    }
  }

  return {
    formId: form.id,
    studentId: student.id,
    parcoursId: form.parcoursId,
    parcoursTitle: form.parcours!.title,
    answeredAt: invitation?.answeredAt ?? null,
    questions: form.questions,
  };
}
