import { and, or } from "@prisma/orm-postgres/orm-client";
import { prisma } from "../../utils/db.ts";
import type { NotificationActor, NotificationPerimeter } from "./perimeter.ts";

/**
 * Messages que l'appelant peut consulter. Les administrateurs voient tout. Un formateur
 * voit ses envois, les messages qu'il a reçus, ceux adressés à des apprenants de son
 * périmètre et ceux envoyés à un groupe de ses parcours. Un message adressé à des
 * formateurs reste ainsi réservé à son expéditeur, à ses destinataires et aux
 * administrateurs.
 */
export default function visibleMessages(
  actor: NotificationActor,
  perimeter: NotificationPerimeter,
) {
  const messages = prisma.orm.public.NotificationMessage;
  if (!perimeter) return messages;

  return messages.where((message) =>
    or(
      message.senderId.eq(actor.userId),
      message.deliveries.some((delivery) => delivery.userId.eq(actor.userId)),
      and(
        message.audience.eq("students"),
        message.deliveries.some((delivery) =>
          delivery.userId.in(perimeter.studentIds),
        ),
      ),
      and(
        message.audience.eq("group"),
        message.parcoursId.in(perimeter.parcoursIds),
      ),
    ),
  );
}
