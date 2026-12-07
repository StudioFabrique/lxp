import bcrypt from "bcrypt";
import { randomUUID } from "node:crypto";
import { and } from "@prisma/orm-postgres/orm-client";
import { ANALYSIS_FEATURE_VERSION } from "../config/indicator-analysis.ts";
import getAllIndicators from "../models/indicators/get-all-indicators.ts";
import getAssessmentsSummary from "../models/indicators/get-assessments-summary.ts";
import resolveIndicatorContext from "../models/indicators/indicator-context.ts";
import toModelIndicators, {
  MODEL_INDICATOR_KEYS,
} from "../models/indicators/model-features.ts";
import { DropoutPrediction, DropoutWeek } from "../services/dropout-analysis.ts";
import { weekKey } from "../services/dropout-analysis-logic.ts";
import { prisma } from "../utils/db.ts";
import ConnectionInfos from "../utils/interfaces/db/connection-infos.ts";
import Group from "../utils/interfaces/db/group.ts";
import {
  IndicatorAnalysis,
  IndicatorAnalysisFeedback,
} from "../utils/interfaces/db/indicator-analysis.ts";
import PromptStats from "../utils/interfaces/db/prompt-stats.ts";
import Role from "../utils/interfaces/db/role.ts";
import StudentFeedback from "../utils/interfaces/db/student-feedback.ts";
import User from "../utils/interfaces/db/user.ts";
import {
  DEMO_PROFILES,
  earlierIndicators,
  firedRules,
  predictedOutcome,
  type DemoProfile,
  type DemoProfileName,
} from "./demo-indicator-profiles.ts";
import seedDemoAssignments from "./demo-seed-assignments.ts";

/**
 * Données fictives des indicateurs et alertes de décrochage.
 *
 * La démonstration n'a ni service IA ni activité réelle : sans ce jeu, la fiche
 * apprenant et l'analyse de groupe restent vides. Il est rejoué après chaque
 * restauration du dump et remplace ses propres données, certaines collections
 * Mongo n'étant pas vidées par la restauration.
 */

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;

/** Identifiants fixes : un nouveau passage retrouve les mêmes apprenants. */
const FICTITIOUS_LEARNERS = [
  { id: "de0000000000000000000001", firstname: "Léa", lastname: "Exemple", profile: "engaged" },
  { id: "de0000000000000000000002", firstname: "Hugo", lastname: "Fictif", profile: "watch" },
  { id: "de0000000000000000000003", firstname: "Inès", lastname: "Factice", profile: "failing" },
  { id: "de0000000000000000000004", firstname: "Nathan", lastname: "Modèle", profile: "engaged" },
  { id: "de0000000000000000000005", firstname: "Chloé", lastname: "Test", profile: "watch" },
  { id: "de0000000000000000000006", firstname: "Yanis", lastname: "Essai", profile: "disengaged" },
] as const satisfies readonly {
  id: string;
  firstname: string;
  lastname: string;
  profile: DemoProfileName;
}[];

type DemoGroup = {
  groupId: string;
  name: string;
  parcoursId: number;
  teacherIds: string[];
};

type Learner = { userId: string; profile: DemoProfileName; fictitious: boolean };

const ago = (now: Date, days: number) =>
  new Date(now.getTime() - days * MS_PER_DAY - MS_PER_HOUR);

async function findDemoGroups(): Promise<DemoGroup[]> {
  const parcours = await prisma.orm.public.Parcours.where((row) =>
    row.isPublished.eq(true),
  )
    .select("id")
    .include("contacts", (contacts) =>
      contacts.include("contact", (contact) => contact.select("idMdb")),
    )
    .include("groups", (groups) =>
      groups.include("group", (group) => group.select("idMdb")),
    )
    .orderBy((row) => row.id.asc())
    .all();

  const links = parcours.flatMap((item) =>
    item.groups.map((link) => ({
      groupId: link.group!.idMdb,
      parcoursId: item.id,
      teacherIds: item.contacts.map((contact) => contact.contact!.idMdb),
    })),
  );
  const groups = await Group.find({ _id: { $in: links.map((l) => l.groupId) } })
    .select("name")
    .lean();
  const names = new Map(groups.map((g) => [String(g._id), g.name]));

  return links.flatMap((link) => {
    const name = names.get(link.groupId);
    return name ? [{ ...link, name }] : [];
  });
}

