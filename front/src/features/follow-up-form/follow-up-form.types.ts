import type { FollowUpQuestionType } from "./follow-up-form.schema";
import type { SendDelay } from "./send-delay";

export type FollowUpQuestion = {
  id: number;
  label: string;
  type: FollowUpQuestionType;
  choices: string[];
};

export type FollowUpFormParcours = {
  id: number;
  title: string;
  endDate: string | null;
  formation: { id: number; title: string };
};

export type FollowUpForm = {
  id: number;
  parcoursId: number;
  sendDelay: SendDelay;
  responsesCount: number;
  createdAt: string;
  updatedAt: string;
  parcours: FollowUpFormParcours;
  questions: FollowUpQuestion[];
};

export type ParcoursFollowUpForm = {
  /** Un formulaire ne se crée que pour un parcours publié. */
  isPublished: boolean;
  parcours: FollowUpFormParcours;
  form: FollowUpForm | null;
};

export type FollowUpQuestionPayload = Omit<FollowUpQuestion, "id">;

export type FollowUpFormPayload = {
  sendDelay: SendDelay;
  questions: FollowUpQuestionPayload[];
};

export type PendingFollowUpForm = {
  formId: number;
  parcoursId: number;
  parcoursTitle: string;
  formationTitle: string;
  image: string | null;
};

export type StudentFollowUpForm = {
  formId: number;
  parcoursTitle: string;
  answeredAt: string | null;
  questions: FollowUpQuestion[];
};

export type FollowUpResponse = {
  id: number;
  firstname: string;
  lastname: string;
  answeredAt: string;
  answers: Array<{
    questionId: number;
    label: string;
    type: FollowUpQuestionType;
    value: string;
  }>;
};

export type FollowUpResponses = {
  parcours: FollowUpFormParcours;
  sentCount: number;
  failedCount: number;
  responses: FollowUpResponse[];
};
