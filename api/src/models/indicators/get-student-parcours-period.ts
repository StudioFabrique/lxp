import { prisma } from "../../utils/db.ts";
import User from "../../utils/interfaces/db/user.ts";

export type StudentParcoursPeriod = {
  startDate: string | null;
  endDate: string | null;
};

const toTime = (value: unknown): number | null => {
  if (value === null || value === undefined) return null;
  const time = new Date(value as string | Date).getTime();
  return Number.isNaN(time) ? null : time;
};

/**
 * Période couverte par les parcours d'un apprenant : début du parcours qui commence le plus tôt,
 * fin du parcours qui se termine le plus tard. Les parcours viennent des groupes de l'apprenant ;
 * une date absente est ignorée, et chaque borne vaut `null` si aucun parcours ne la renseigne.
 */
export async function getStudentParcoursPeriod(userId: string): Promise<StudentParcoursPeriod> {
  const user = await User.findById(userId, { group: 1 }).lean();
  const groupIds = (user?.group ?? []).map((group) => String(group));
  if (!groupIds.length) return { startDate: null, endDate: null };

  const groups = await prisma.orm.public.Group.where((row) => row.idMdb.in(groupIds))
    .include("parcours", (links) =>
      links.include("parcours", (parcours) => parcours.select("startDate", "endDate")),
    )
    .all();

  const parcours = groups.flatMap((group) => group.parcours.map((link) => link.parcours));
  const starts = parcours.map((item) => toTime(item?.startDate)).filter((time): time is number => time !== null);
  const ends = parcours.map((item) => toTime(item?.endDate)).filter((time): time is number => time !== null);

  return {
    startDate: starts.length ? new Date(Math.min(...starts)).toISOString() : null,
    endDate: ends.length ? new Date(Math.max(...ends)).toISOString() : null,
  };
}
