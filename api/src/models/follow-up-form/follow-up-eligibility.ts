import { and } from "@prisma/orm-postgres/orm-client";
import { parcoursCompletionDate } from "../../helpers/follow-up-schedule.ts";
import { prisma } from "../../utils/db.ts";
import Group from "../../utils/interfaces/db/group.ts";
import User from "../../utils/interfaces/db/user.ts";

async function parcoursGroupIds(parcoursId: number) {
  const links = await prisma.orm.public.GroupsOnParcours.where({ parcoursId })
    .select("groupId")
    .include("group", (group) => group.select("idMdb"))
    .all();
  return links.map((link) => link.group!.idMdb);
}

/** Apprenants actifs inscrits au parcours par l'un de ses groupes. */
export async function findEnrolledStudents(parcoursId: number) {
  const groupIds = await parcoursGroupIds(parcoursId);
  if (groupIds.length === 0) return [];
  const groups = await Group.find({ _id: { $in: groupIds } }).select("users");
  const userIds = [
    ...new Set(groups.flatMap((group) => (group.users ?? []).map(String))),
  ];
  if (userIds.length === 0) return [];
  const activeUsers = await User.find({
    _id: { $in: userIds },
    isActive: true,
  }).select("_id");
  const activeIds = activeUsers.map((user) => user.id as string);
  if (activeIds.length === 0) return [];
  return prisma.orm.public.Student.where((row) => row.idMdb.in(activeIds))
    .select("id", "idMdb")
    .all();
}

export async function isEnrolled(parcoursId: number, userIdMdb: string) {
  const groupIds = await parcoursGroupIds(parcoursId);
  if (groupIds.length === 0) return false;
  return Boolean(
    await Group.exists({ _id: { $in: groupIds }, users: userIdMdb }),
  );
}

/** Leçons publiées et visibles : celles qu'un apprenant peut terminer. */
async function parcoursLessonIds(parcoursId: number) {
  const lessons = await prisma.orm.public.Lesson.where((lesson) =>
    and(
      lesson.visibility.eq(true),
      lesson.course.some((course) =>
        and(
          course.isPublished.eq(true),
          course.visibility.eq(true),
          course.module.some((module) => module.parcoursId.eq(parcoursId)),
        ),
      ),
    ),
  )
    .select("id")
    .all();
  return lessons.map((lesson) => lesson.id);
}

/** Date de fin de parcours de chaque apprenant qui l'a terminé. */
export async function findCompletionDates(
  parcoursId: number,
  endDate: string | null,
  studentIds: number[],
  now = new Date(),
) {
  const result = new Map<number, Date>();
  if (studentIds.length === 0) return result;
  const lessonIds = await parcoursLessonIds(parcoursId);
  const reads = lessonIds.length
    ? await prisma.orm.public.LessonRead.where((read) =>
        and(
          read.studentId.in(studentIds),
          read.lessonId.in(lessonIds),
          read.finishedAt.isNotNull(),
        ),
      )
        .select("studentId", "lessonId", "finishedAt")
        .all()
    : [];
  const finished = new Map<number, Map<number, Date>>();
  for (const read of reads) {
    const lessons = finished.get(read.studentId) ?? new Map<number, Date>();
    lessons.set(read.lessonId, new Date(read.finishedAt!));
    finished.set(read.studentId, lessons);
  }
  for (const studentId of studentIds) {
    const completedAt = parcoursCompletionDate({
      lessonIds,
      finishedLessons: finished.get(studentId) ?? new Map(),
      endDate: endDate ? new Date(endDate) : null,
      now,
    });
    if (completedAt) result.set(studentId, completedAt);
  }
  return result;
}
