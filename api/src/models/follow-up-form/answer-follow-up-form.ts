import { and } from "@prisma/orm-postgres/orm-client";
import {
  followUpLimits,
  type FollowUpAnswerInput,
} from "../../config/follow-up-form.ts";
import { prisma } from "../../utils/db.ts";
import findStudentFollowUp from "./find-student-follow-up.ts";

type Question = {
  id: number;
  label: string;
  type: string;
  choices: readonly string[];
};

function isValidAnswer(question: Question, value: string) {
  if (question.type === "choice") return question.choices.includes(value);
  if (question.type === "scale") {
    const note = Number(value);
    return (
      /^\d+$/.test(value) &&
      note >= followUpLimits.scaleMin &&
      note <= followUpLimits.scaleMax
    );
  }
  return value.length > 0 && value.length <= followUpLimits.answer;
}

/** Enregistre une réponse par question, une seule fois par apprenant. */
export default async function answerFollowUpForm(
  userIdMdb: string,
  formId: number,
  answers: FollowUpAnswerInput[],
) {
  const followUp = await findStudentFollowUp(userIdMdb, { id: formId });
  if (!followUp) {
    throw { statusCode: 404, message: "Ce formulaire n'est pas disponible." };
  }
  const alreadyAnswered = {
    statusCode: 409,
    message: "Vous avez déjà répondu à ce formulaire.",
  };
  if (followUp.answeredAt) throw alreadyAnswered;

  const values = new Map(
    answers.map(({ questionId, value }) => [questionId, value.trim()]),
  );
  const { questions, studentId } = followUp;
  if (
    answers.length !== questions.length ||
    !questions.every(
      (question) =>
        values.has(question.id) &&
        isValidAnswer(question, values.get(question.id)!),
    )
  ) {
    throw {
      statusCode: 400,
      message:
        "Les réponses ne correspondent pas au formulaire. Rechargez la page puis répondez à toutes les questions.",
    };
  }

  // Réponse donnée avant l'envoi du mail : la ligne est créée ici, et une ligne répondue n'est jamais envoyée.
  await prisma.orm.public.FollowUpInvitation.where((row) =>
    and(row.formId.eq(formId), row.studentId.eq(studentId)),
  ).upsert({
    create: { formId, studentId },
    update: {},
    conflictOn: { formId, studentId },
  });
  const count = await prisma.orm.public.FollowUpInvitation.where((row) =>
    and(
      row.formId.eq(formId),
      row.studentId.eq(studentId),
      row.answeredAt.isNull(),
    ),
  ).updateAndCount({
    answeredAt: new Date().toISOString(),
    answers: questions.map(({ id, label, type }) => ({
      questionId: id,
      label,
      type,
      value: values.get(id)!,
    })),
  });
  if (count === 0) throw alreadyAnswered;
}
