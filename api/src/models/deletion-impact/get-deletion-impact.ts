import { prisma } from "../../utils/db.ts";

export const deletionImpactTypes = [
  "parcours",
  "module",
  "course",
  "lesson",
  "formation",
  "follow-up-form",
  "resource",
] as const;
export type DeletionImpactType = (typeof deletionImpactTypes)[number];

/** Nombre d'éléments concernés par une suppression, indexés par nature. */
export type DeletionImpact = Record<string, number>;

const notFound = () =>
  Object.assign(new Error("L'élément à supprimer n'existe pas."), {
    statusCode: 404,
  });

type Row = { id: number };
type ActivityRow = Row & { quizzes: Row[] };
type LessonRow = Row & { activities: ActivityRow[] };
type CourseRow = Row & {
  lessons: LessonRow[];
  quizzes: Row[];
  assignment: (Row & { submissions: Row[] }) | null;
};

function countLessons(lessons: LessonRow[]) {
  const activities = lessons.flatMap((lesson) => lesson.activities);
  return {
    lessons: lessons.length,
    activities: activities.length,
    quizIds: activities.flatMap((activity) =>
      activity.quizzes.map(({ id }) => id),
    ),
  };
}

function countCourses(courses: CourseRow[]) {
  const lessons = courses.flatMap((course) => course.lessons);
  const content = countLessons(lessons);
  const assignments = courses.flatMap((course) =>
    course.assignment ? [course.assignment] : [],
  );
  return {
    courses: courses.length,
    lessons: content.lessons,
    activities: content.activities,
    lessonIds: lessons.map(({ id }) => id),
    quizIds: [
      ...content.quizIds,
      ...courses.flatMap((course) => course.quizzes.map(({ id }) => id)),
    ],
    assignments: assignments.length,
    submissions: assignments.flatMap(({ submissions }) => submissions).length,
  };
}

/** Apprenants ayant ouvert au moins un des contenus. */
async function countLearners(
  moduleIds: number[],
  courseIds: number[],
  lessonIds: number[],
) {
  const reads = await Promise.all([
    moduleIds.length
      ? prisma.orm.public.ModuleRead.where((row) => row.moduleId.in(moduleIds))
          .select("studentId")
          .all()
      : [],
    courseIds.length
      ? prisma.orm.public.CourseRead.where((row) => row.courseId.in(courseIds))
          .select("studentId")
          .all()
      : [],
    lessonIds.length
      ? prisma.orm.public.LessonRead.where((row) => row.lessonId.in(lessonIds))
          .select("studentId")
          .all()
      : [],
  ]);
  return new Set(reads.flat().map(({ studentId }) => studentId)).size;
}

const loadCourses = (where: { moduleIds: number[] } | { courseId: number }) =>
  prisma.orm.public.Course.where((row) =>
    "courseId" in where
      ? row.id.eq(where.courseId)
      : row.moduleId.in(where.moduleIds),
  )
    .select("id")
    .include("quizzes", (quizzes) => quizzes.select("id"))
    .include("assignment", (assignment) =>
      assignment
        .select("id")
        .include("submissions", (submissions) => submissions.select("id")),
    )
    .include("lessons", (lessons) =>
      lessons
        .select("id")
        .include("activities", (activities) =>
          activities
            .select("id")
            .include("quizzes", (quizzes) => quizzes.select("id")),
        ),
    )
    .all();

async function parcoursImpact(id: number): Promise<DeletionImpact> {
  const parcours = await prisma.orm.public.Parcours.where({ id })
    .select("id")
    .include("modules", (modules) => modules.select("id"))
    .include("groups")
    .include("contacts")
    .include("followUpForms", (forms) =>
      forms.include("invitations", (invitations) =>
        invitations.select("answeredAt"),
      ),
    )
    .first();
  if (!parcours) throw notFound();

  const moduleIds = parcours.modules.map((module) => module.id);
  const courses = moduleIds.length ? await loadCourses({ moduleIds }) : [];
  const content = countCourses(courses as CourseRow[]);
  return {
    modules: moduleIds.length,
    courses: content.courses,
    lessons: content.lessons,
    activities: content.activities,
    learners: await countLearners(
      moduleIds,
      courses.map((course) => course.id),
      content.lessonIds,
    ),
    followUpForms: parcours.followUpForms.length,
    responses: parcours.followUpForms
      .flatMap((form) => form.invitations)
      .filter((invitation) => invitation.answeredAt).length,
    groups: parcours.groups.length,
    contacts: parcours.contacts.length,
  };
}