/** Répartit les apprenants fictifs entre les groupes et les y inscrit. */
async function ensureFictitiousLearners(groups: DemoGroup[]) {
  const role = await Role.findOne({ role: "student" });
  if (!role) throw new Error("Rôle « student » absent.");
  const perGroup = Math.ceil(FICTITIOUS_LEARNERS.length / groups.length);

  for (const [index, learner] of FICTITIOUS_LEARNERS.entries()) {
    const group = groups[Math.floor(index / perGroup)]!;
    if (!(await User.exists({ _id: learner.id }))) {
      await User.create({
        _id: learner.id,
        firstname: learner.firstname,
        lastname: learner.lastname,
        email: `apprenant-${index + 1}@demo.invalid`,
        password: await bcrypt.hash(`${randomUUID()}@Dm99`, 10),
        isActive: true,
        emailVerified: true,
        roles: [role._id],
        onboarding: { status: "skipped", step: "", version: 1 },
      });
    }
    await User.updateOne({ _id: learner.id }, { $set: { group: [group.groupId] } });
    await Group.updateOne({ _id: group.groupId }, { $addToSet: { users: learner.id } });

    const student = await prisma.orm.public.Student.where({ idMdb: learner.id }).first();
    if (!student) await prisma.orm.public.Student.create({ idMdb: learner.id });
  }
}

/**
 * Les apprenants du dump reçoivent aussi un scénario : le compte emprunté par
 * les visiteurs reste assidu, les autres illustrent un décrochage.
 */
async function findLearners(
  groups: DemoGroup[],
  demoStudentId: string | null,
): Promise<Learner[]> {
  const members = await Group.find({ _id: { $in: groups.map((g) => g.groupId) } })
    .select("users")
    .lean();
  const memberIds = [...new Set(members.flatMap((g) => (g.users ?? []).map(String)))];
  const students = await prisma.orm.public.Student.where((row) => row.idMdb.in(memberIds))
    .select("idMdb")
    .all();
  const fictitious = new Map<string, DemoProfileName>(
    FICTITIOUS_LEARNERS.map((l) => [l.id, l.profile]),
  );

  return students.map(({ idMdb }) => ({
    userId: idMdb,
    fictitious: fictitious.has(idMdb),
    profile:
      fictitious.get(idMdb) ??
      (idMdb === demoStudentId ? "engaged" : "disengaged"),
  }));
}

async function seedConnections(userId: string, profile: DemoProfile, now: Date) {
  await Promise.all([
    ConnectionInfos.deleteMany({ userId }),
    PromptStats.deleteMany({ userId }),
    StudentFeedback.deleteMany({ user: userId }),
  ]);

  await ConnectionInfos.insertMany(
    profile.connectionDaysAgo.map((days, index) => ({
      userId,
      lastConnection: ago(now, days),
      // Variation légère pour que la courbe ne soit pas plate.
      duration: (profile.sessionMinutes + (index % 3) * 7) * MS_PER_MINUTE,
    })),
  );
  await PromptStats.insertMany(
    profile.chatbot.map((item) => {
      const date = ago(now, item.daysAgo);
      date.setUTCHours(0, 0, 0, 0);
      return {
        userId,
        date,
        tokensUsed: 0,
        chatbotQuestions: item.questions,
        chatbotOutOfScope: item.outOfScope,
      };
    }),
  );
  await StudentFeedback.insertMany(
    profile.moods.map((mood) => ({
      user: userId,
      feelingLevel: mood.level,
      comment: mood.comment,
      feedbackAt: ago(now, mood.daysAgo),
    })),
  );
}

async function seedReading(
  studentId: number,
  parcoursId: number,
  learner: Learner,
  now: Date,
) {
  const profile = DEMO_PROFILES[learner.profile];
  const modules = await prisma.orm.public.Module.where({ parcoursId })
    .select("id")
    .include("courses", (courses) =>
      courses.include("lessons", (lessons) => lessons.select("id")),
    )
    .all();
  const lessonIds = modules.flatMap((module) =>
    module.courses.flatMap((course) => course.lessons.map((lesson) => lesson.id)),
  );
  if (lessonIds.length === 0) return;

  // La progression des apprenants du dump est conservée telle quelle.
  if (learner.fictitious) {
    const finished = Math.round(lessonIds.length * profile.lessonCompletion);
    const at = ago(now, Math.min(...profile.connectionDaysAgo)).toISOString();
    for (const lessonId of lessonIds.slice(0, finished)) {
      if (await prisma.orm.public.LessonRead.where({ lessonId, studentId }).first()) continue;
      await prisma.orm.public.LessonRead.create({
        lessonId,
        studentId,
        beganAt: at,
        lastOpenedAt: at,
        finishedAt: at,
        readTimeMs: profile.contentMinutes * MS_PER_MINUTE,
      });
    }
  }

  await prisma.orm.public.ContentReadCredit.where({ studentId }).deleteAndCount();
  for (const [index, days] of profile.connectionDaysAgo.entries()) {
    const from = ago(now, days);
    await prisma.orm.public.ContentReadCredit.create({
      studentId,
      type: "lesson",
      contentId: lessonIds[index % lessonIds.length]!,
      from: from.toISOString(),
      to: new Date(from.getTime() + profile.contentMinutes * MS_PER_MINUTE).toISOString(),
    });
  }
}

