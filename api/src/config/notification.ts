// Mêmes bornes que `front/src/features/notifications/notification.schema.ts`.
export const notificationLimits = {
  subject: 200,
  body: 5000,
  templateName: 100,
  recipients: 200,
  search: 100,
  searchResults: 30,
  pageSize: 100,
} as const;

export const notificationAudiences = ["students", "teachers", "group"] as const;
export type NotificationAudience = (typeof notificationAudiences)[number];

/** Alignement du texte du message, repris par l'e-mail ; « left » par défaut. */
export const notificationAlignments = ["left", "center", "right"] as const;
export type NotificationAlignment = (typeof notificationAlignments)[number];

/** Variables remplacées dans l'objet et le message, au format `{{nom}}`. */
export const notificationVariables = [
  "prenom",
  "nom",
  "expediteur",
  "organisation",
  "groupe",
  "parcours",
  "formation",
] as const;
export type NotificationVariable = (typeof notificationVariables)[number];
