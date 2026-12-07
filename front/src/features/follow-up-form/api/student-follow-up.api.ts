import apiClient from "../../../lib/axios";
import type { FollowUpAnswersValues } from "../follow-up-answer.schema";
import type { PendingFollowUpForm, StudentFollowUpForm } from "../follow-up-form.types";

export const studentFollowUpKeys = {
  all: ["my-follow-up-forms"] as const,
  pending: () => [...studentFollowUpKeys.all, "pending"] as const,
  detail: (formId: number) => [...studentFollowUpKeys.all, formId] as const,
  parcours: (parcoursId: number) => [...studentFollowUpKeys.all, "parcours", parcoursId] as const,
};

export const studentFollowUpApi = {
  pending: async () => (await apiClient.get<PendingFollowUpForm[]>("/follow-up-form/mine")).data,
  detail: async (formId: number) =>
    (await apiClient.get<StudentFollowUpForm>(`/follow-up-form/mine/${formId}`)).data,
  byParcours: async (parcoursId: number) =>
    (
      await apiClient.get<{ formId: number | null; answeredAt: string | null }>(
        `/follow-up-form/mine/parcours/${parcoursId}`,
      )
    ).data,
  answer: (formId: number, answers: FollowUpAnswersValues["answers"]) =>
    apiClient.post(`/follow-up-form/mine/${formId}`, { answers }),
};
