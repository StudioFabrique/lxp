import { or } from "@prisma/orm-postgres/orm-client";
import visibleMessages from "./message-visibility.ts";
import {
  resolveNotificationPerimeter,
  type NotificationActor,
} from "./perimeter.ts";

export default async function findNotificationMessages(
  actor: NotificationActor,
  { page, limit, search }: { page: number; limit: number; search: string },
) {
  let query = visibleMessages(actor, await resolveNotificationPerimeter(actor));
  if (search) {
    const pattern = `%${search.replace(/[\\%_]/g, String.raw`\$&`)}%`;
    query = query.where((message) =>
      or(
        message.subject.ilike(pattern),
        message.senderName.ilike(pattern),
        message.groupName.ilike(pattern),
      ),
    );
  }

  const [{ total }, messages] = await Promise.all([
    query.aggregate((aggregate) => ({ total: aggregate.count() })),
    query
      .select(
        "id",
        "senderName",
        "audience",
        "subject",
        "groupName",
        "createdAt",
      )
      .include("deliveries", (deliveries) => deliveries.select("status"))
      .orderBy((message) => message.id.desc())
      .offset((page - 1) * limit)
      .limit(limit)
      .all(),
  ]);

  return {
    total,
    messages: messages.map(({ deliveries, ...message }) => ({
      ...message,
      recipientCount: deliveries.length,
      sentCount: deliveries.filter(({ status }) => status === "sent").length,
      failedCount: deliveries.filter(({ status }) => status === "failed").length,
    })),
  };
}
