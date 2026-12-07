import { prisma } from "../../utils/db.ts";
import type {
  FollowUpQuestionInput,
  FollowUpSendDelay,
} from "../../config/follow-up-form.ts";
import toQuestionRows from "./to-question-rows.ts";

const alreadyExists = {
  statusCode: 409,
  message: "Un formulaire de suivi existe déjà pour ce parcours.",
};

const hasForm = async (parcoursId: number) =>
  Boolean(
    await prisma.orm.public.FollowUpForm.where({ parcoursId })
      .select("id")
      .first(),
  );

export default async function createFollowUpForm(
  parcoursId: number,
  questions: FollowUpQuestionInput[],
  sendDelay: FollowUpSendDelay = "immediate",
) {
  const parcours = await prisma.orm.public.Parcours.where({ id: parcoursId })
    .select("id", "isPublished")
    .first();
  if (!parcours) {
    throw { statusCode: 404, message: "Le parcours n'existe pas." };
  }
  if (!parcours.isPublished) {
    throw {
      statusCode: 409,
      message: "Publiez le parcours avant de créer son formulaire de suivi.",
    };
  }
  if (await hasForm(parcoursId)) throw alreadyExists;

  try {
    return await prisma.transaction(async (tx) => {
      const form = await tx.orm.public.FollowUpForm.create({
        parcoursId,
        sendDelay,
      });
      await tx.orm.public.FollowUpQuestion.createAndCount(
        toQuestionRows(form.id, questions),
      );
      return form.id;
    });
  } catch (error) {
    // Deux créations simultanées : la contrainte d'unicité rejette la seconde.
    if (await hasForm(parcoursId)) throw alreadyExists;
    throw error;
  }
}
