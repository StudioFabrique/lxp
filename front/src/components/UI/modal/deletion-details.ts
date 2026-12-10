import {
  BookOpen,
  ChartNoAxesCombined,
  CircleQuestionMark,
  FileText,
  Layers3,
  Paperclip,
} from "lucide-react";
import type { ModalDetail } from "./modal-detail-list";

// Ces listes décrivent les suppressions en cascade de l'API : les tenir alignées avec elle.

export const moduleDeletionDetails: ModalDetail[] = [
  { icon: BookOpen, label: "Ses cours et leurs leçons" },
  { icon: Paperclip, label: "Les activités et leurs fichiers" },
  { icon: CircleQuestionMark, label: "Les quiz et les devoirs" },
  { icon: ChartNoAxesCombined, label: "La progression des apprenants" },
];

export const courseDeletionDetails: ModalDetail[] = [
  { icon: Layers3, label: "Ses leçons" },
  { icon: Paperclip, label: "Les activités et leurs fichiers" },
  { icon: CircleQuestionMark, label: "Les quiz, le devoir et les rendus" },
  { icon: ChartNoAxesCombined, label: "La progression des apprenants" },
];

export const lessonDeletionDetails: ModalDetail[] = [
  { icon: FileText, label: "Ses activités et leurs fichiers" },
  { icon: CircleQuestionMark, label: "Les quiz de ses activités" },
  {
    icon: ChartNoAxesCombined,
    label: "La progression et les évaluations des apprenants",
  },
];
