import type { FollowUpSendDelay } from "../config/follow-up-form.ts";

const DAY_MS = 24 * 60 * 60_000;

/** Ajoute des mois calendaires sans déborder sur le mois suivant (31 janvier + 1 mois = fin février). */
function addMonths(date: Date, months: number) {
  const result = new Date(date);
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate();
  result.setUTCDate(Math.min(date.getUTCDate(), lastDay));
  return result;
}

export function addSendDelay(date: Date, delay: FollowUpSendDelay) {
  if (delay === "immediate") return new Date(date);
  const amount = Number(delay.slice(0, -1));
  return delay.endsWith("w")
    ? new Date(date.getTime() + amount * 7 * DAY_MS)
    : addMonths(date, amount);
}

/**
 * Date à laquelle un apprenant a terminé son parcours : le premier de
 * « toutes les leçons terminées » et « date de fin du parcours dépassée ».
 * La journée de fin est incluse dans le parcours. `null` s'il est en cours.
 */
export function parcoursCompletionDate({
  lessonIds,
  finishedLessons,
  endDate,
  now,
}: {
  /** Leçons publiées et visibles du parcours. */
  lessonIds: number[];
  /** Date de fin de lecture par leçon, pour cet apprenant. */
  finishedLessons: ReadonlyMap<number, Date>;
  endDate: Date | null;
  now: Date;
}) {
  const candidates: number[] = [];
  if (
    lessonIds.length > 0 &&
    lessonIds.every((id) => finishedLessons.has(id))
  ) {
    candidates.push(
      Math.max(...lessonIds.map((id) => finishedLessons.get(id)!.getTime())),
    );
  }
  if (endDate && endDate.getTime() + DAY_MS <= now.getTime()) {
    candidates.push(endDate.getTime() + DAY_MS);
  }
  return candidates.length ? new Date(Math.min(...candidates)) : null;
}
