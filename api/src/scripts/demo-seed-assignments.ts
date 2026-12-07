import { prisma } from "../utils/db.ts";
import {
  DEMO_ASSIGNMENTS,
  DEMO_FEEDBACK,
  DEMO_MAX_SCORE,
  submissionDay,
} from "./demo-assignment-scenarios.ts";
import {
  DEMO_PROFILES,
  type DemoProfileName,
} from "./demo-indicator-profiles.ts";

const MS_PER_DAY = 24 * 3600 * 1000;

export type AssignmentLearner = {
  studentId: number;
  profile: DemoProfileName;
};

/** Cours publiés du parcours pouvant porter les devoirs de la démonstration. */
async function findAssignmentCourses(parcoursId: number) {
  const modules = await prisma.orm.public.Module.where({ parcoursId })
    .select("id")
    .include("courses", (courses) =>
      courses
        .select("id", "isPublished", "visibility")
        .include("assignment", (assignment) =>
          assignment.select("id", "instructions"),
        ),
    )
    .all();
  const own = new Set(DEMO_ASSIGNMENTS.map((item) => item.instructions));

  return (
    modules
      .flatMap((module) => module.courses)
      .filter((course) => course.isPublished && course.visibility)
      // Un devoir saisi dans le dump n'est jamais écrasé.
      .filter(
        (course) =>
          !course.assignment || own.has(course.assignment.instructions),
      )
      .sort((a, b) => a.id - b.id)
  );
}

/** Crée ou remet à jour les devoirs d'un parcours et leurs remises. */
export default async function seedDemoAssignments(
  parcoursId: number,
  learners: AssignmentLearner[],
  teacherId: string,
  now: Date,
) {
  const courses = await findAssignmentCourses(parcoursId);

  for (const [index, scenario] of DEMO_ASSIGNMENTS.entries()) {
    // Retrouve le devoir d'un passage précédent avant d'en choisir un libre.
    const course =
      courses.find(
        (item) => item.assignment?.instructions === scenario.instructions,
      ) ?? courses.filter((item) => !item.assignment)[index];
    if (!course) continue;

    const data = {
      dueAt: new Date(
        now.getTime() - scenario.dueDaysAgo * MS_PER_DAY,
      ).toISOString(),
      maxScore: DEMO_MAX_SCORE,
      instructions: scenario.instructions,
    };
    let assignmentId = course.assignment?.id;
    if (assignmentId) {
      await prisma.orm.public.CourseAssignment.where({
        id: assignmentId,
      }).update(data);
    } else {
      const created = await prisma.orm.public.CourseAssignment.create({
        ...data,
        courseId: course.id,
      });
      assignmentId = created.id;
    }

    await prisma.orm.public.AssignmentSubmission.where({
      assignmentId,
    }).deleteAndCount();

    for (const learner of learners) {
      const day = submissionDay(
        scenario,
        DEMO_PROFILES[learner.profile].connectionDaysAgo,
      );
      if (day === null) continue;

      const submittedAt = new Date(now.getTime() - day * MS_PER_DAY);
      const ratio = scenario.grades[learner.profile];
      const graded = ratio !== undefined;
      await prisma.orm.public.AssignmentSubmission.create({
        assignmentId,
        studentId: learner.studentId,
        text: "Travail de démonstration remis par l'apprenant.",
        submittedAt: submittedAt.toISOString(),
        grade: graded ? Math.round(ratio * DEMO_MAX_SCORE) : null,
        feedback: graded
          ? DEMO_FEEDBACK[ratio >= 0.4 ? "passed" : "failed"]
          : null,
        gradedAt: graded
          ? new Date(
              Math.min(now.getTime(), submittedAt.getTime() + MS_PER_DAY),
            ).toISOString()
          : null,
        gradedBy: graded ? teacherId : null,
      });
    }
  }
}
