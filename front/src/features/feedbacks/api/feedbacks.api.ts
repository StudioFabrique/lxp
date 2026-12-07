import apiClient from "../../../lib/axios";
import type StudentFeedback from "../../../utils/interfaces/student-feedback";

export type PendingFeedbacks = { response: StudentFeedback[]; total: number };

const queries = {
  getPendingFeedbacks: async (): Promise<PendingFeedbacks> =>
    (await apiClient.get("/user/last-feedbacks/false")).data,
  getReviewedFeedbacks: async (): Promise<StudentFeedback[]> =>
    (await apiClient.get("/user/last-feedbacks/true")).data.response,
};

export const feedbacksApi = {
  queries,
};