/** N'ajoute des tentatives que si l'apprenant n'en a aucune de récente. */
async function seedQuizAttempts(
  studentId: number,
  profile: DemoProfile,
  now: Date,
) {
  const recentLimit = ago(
    now,
    Math.min(...profile.quizzes.map((quiz) => quiz.daysAgo)) + 3,
  ).toISOString();
  const recent = await prisma.orm.public.QuizAttempt.where((row) =>
    and(row.studentId.eq(studentId), row.finishedAt.gte(recentLimit)),
  )
    .select("id")
    .first();
  if (recent) return;

  const quizzes = (
    await prisma.orm.public.Quiz.where((row) => row.studentId.isNull())
      .select("id")
      .include("questions", (questions) => questions.select("id", "type"))
      .orderBy((row) => row.id.asc())
      .all()
  ).filter((quiz) => quiz.questions.length > 0);
  if (quizzes.length === 0) return;

  for (const [index, scenario] of profile.quizzes.entries()) {
    const quiz = quizzes[index % quizzes.length]!;
    const at = ago(now, scenario.daysAgo).toISOString();
    const correct = Math.round(quiz.questions.length * scenario.ratio);
    await prisma.transaction(async (tx) => {
      const attempt = await tx.orm.public.QuizAttempt.create({
        quizId: quiz.id,
        studentId,
        origin: "ending_course",
        startedAt: at,
        finishedAt: at,
        totalQuestions: quiz.questions.length,
        correctAnswers: correct,
      });
      for (const [position, question] of quiz.questions.entries()) {
        await tx.orm.public.QuizAnswer.create({
          attemptId: attempt.id,
          quizQuestionId: question.id,
          isCorrect: position < correct,
          userAnswer: { type: question.type },
          answeredAt: at,
        });
      }
    });
  }
}

/** Les devoirs sont créés par parcours, pour tous les membres de ses groupes. */
async function seedAssignments(
  groups: DemoGroup[],
  learners: Learner[],
  teacherId: string,
  now: Date,
) {
  const members = await Group.find({ _id: { $in: groups.map((g) => g.groupId) } })
    .select("users")
    .lean();
  const students = await prisma.orm.public.Student.where((row) =>
    row.idMdb.in(learners.map((learner) => learner.userId)),
  )
    .select("id", "idMdb")
    .all();
  const studentIds = new Map(students.map((s) => [s.idMdb, s.id]));

  for (const parcoursId of new Set(groups.map((group) => group.parcoursId))) {
    const userIds = new Set(
      groups
        .filter((group) => group.parcoursId === parcoursId)
        .flatMap(
          (group) =>
            members.find((m) => String(m._id) === group.groupId)?.users ?? [],
        )
        .map(String),
    );
    await seedDemoAssignments(
      parcoursId,
      learners
        .filter((learner) => userIds.has(learner.userId))
        .map((learner) => ({
          studentId: studentIds.get(learner.userId)!,
          profile: learner.profile,
        })),
      teacherId,
      now,
    );
  }
}

/** Les données envoyées au modèle, calculées comme en production. */
async function computeModelFeatures(userId: string, now: Date) {
  const context = await resolveIndicatorContext(userId, undefined, now);
  const [payload, assessments] = await Promise.all([
    getAllIndicators(userId, context.from, context.to),
    getAssessmentsSummary(context),
  ]);
  const features = toModelIndicators(payload, assessments);
  const available = MODEL_INDICATOR_KEYS.filter(
    (key) => features.indicators[key] !== null,
  ).length;
  return {
    ...features,
    coverage: { available, total: MODEL_INDICATOR_KEYS.length },
  };
}

