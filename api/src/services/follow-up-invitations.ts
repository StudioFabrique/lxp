import { and } from "@prisma/orm-postgres/orm-client";
import type { FollowUpSendDelay } from "../config/follow-up-form.ts";
import { mailerDisabled } from "../config/mailer-disabled.ts";
import { addSendDelay } from "../helpers/follow-up-schedule.ts";
import {
  findCompletionDates,
  findEnrolledStudents,
} from "../models/follow-up-form/follow-up-eligibility.ts";
import { prisma } from "../utils/db.ts";
import User from "../utils/interfaces/db/user.ts";
import { logger } from "../utils/logs/logger.ts";
import { sendFollowUpFormEmail } from "./mailer.ts";

const RETRY_DELAYS_MS = [60_000, 5 * 60_000, 30 * 60_000, 2 * 60 * 60_000];
const SWEEP_INTERVAL_MS = 5 * 60_000;
const BATCH_SIZE = 20;

/**
 * Met en file les apprenants dont l'envoi est dû, y compris ceux qui avaient
 * terminé avant la création du formulaire. Une ligne n'est créée qu'à échéance :
 * un changement de délai s'applique donc à tous les envois à venir.
 */
export async function reconcileFollowUpInvitations(now = new Date()) {
  const forms = await prisma.orm.public.FollowUpForm.where((form) =>
    form.parcours.some((parcours) => parcours.isPublished.eq(true)),
  )
    .select("id", "parcoursId", "sendDelay")
    .include("parcours", (parcours) => parcours.select("endDate"))
    .all();

  for (const form of forms) {
    const invited = await prisma.orm.public.FollowUpInvitation.where({
      formId: form.id,
    })
      .select("studentId")
      .all();
    const invitedIds = new Set(invited.map((row) => row.studentId));
    const students = (await findEnrolledStudents(form.parcoursId)).filter(
      (student) => !invitedIds.has(student.id),
    );
    const completions = await findCompletionDates(
      form.parcoursId,
      form.parcours!.endDate,
      students.map((student) => student.id),
      now,
    );

    for (const student of students) {
      const completedAt = completions.get(student.id);
      if (
        !completedAt ||
        addSendDelay(completedAt, form.sendDelay as FollowUpSendDelay) > now
      ) {
        continue;
      }
      await prisma.orm.public.FollowUpInvitation.where((row) =>
        and(row.formId.eq(form.id), row.studentId.eq(student.id)),
      ).upsert({
        create: {
          formId: form.id,
          studentId: student.id,
          nextAttemptAt: now.toISOString(),
        },
        update: {},
        conflictOn: { formId: form.id, studentId: student.id },
      });
    }
  }
}

export async function sendDueFollowUpInvitations(now = new Date()) {
  // Envoi désactivé : les lignes restent en attente plutôt que d'être marquées comme envoyées.
  if (mailerDisabled) return;
  const due = await prisma.orm.public.FollowUpInvitation.where((row) =>
    and(
      row.status.eq("pending"),
      row.answeredAt.isNull(),
      row.nextAttemptAt.lte(now.toISOString()),
    ),
  )
    .select("id", "formId", "studentId", "attemptCount")
    .include("student", (student) => student.select("idMdb"))
    .include("form", (form) =>
      form
        .select("parcoursId")
        .include("parcours", (parcours) =>
          parcours.select("title", "isPublished"),
        ),
    )
    .orderBy((row) => row.nextAttemptAt.asc())
    .limit(BATCH_SIZE)
    .all();

  for (const invitation of due) {
    // Réserve la ligne : une autre instance du worker ne l'enverra pas en parallèle.
    const claimed = await prisma.orm.public.FollowUpInvitation.where((row) =>
      and(
        row.id.eq(invitation.id),
        row.status.eq("pending"),
        row.nextAttemptAt.lte(now.toISOString()),
      ),
    ).updateAndCount({
      nextAttemptAt: new Date(now.getTime() + SWEEP_INTERVAL_MS).toISOString(),
    });
    if (claimed === 0) continue;

    // Compte désactivé ou parcours dépublié entre-temps : report, sans consommer de tentative.
    const user = await User.findById(invitation.student!.idMdb).select(
      "email firstname isActive",
    );
    if (!user?.isActive || !invitation.form!.parcours!.isPublished) continue;

    const attemptCount = invitation.attemptCount + 1;
    const update = prisma.orm.public.FollowUpInvitation.where({
      id: invitation.id,
    });
    try {
      await sendFollowUpFormEmail({
        email: user.email,
        firstname: user.firstname,
        parcours: invitation.form!.parcours!.title,
        formId: invitation.formId,
        messageId: `<follow-up-${invitation.formId}-${invitation.studentId}@andria-lxp>`,
      });
      await update.update({
        status: "sent",
        attemptCount,
        lastAttemptAt: new Date().toISOString(),
        sentAt: new Date().toISOString(),
        lastError: null,
      });
    } catch (error) {
      logger.error("Envoi du formulaire de suivi impossible", {
        invitationId: invitation.id,
        error,
      });
      await update.update({
        status: attemptCount > RETRY_DELAYS_MS.length ? "failed" : "pending",
        attemptCount,
        lastAttemptAt: new Date().toISOString(),
        lastError: error instanceof Error ? error.message : String(error),
        nextAttemptAt: new Date(
          Date.now() + (RETRY_DELAYS_MS[attemptCount - 1] ?? 0),
        ).toISOString(),
      });
    }
  }
}

export function startFollowUpMailWorker() {
  let stopped = false;
  let timeout: NodeJS.Timeout | undefined;
  let active: Promise<void> = Promise.resolve();
  const tick = async () => {
    if (stopped) return;
    try {
      await reconcileFollowUpInvitations();
      await sendDueFollowUpInvitations();
    } catch (error) {
      logger.error("Worker des formulaires de suivi en échec", error);
    }
    if (!stopped) timeout = setTimeout(run, SWEEP_INTERVAL_MS);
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
