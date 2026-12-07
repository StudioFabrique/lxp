import { prisma } from "../../utils/db.ts";

/** Les questions suivent par suppression en cascade. */
export default async function deleteFollowUpForm(formId: number) {
  const count = await prisma.orm.public.FollowUpForm.where({
    id: formId,
  }).deleteAndCount();
  if (count === 0) {
    throw { statusCode: 404, message: "Le formulaire de suivi n'existe pas." };
  }
}