async function moduleImpact(id: number): Promise<DeletionImpact> {
  const module = await prisma.orm.public.Module.where({ id })
    .select("id")
    .include("quizzes", (quizzes) => quizzes.select("id"))
    .first();
  if (!module) throw notFound();

  const courses = await loadCourses({ moduleIds: [id] });
  const content = countCourses(courses as CourseRow[]);
  return {
    courses: content.courses,
    lessons: content.lessons,
    activities: content.activities,
    quizzes: new Set([
      ...content.quizIds,
      ...module.quizzes.map((quiz) => quiz.id),
    ]).size,
    assignments: content.assignments,
    learners: await countLearners(
      [id],
      courses.map((course) => course.id),
      content.lessonIds,
    ),
  };
}

async function courseImpact(id: number): Promise<DeletionImpact> {
  const courses = await loadCourses({ courseId: id });
  if (courses.length === 0) throw notFound();

  const content = countCourses(courses as CourseRow[]);
  return {
    lessons: content.lessons,
    activities: content.activities,
    quizzes: new Set(content.quizIds).size,
    assignments: content.assignments,
    submissions: content.submissions,
    learners: await countLearners([], [id], content.lessonIds),
  };
}

async function lessonImpact(id: number): Promise<DeletionImpact> {
  const lesson = await prisma.orm.public.Lesson.where({ id })
    .select("id")
    .include("activities", (activities) =>
      activities
        .select("id")
        .include("quizzes", (quizzes) => quizzes.select("id")),
    )
    .include("lessonRating", (ratings) => ratings.select("id"))
    .first();
  if (!lesson) throw notFound();

  const content = countLessons([lesson as unknown as LessonRow]);
  return {
    activities: content.activities,
    quizzes: new Set(content.quizIds).size,
    learners: await countLearners([], [], [id]),
    ratings: lesson.lessonRating.length,
  };
}

async function formationImpact(id: number): Promise<DeletionImpact> {
  const formation = await prisma.orm.public.Formation.where({ id })
    .select("id")
    .include("tags")
    .include("parcours", (parcours) => parcours.select("id"))
    .first();
  if (!formation) throw notFound();
  return {
    tags: formation.tags.length,
    parcours: formation.parcours.length,
  };
}

async function followUpFormImpact(id: number): Promise<DeletionImpact> {
  const form = await prisma.orm.public.FollowUpForm.where({ id })
    .include("questions", (questions) => questions.select("id"))
    .include("invitations", (invitations) => invitations.select("answeredAt"))
    .first();
  if (!form) throw notFound();
  return {
    questions: form.questions.length,
    responses: form.invitations.filter((invitation) => invitation.answeredAt)
      .length,
  };
}

async function resourceImpact(id: number): Promise<DeletionImpact> {
  const resource = await prisma.orm.public.Resource.where({ id })
    .select("id")
    .include("bonusActivities", (activities) => activities.select("id"))
    .first();
  if (!resource) throw notFound();
  return { activities: resource.bonusActivities.length };
}

const impactByType: Record<
  DeletionImpactType,
  (id: number) => Promise<DeletionImpact>
> = {
  parcours: parcoursImpact,
  module: moduleImpact,
  course: courseImpact,
  lesson: lessonImpact,
  formation: formationImpact,
  "follow-up-form": followUpFormImpact,
  resource: resourceImpact,
};

export default function getDeletionImpact(type: DeletionImpactType, id: number) {
  return impactByType[type](id);
}
