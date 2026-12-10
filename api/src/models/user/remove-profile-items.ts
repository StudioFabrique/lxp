import type mongoose from "mongoose";
import User from "../../utils/interfaces/db/user.ts";

type ProfileItem = { _id?: unknown };

const keepRequested = (
  current: mongoose.Types.ObjectId[],
  requested: ProfileItem[],
) => {
  const ids = new Set(requested.map((item) => String(item._id)));
  return current.filter((id) => ids.has(String(id)));
};

/**
 * Centres d'intérêt et liens d'un compte modifié par une autre personne : elle
 * peut en retirer, jamais en ajouter ni en réécrire. Seul le titulaire les crée.
 */
export default async function removeProfileItems(
  userId: string,
  requested: { hobbies: ProfileItem[]; links: ProfileItem[] },
) {
  const user = await User.findById(userId).select("hobbies links");
  if (!user) return;

  await User.updateOne(
    { _id: userId },
    {
      hobbies: keepRequested(
        (user.hobbies ?? []) as mongoose.Types.ObjectId[],
        requested.hobbies,
      ),
      links: keepRequested(
        (user.links ?? []) as mongoose.Types.ObjectId[],
        requested.links,
      ),
    },
  );
}
