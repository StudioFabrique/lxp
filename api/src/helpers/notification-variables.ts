import {
  notificationVariables,
  type NotificationVariable,
} from "../config/notification.ts";

const VARIABLE_PATTERN = /\{\{\s*([^{}]*?)\s*\}\}/g;

export type NotificationValues = Partial<Record<NotificationVariable, string>>;

const isVariable = (name: string): name is NotificationVariable =>
  notificationVariables.some((variable) => variable === name);

/**
 * Variables d'un texte qui ne peuvent pas être remplies : inconnues, ou sans valeur
 * dans le contexte de l'envoi (par exemple `{{groupe}}` hors envoi à un groupe).
 */
export function findUnavailableVariables(
  texts: string[],
  available: readonly NotificationVariable[] = notificationVariables,
) {
  const names = texts.flatMap((text) =>
    [...text.matchAll(VARIABLE_PATTERN)].map((match) => match[1]),
  );
  return [...new Set(names)].filter(
    (name) => !isVariable(name) || !available.includes(name),
  );
}

/** Un seul passage : une valeur contenant `{{…}}` n'est pas réinterprétée. */
export const renderNotificationText = (
  text: string,
  values: NotificationValues,
) =>
  text.replace(VARIABLE_PATTERN, (match, name: string) =>
    isVariable(name) ? (values[name] ?? "") : match,
  );

/** Les prénoms et noms sont stockés en minuscules. */
export const toDisplayName = (value: string) =>
  value.replace(/(^|[\s'’-])(\p{L})/gu, (_, separator: string, letter: string) =>
    separator + letter.toLocaleUpperCase("fr"),
  );
