export const publishedDatesLocked =
  "Les dates d'un parcours publié ne peuvent plus être modifiées.";

const time = (date: string | Date | null) =>
  date === null ? null : new Date(date).getTime();

/** Refuse tout changement de dates d'un parcours publié ; renvoyer les mêmes dates reste permis. */
export function assertParcoursDatesEditable(
  parcours: {
    isPublished: boolean;
    startDate: string | null;
    endDate: string | null;
  },
  next: { startDate: string | Date | null; endDate: string | Date | null },
) {
  if (
    parcours.isPublished &&
    (time(parcours.startDate) !== time(next.startDate) ||
      time(parcours.endDate) !== time(next.endDate))
  ) {
    throw { statusCode: 409, status: 409, message: publishedDatesLocked };
  }
}
