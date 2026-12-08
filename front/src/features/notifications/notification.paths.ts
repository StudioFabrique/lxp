export const messageListPath = "/admin/notifications?filtre=messages";
export const newMessagePath = "/admin/notifications/new";
export const messagePath = (messageId: number) => `/admin/notifications/messages/${messageId}`;
export const templateListPath = "/admin/notifications/templates";
export const newTemplatePath = "/admin/notifications/templates/new";
export const templatePath = (templateId: number) => `/admin/notifications/templates/${templateId}`;
