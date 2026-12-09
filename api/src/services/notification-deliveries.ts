import { and } from "@prisma/orm-postgres/orm-client";
import { mailerDisabled } from "../config/mailer-disabled.ts";
import type { NotificationAlignment } from "../config/notification.ts";
import { toDisplayName } from "../helpers/notification-variables.ts";
import { prisma } from "../utils/db.ts";
import User from "../utils/interfaces/db/user.ts";
import { logger } from "../utils/logs/logger.ts";
import { sendNotificationEmail } from "./mailer.ts";

const RETRY_DELAYS_MS = [60_000, 5 * 60_000, 30 * 60_000, 2 * 60 * 60_000];
// Court : un message spontané doit partir peu après sa saisie.
const SWEEP_INTERVAL_MS = 15_000;
const CLAIM_DURATION_MS = 5 * 60_000;
const BATCH_SIZE = 20;

/** Envoie les messages en attente. Renvoie le nombre de lignes examinées. */
export async function sendDueNotifications(now = new Date()) {
  // Envoi désactivé : les lignes restent en attente plutôt que d'être marquées comme envoyées.
  if (mailerDisabled) return 0;
  const due = await prisma.orm.public.NotificationDelivery.where((row) =>
    and(row.status.eq("pending"), row.nextAttemptAt.lte(now.toISOString())),
  )
    .select("id", "messageId", "userId", "attemptCount")
    .include("message", (message) =>
      message.select(
        "subject",
        "body",
        "bodyAlign",
        "senderName",
        "groupName",
        "parcoursTitle",
        "formationTitle",
      ),
    )
    .orderBy((row) => row.nextAttemptAt.asc())
    .limit(BATCH_SIZE)
    .all();

  for (const delivery of due) {
    // Réserve la ligne : une autre instance du worker ne l'enverra pas en parallèle.
    const claimed = await prisma.orm.public.NotificationDelivery.where((row) =>
      and(
        row.id.eq(delivery.id),
        row.status.eq("pending"),
        row.nextAttemptAt.lte(now.toISOString()),
      ),
    ).updateAndCount({
      nextAttemptAt: new Date(now.getTime() + CLAIM_DURATION_MS).toISOString(),
    });
    if (claimed === 0) continue;

    const update = prisma.orm.public.NotificationDelivery.where({
      id: delivery.id,
    });
    const user = await User.findById(delivery.userId).select(
      "email firstname lastname isActive",
    );
    if (!user?.isActive) {
      await update.update({
        status: "failed",
        lastError: "Compte désactivé ou supprimé",
      });
      continue;
    }

    const attemptCount = delivery.attemptCount + 1;
    const message = delivery.message!;
    try {
      await sendNotificationEmail({
        email: user.email,
        subject: message.subject,
        body: message.body,
        align: message.bodyAlign as NotificationAlignment,
        values: {
          prenom: toDisplayName(user.firstname),
          nom: toDisplayName(user.lastname),
          expediteur: message.senderName,
          groupe: message.groupName ?? undefined,
          parcours: message.parcoursTitle ?? undefined,
          formation: message.formationTitle ?? undefined,
        },
        messageId: `<notification-${delivery.messageId}-${delivery.userId}@andria-lxp>`,
      });
      await update.update({
        status: "sent",
        attemptCount,
        sentAt: new Date().toISOString(),
        lastError: null,
      });
    } catch (error) {
      logger.error("Envoi de la notification impossible", {
        deliveryId: delivery.id,
        error,
      });
      await update.update({
        status: attemptCount > RETRY_DELAYS_MS.length ? "failed" : "pending",
        attemptCount,
        lastError: error instanceof Error ? error.message : String(error),
        nextAttemptAt: new Date(
          Date.now() + (RETRY_DELAYS_MS[attemptCount - 1] ?? 0),
        ).toISOString(),
      });
    }
  }
  return due.length;
}

export function startNotificationMailWorker() {
  let stopped = false;
  let timeout: NodeJS.Timeout | undefined;
  let active: Promise<void> = Promise.resolve();
  const tick = async () => {
    if (stopped) return;
    let processed = 0;
    try {
      processed = await sendDueNotifications();
    } catch (error) {
      logger.error("Worker des notifications en échec", error);
    }
    // Un lot plein signale qu'il en reste : on enchaîne sans attendre.
    if (!stopped) {
      timeout = setTimeout(run, processed === BATCH_SIZE ? 0 : SWEEP_INTERVAL_MS);
    }
  };
  const run = () => {
    active = tick();
  };
  run();
  return async () => {
    stopped = true;
    if (timeout) clearTimeout(timeout);
    await active;
  };
}
