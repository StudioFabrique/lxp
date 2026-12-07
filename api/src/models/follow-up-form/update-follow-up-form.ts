import { prisma } from "../../utils/db.ts";
import type {
  FollowUpQuestionInput,
  FollowUpSendDelay,
} from "../../config/follow-up-form.ts";
import toQuestionRows from "./to-question-rows.ts";

/** Remplace les questions du formulaire ; son parcours n'est pas modifiable. Sans `sendDelay`, le délai est conservé. */
export default async function updateFollowUpForm(
  formId: number,
  questions: FollowUpQuestionInput[],
  sendDelay?: FollowUpSendDelay,
) {
  await prisma.transaction(async (tx) => {
    const form = await tx.orm.public.FollowUpForm.where({ id: formId })
      .select("id", "sendDelay")
      .first();
    if (!form) {
      throw { statusCode: 404, message: "Le formulaire de suivi n'existe pas." };
    }

    // Écrit même sans changement, pour actualiser `updatedAt`.
    await tx.orm.public.FollowUpForm.where({ id: formId }).update({
      sendDelay: sendDelay ?? form.sendDelay,
    });
    await tx.orm.public.FollowUpQuestion.where({ formId }).deleteAndCount();
    await tx.orm.public.FollowUpQuestion.createAndCount(
      toQuestionRows(formId, questions),
    );
  });
}
