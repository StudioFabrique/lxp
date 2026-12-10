import {
  BookOpen,
  ChartNoAxesCombined,
  CircleQuestionMark,
  ClipboardList,
  FileText,
  GraduationCap,
  Layers3,
  MessageSquare,
  Paperclip,
  Rocket,
  Tag,
  Users,
} from "lucide-react";
import { formatNumber } from "../../../utils/helpers/format-number";
import type { ModalDetail } from "./modal-detail-list";

export type DeletionType =
  | "parcours"
  | "module"
  | "course"
  | "lesson"
  | "formation"
  | "follow-up-form"
  | "resource"
  | "user";

/** Nombre d'éléments concernés, tel que renvoyé par l'API. */
export type DeletionImpact = Record<string, number>;

/** « (5) » après un sujet ; rien tant que le nombre n'est pas connu. */
type Count = (key: string) => string;

// Ces listes décrivent les suppressions en cascade de l'API : les tenir alignées avec elle.
const details: Record<DeletionType, (count: Count) => ModalDetail[]> = {
  parcours: (n) => [
    {
      icon: Layers3,
      label: `Les modules${n("modules")}, cours${n("courses")}, leçons${n("lessons")} et activités${n("activities")}`,
    },
    {
      icon: ChartNoAxesCombined,
      label: `La progression des apprenants${n("learners")}`,
    },
    {
      icon: ClipboardList,
      label: `Le formulaire de suivi${n("followUpForms")} et ses réponses${n("responses")}`,
    },
    {
      icon: Users,
      label: `Le rattachement des groupes${n("groups")} et des formateurs${n("contacts")}, qui sont conservés`,
    },
  ],
  module: (n) => [
    {
      icon: BookOpen,
      label: `Ses cours${n("courses")} et leurs leçons${n("lessons")}`,
    },
    {
      icon: Paperclip,
      label: `Les activités${n("activities")} et leurs fichiers`,
    },
    {
      icon: CircleQuestionMark,
      label: `Les quiz${n("quizzes")} et les devoirs${n("assignments")}`,
    },
    {
      icon: ChartNoAxesCombined,
      label: `La progression des apprenants${n("learners")}`,
    },
  ],
  course: (n) => [
    { icon: Layers3, label: `Ses leçons${n("lessons")}` },
    {
      icon: Paperclip,
      label: `Les activités${n("activities")} et leurs fichiers`,
    },
    {
      icon: CircleQuestionMark,
      label: `Les quiz${n("quizzes")}, le devoir${n("assignments")} et les rendus${n("submissions")}`,
    },
    {
      icon: ChartNoAxesCombined,
      label: `La progression des apprenants${n("learners")}`,
    },
  ],
  lesson: (n) => [
    {
      icon: FileText,
      label: `Ses activités${n("activities")} et leurs fichiers`,
    },
    {
      icon: CircleQuestionMark,
      label: `Les quiz de ses activités${n("quizzes")}`,
    },
    {
      icon: ChartNoAxesCombined,
      label: `La progression${n("learners")} et les évaluations${n("ratings")} des apprenants`,
    },
  ],
  formation: (n) => [
    { icon: GraduationCap, label: "La fiche de la formation sera supprimée" },
    {
      icon: Tag,
      label: `Les tags qui lui sont associés${n("tags")} sont conservés`,
    },
    {
      icon: Rocket,
      label: `La suppression est refusée si des parcours${n("parcours")} y sont rattachés`,
    },
  ],
  "follow-up-form": (n) => [
    { icon: CircleQuestionMark, label: `Ses questions${n("questions")}` },
    { icon: MessageSquare, label: `Les réponses reçues${n("responses")}` },
  ],
  user: (n) => [
    {
      icon: ChartNoAxesCombined,
      label: `Sa progression, dont les leçons consultées${n("lessonsRead")}`,
    },
    {
      icon: CircleQuestionMark,
      label: `Ses tentatives de quiz${n("quizAttempts")} et ses devoirs rendus${n("submissions")}`,
    },
    {
      icon: MessageSquare,
      label: `Ses réponses aux formulaires de suivi${n("responses")}`,
    },
    { icon: Users, label: `Son rattachement aux groupes${n("groups")}` },
  ],
  resource: (n) => [
    { icon: FileText, label: `Toutes ses activités${n("activities")}` },
    { icon: Paperclip, label: "Les fichiers de ces activités" },
  ],
};

export function getDeletionDetails(
  type: DeletionType,
  impact?: DeletionImpact,
): ModalDetail[] {
  return details[type]((key) =>
    impact?.[key] === undefined ? "" : ` (${formatNumber(impact[key])})`,
  );
}
