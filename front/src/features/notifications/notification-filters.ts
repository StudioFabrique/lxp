import { BellRing, ClipboardList, Mail, type LucideIcon } from "lucide-react";

export const MESSAGES_FILTER = "Messages";
export const FOLLOW_UP_FILTER = "Formulaires de suivi de parcours";
export const PERIODIC_FILTER = "Notifications périodiques";

export const notificationFilters = [MESSAGES_FILTER, FOLLOW_UP_FILTER, PERIODIC_FILTER];

export const notificationFilterIcons: Record<string, LucideIcon> = {
  [MESSAGES_FILTER]: Mail,
  [FOLLOW_UP_FILTER]: ClipboardList,
  [PERIODIC_FILTER]: BellRing,
};

/** Valeur du paramètre d'URL `filtre`, pour revenir sur la même vue après une saisie. */
export const filterParams: Record<string, string> = {
  [MESSAGES_FILTER]: "messages",
  [FOLLOW_UP_FILTER]: "suivi",
  [PERIODIC_FILTER]: "periodique",
};

/** Les formulaires de suivi sont affichés par défaut. */
export const filterFromParam = (param: string | null) =>
  notificationFilters.find((filter) => filterParams[filter] === param) ?? FOLLOW_UP_FILTER;
