import findStudentFollowUp from "./find-student-follow-up.ts";

/** Formulaire à proposer sur un parcours : `formId` nul tant qu'aucun n'est ouvert à l'apprenant. */
export default async function getParcoursStudentFollowUp(
  userIdMdb: string,
  parcoursId: number,
) {
  const followUp = await findStudentFollowUp(userIdMdb, { parcoursId });
  return {
    formId: followUp?.formId ?? null,
    answeredAt: followUp?.answeredAt ?? null,
  };
}
