import { prisma } from "../../utils/db.ts";
import Group from "../../utils/interfaces/db/group.ts";
import User from "../../utils/interfaces/db/user.ts";
import type { DeletionImpact } from "./get-deletion-impact.ts";

/** Ce qu'emporte la suppression d'un compte (voir `delete-user.ts`). */
export default async function getUserDeletionImpact(
  userId: string,
): Promise<DeletionImpact> {
  if (!(await User.exists({ _id: userId }))) {
    throw Object.assign(new Error("L'utilisateur n'existe pas."), {
      statusCode: 404,
    });
  }

  const [student, groups] = await Promise.all([
    prisma.orm.public.Student.where({ idMdb: userId })
      .include("lessonsRead", (reads) => reads.select("id"))
      .include("quizAttempts", (attempts) => attempts.select("id"))
      .include("assignmentSubmissions", (submissions) =>
        submissions.select("id"),
      )
      .include("followUpInvitations", (invitations) =>
        invitations.select("answeredAt"),
      )
      .first(),
    Group.countDocuments({ users: userId }),
  ]);

  return {
    groups,
    lessonsRead: student?.lessonsRead.length ?? 0,
    quizAttempts: student?.quizAttempts.length ?? 0,
    submissions: student?.assignmentSubmissions.length ?? 0,
    responses:
      student?.followUpInvitations.filter((invitation) => invitation.answeredAt)
        .length ?? 0,
  };
}
