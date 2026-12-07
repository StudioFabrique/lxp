import { prisma } from "../../utils/db.ts";
import User from "../../utils/interfaces/db/user.ts";
import getFollowUpForm from "./get-follow-up-form.ts";

export type StoredFollowUpAnswer = {
  questionId: number;
  label: string;
  type: string;
  value: string;
};

/** Suivi des envois et réponses reçues, avec le nom des apprenants mais aucune autre donnée personnelle. */
export default async function getFollowUpResponses(formId: number) {
  const form = await getFollowUpForm(formId);
  const invitations = await prisma.orm.public.FollowUpInvitation.where({
    formId,
  })
    .select("id", "status", "answers", "answeredAt")
    .include("student", (student) => student.select("idMdb"))
    .orderBy((row) => row.id.asc())
    .all();
  const answered = invitations.filter((invitation) => invitation.answeredAt);
  const users = answered.length
    ? await User.find({
        _id: { $in: answered.map((row) => row.student!.idMdb) },
      }).select("firstname lastname")
    : [];
  const usersById = new Map(users.map((user) => [user.id as string, user]));

  return {
    parcours: form.parcours,
    sentCount: invitations.filter((row) => row.status === "sent").length,
    failedCount: invitations.filter((row) => row.status === "failed").length,
    responses: answered
      .map((row) => {
        const user = usersById.get(row.student!.idMdb);
        return {
          id: row.id,
          firstname: user?.firstname ?? "",
          lastname: user?.lastname ?? "",
          answeredAt: row.answeredAt!,
          answers: (row.answers ?? []) as unknown as StoredFollowUpAnswer[],
        };
      })
      .sort((first, second) =>
        second.answeredAt.localeCompare(first.answeredAt),
      ),
  };
}