async function seedAnalysisHistory(
  learner: Learner,
  features: Awaited<ReturnType<typeof computeModelFeatures>>,
  authorId: string,
  teacherId: string | undefined,
  now: Date,
) {
  const { userId } = learner;
  const profile = DEMO_PROFILES[learner.profile];
  const previous = await IndicatorAnalysis.find({ userId }).select("_id").lean();
  await IndicatorAnalysisFeedback.deleteMany({
    analysisId: { $in: previous.map((analysis) => analysis._id) },
  });
  await IndicatorAnalysis.deleteMany({ userId });

  const latestDaysAgo = profile.history.at(-1)!.daysAgo;
  // Insertion chronologique : l'historique est trié par `_id`.
  for (const [index, step] of profile.history.entries()) {
    const evaluatedAt = ago(now, step.daysAgo);
    const indicators = earlierIndicators(features.indicators, step.daysAgo - latestDaysAgo);
    const analysis = await IndicatorAnalysis.create({
      userId,
      authorId,
      featureVersion: ANALYSIS_FEATURE_VERSION,
      dayKey: evaluatedAt.toISOString().slice(0, 10),
      createdAt: evaluatedAt,
      snapshot: {
        userId,
        from: new Date(evaluatedAt.getTime() - 30 * MS_PER_DAY).toISOString(),
        to: evaluatedAt.toISOString(),
        indicators,
        missing: features.missing,
        coverage: features.coverage,
        outcome: {
          prediction: predictedOutcome(step.probabilities),
          probabilities: step.probabilities,
        },
        alert: {
          effectiveLevel: step.level,
          fired: firedRules(profile, indicators, step.level),
        },
        model: {
          artifactSha256: null,
          championName: "Démonstration",
          trainedAt: null,
          metricValue: null,
          featureCount: MODEL_INDICATOR_KEYS.length,
        },
        evaluatedAt: evaluatedAt.toISOString(),
      },
    });

    // Un retour de formateur sur l'avant-dernière analyse des cas à risque.
    if (teacherId && profile.level >= 2 && index === profile.history.length - 2) {
      await IndicatorAnalysisFeedback.create({
        analysisId: analysis._id,
        authorId: teacherId,
        submissionKey: `${analysis._id}:${teacherId}`,
        verdict: "appropriate",
        comment: "L'estimation correspond à ce que j'observe en séance.",
        actionTaken: "Entretien individuel programmé et point hebdomadaire.",
        createdAt: new Date(evaluatedAt.getTime() + MS_PER_DAY),
      });
    }
  }
}

export default async function seedDemoIndicators(
  authorId: string,
  demoStudentId: string | null,
) {
  const now = new Date();
  const groups = await findDemoGroups();
  if (groups.length === 0) {
    console.warn("  ⚠ aucun groupe rattaché à un parcours publié : pas d'indicateurs fictifs.");
    return;
  }

  await ensureFictitiousLearners(groups);
  const learners = await findLearners(groups, demoStudentId);
  // Avant les analyses : les notes des devoirs entrent dans leurs données.
  await seedAssignments(groups, learners, authorId, now);
  const week = weekKey(now);
  const criticalIds = new Set<string>();

  for (const learner of learners) {
    const profile = DEMO_PROFILES[learner.profile];
    const student = await prisma.orm.public.Student.where({ idMdb: learner.userId })
      .select("id")
      .first();
    const user = await User.findById(learner.userId).select("group").lean();
    const ownGroupId = user?.group?.[0]?.toString();
    const group = groups.find((g) => g.groupId === ownGroupId) ?? groups[0]!;

    await seedConnections(learner.userId, profile, now);
    await seedReading(student!.id, group.parcoursId, learner, now);
    await seedQuizAttempts(student!.id, profile, now);

    const features = await computeModelFeatures(learner.userId, new Date());
    await seedAnalysisHistory(learner, features, authorId, group.teacherIds[0], now);

    const critical = profile.level === 3;
    if (critical) criticalIds.add(learner.userId);
    await DropoutPrediction.updateOne(
      { key: `${week}:${learner.userId}` },
      {
        $set: {
          week,
          userId: learner.userId,
          status: "complete",
          critical,
          effectiveLevel: profile.level,
          indicators: features.indicators,
          coverage: features.coverage,
        },
      },
      { upsert: true },
    );
  }

  const members = await Group.find({ _id: { $in: groups.map((g) => g.groupId) } })
    .select("users")
    .lean();
  const analyzedIds = new Set(learners.map((learner) => learner.userId));
  const summaries = groups.map((group) => {
    const userIds = (members.find((m) => String(m._id) === group.groupId)?.users ?? [])
      .map(String)
      .filter((id) => analyzedIds.has(id));
    return {
      ...group,
      analyzed: userIds.length,
      critical: userIds.filter((id) => criticalIds.has(id)).length,
    };
  });
  await DropoutWeek.updateOne(
    { key: week },
    { $set: { status: "complete", completedAt: now, groups: summaries } },
    { upsert: true },
  );

  console.log(
    `  indicateurs fictifs : ${learners.length} apprenants, ${criticalIds.size} cas critiques`,
  );
}
