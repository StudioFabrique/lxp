import { Types } from "mongoose";
import Role from "../../utils/interfaces/db/role.ts";
import User from "../../utils/interfaces/db/user.ts";

export type RecipientAudience = "students" | "teachers";

const audienceRank: Record<RecipientAudience, number> = {
  students: 3,
  teachers: 2,
};

/**
 * Comptes actifs du rang visé.
 * @param allowedIds - `null` pour ne pas restreindre au périmètre
 */
export async function recipientAccountsFilter(
  audience: RecipientAudience,
  allowedIds: string[] | null,
) {
  const roles = await Role.find({ rank: audienceRank[audience] }).select("_id");
  return {
    isActive: true,
    roles: { $in: roles.map((role) => role._id) },
    ...(allowedIds && {
      _id: { $in: allowedIds.map((id) => new Types.ObjectId(id)) },
    }),
  };
}

export async function findRecipientIds(
  audience: RecipientAudience,
  allowedIds: string[] | null,
) {
  const users = await User.find(
    await recipientAccountsFilter(audience, allowedIds),
  ).select("_id");
  return users.map((user) => user._id.toString());
}
