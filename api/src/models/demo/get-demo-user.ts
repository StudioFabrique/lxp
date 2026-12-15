import User from "../../utils/interfaces/db/user.ts";
import { env } from "../../config/env.ts";

/** `admin` : administrateur ; `teacher` : équipe pédagogique ; `student` : apprenant. */
export type DemoProfile = "admin" | "teacher" | "student";

const DEMO_EMAIL_BY_PROFILE = {
  admin: () => env.DEMO_ADMIN_EMAIL,
  teacher: () => env.DEMO_TEACHER_EMAIL,
  student: () => env.DEMO_STUDENT_EMAIL,
} as const satisfies Record<DemoProfile, () => string | undefined>;

export class DemoAccountError extends Error {}

/**
 * Compte emprunté par un visiteur de la démonstration.
 *
 * Les deux comptes sont ordinaires : ils portent les rôles habituels, avec
 * toutes leurs permissions, pour que l'interface s'affiche telle qu'un client
 * la verrait. Ce n'est pas leur ability qui interdit d'écrire, c'est le verrou
 * `demo-read-only`, monté devant `/v1`.
 */
export default async function getDemoUser(profile: DemoProfile) {
  const email = DEMO_EMAIL_BY_PROFILE[profile]();

  if (!email) {
    throw new DemoAccountError(
      `Aucun compte de démonstration configuré pour le profil « ${profile} »`,
    );
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select("_id isActive");

  if (!user?.isActive) {
    throw new DemoAccountError(
      "Le compte de démonstration est introuvable ou désactivé",
    );
  }

  return user._id.toString();
}
