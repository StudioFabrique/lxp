import findStudentFollowUp from "./find-student-follow-up.ts";

export default async function getStudentFollowUpForm(
  userIdMdb: string,
  formId: number,
) {
  const followUp = await findStudentFollowUp(userIdMdb, { id: formId });
  // Même réponse pour un formulaire inexistant ou non ouvert à l'apprenant.
  if (!followUp) {
    throw { statusCode: 404, message: "Ce formulaire n'est pas disponible." };
  }
  const { studentId: _studentId, parcoursId: _parcoursId, ...form } = followUp;
  return form;
}
