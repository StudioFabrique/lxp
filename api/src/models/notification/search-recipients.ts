import { notificationLimits } from "../../config/notification.ts";
import { toDisplayName } from "../../helpers/notification-variables.ts";
import User from "../../utils/interfaces/db/user.ts";
import {
  recipientAccountsFilter,
  type RecipientAudience,
} from "./find-recipient-accounts.ts";
import {
  resolveNotificationPerimeter,
  type NotificationActor,
} from "./perimeter.ts";

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export default async function searchRecipients(
  actor: NotificationActor,
  audience: RecipientAudience,
  search: string,
) {
  const perimeter = await resolveNotificationPerimeter(actor);
  const allowedIds =
    perimeter &&
    (audience === "students" ? perimeter.studentIds : perimeter.teacherIds);
  const terms = search.split(/\s+/).filter(Boolean).map(escapeRegex);

  const users = await User.find({
    ...(await recipientAccountsFilter(audience, allowedIds)),
    ...(terms.length && {
      $and: terms.map((term) => ({
        $or: [
          { firstname: { $regex: term, $options: "i" } },
          { lastname: { $regex: term, $options: "i" } },
        ],
      })),
    }),
  })
    .select("firstname lastname")
    .sort({ lastname: 1, firstname: 1 })
    .limit(notificationLimits.searchResults);

  return users
    .filter((user) => user._id.toString() !== actor.userId)
    .map((user) => {
      const firstname = toDisplayName(user.firstname);
      const lastname = toDisplayName(user.lastname);
      return {
        id: user._id.toString(),
        firstname,
        lastname,
        name: `${firstname} ${lastname}`,
      };
    });
}
