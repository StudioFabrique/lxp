import apiClient from "../../../lib/axios";
import type {
  MessageDetails,
  MessagePayload,
  MessagePreviewResult,
  PreviewPayload,
  MessageSummary,
  NotificationTemplate,
  RecipientAudience,
  RecipientOption,
  TargetGroup,
  TemplatePayload,
} from "../notification.types";

type MessageListParams = { page: number; limit: number; search: string };

export const notificationKeys = {
  all: ["notifications"] as const,
  messages: () => [...notificationKeys.all, "messages"] as const,
  messageList: (params: MessageListParams) =>
    [...notificationKeys.messages(), "list", params] as const,
  message: (messageId: number) => [...notificationKeys.messages(), "detail", messageId] as const,
  recipients: (audience: RecipientAudience, search: string) =>
    [...notificationKeys.all, "recipients", audience, search] as const,
  groups: () => [...notificationKeys.all, "groups"] as const,
  templates: () => [...notificationKeys.all, "templates"] as const,
  preview: (payload: PreviewPayload) => [...notificationKeys.all, "preview", payload] as const,
};

export const notificationApi = {
  messages: async (params: MessageListParams) =>
    (
      await apiClient.get<{ total: number; messages: MessageSummary[] }>("/notification/messages", {
        params,
      })
    ).data,
  message: async (messageId: number) =>
    (await apiClient.get<MessageDetails>(`/notification/messages/${messageId}`)).data,
  recipients: async (audience: RecipientAudience, search: string) =>
    (
      await apiClient.get<RecipientOption[]>("/notification/recipients", {
        params: { audience, search },
      })
    ).data,
  groups: async () => (await apiClient.get<TargetGroup[]>("/notification/groups")).data,
  send: async (payload: MessagePayload) =>
    (
      await apiClient.post<{ id: number; recipientCount: number }>(
        "/notification/messages",
        payload,
      )
    ).data,
  preview: async (payload: PreviewPayload) =>
    (await apiClient.post<MessagePreviewResult>("/notification/messages/preview", payload)).data,
  templates: async () =>
    (await apiClient.get<NotificationTemplate[]>("/notification/templates")).data,
  createTemplate: (payload: TemplatePayload) => apiClient.post("/notification/templates", payload),
  updateTemplate: (templateId: number, payload: TemplatePayload) =>
    apiClient.put(`/notification/templates/${templateId}`, payload),
  removeTemplate: (templateId: number) =>
    apiClient.delete(`/notification/templates/${templateId}`),
};
