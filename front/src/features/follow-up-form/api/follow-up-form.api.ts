import apiClient from "../../../lib/axios";
import type {
  FollowUpForm,
  FollowUpFormPayload,
  FollowUpResponses,
  ParcoursFollowUpForm,
} from "../follow-up-form.types";

export const followUpFormKeys = {
  all: ["follow-up-forms"] as const,
  list: () => [...followUpFormKeys.all, "list"] as const,
  detail: (formId: number) => [...followUpFormKeys.all, "detail", formId] as const,
  responses: (formId: number) => [...followUpFormKeys.all, "responses", formId] as const,
  parcours: (parcoursId: number) => [...followUpFormKeys.all, "parcours", parcoursId] as const,
};

export const followUpFormApi = {
  list: async () => (await apiClient.get<FollowUpForm[]>("/follow-up-form")).data,
  detail: async (formId: number) =>
    (await apiClient.get<FollowUpForm>(`/follow-up-form/${formId}`)).data,
  responses: async (formId: number) =>
    (await apiClient.get<FollowUpResponses>(`/follow-up-form/${formId}/responses`)).data,
  byParcours: async (parcoursId: number) =>
    (await apiClient.get<ParcoursFollowUpForm>(`/follow-up-form/parcours/${parcoursId}`)).data,
  create: (parcoursId: number, payload: FollowUpFormPayload) =>
    apiClient.post("/follow-up-form", { parcoursId, ...payload }),
  update: (formId: number, payload: FollowUpFormPayload) =>
    apiClient.put(`/follow-up-form/${formId}`, payload),
  remove: (formId: number) => apiClient.delete(`/follow-up-form/${formId}`),
};
