export type RecipientAudience = "students" | "teachers";
export type NotificationAudience = RecipientAudience | "group";

export type Recipient = { id: string; name: string };

export type RecipientOption = Recipient & { firstname: string; lastname: string };

export type TargetGroup = {
  id: string;
  name: string;
  studentCount: number;
  parcoursTitle: string | null;
  formationTitle: string | null;
};

export type MessageSummary = {
  id: number;
  senderName: string;
  audience: NotificationAudience;
  subject: string;
  groupName: string | null;
  createdAt: string;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
};

export type DeliveryStatus = "pending" | "sent" | "failed";

export type MessageDetails = {
  id: number;
  senderName: string;
  audience: NotificationAudience;
  subject: string;
  body: string;
  groupName: string | null;
  parcoursTitle: string | null;
  formationTitle: string | null;
  createdAt: string;
  hiddenRecipientCount: number;
  recipients: Array<Recipient & { status: DeliveryStatus }>;
};

/** Alignement du texte du message, repris par l'e-mail. */
export type NotificationAlignment = "left" | "center" | "right";

export type MessagePayload = { subject: string; body: string; align: NotificationAlignment } & (
  | { audience: RecipientAudience; recipientIds: string[] }
  | { audience: "group"; groupId: string }
);

export type PreviewPayload = { subject: string; body: string; align: NotificationAlignment } & (
  | { audience: RecipientAudience; recipientIds: string[] }
  | { audience: "group"; groupId: string }
);

export type MessagePreviewResult = { subject: string; html: string };

export type TemplatePayload = { name: string; subject: string; body: string };

export type NotificationTemplate = TemplatePayload & {
  id: number;
  isShared: boolean;
  canManage: boolean;
};
