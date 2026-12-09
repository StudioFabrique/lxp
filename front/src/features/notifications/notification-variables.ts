// Mêmes variables que `api/src/config/notification.ts`.
export const notificationVariables = [
  { name: "prenom", label: "Prénom du destinataire", pluralLabel: "Prénoms des destinataires" },
  { name: "nom", label: "Nom du destinataire", pluralLabel: "Noms des destinataires" },
  { name: "expediteur", label: "Votre nom" },
  { name: "organisation", label: "Nom de l'organisme" },
  { name: "groupe", label: "Nom du groupe" },
  { name: "parcours", label: "Parcours du groupe" },
  { name: "formation", label: "Formation du groupe" },
] as const satisfies readonly { name: string; label: string; pluralLabel?: string }[];

/** Une variable par destinataire se lit au pluriel quand le message en vise plusieurs ; les autres ne changent pas. */
export const variableLabel = (
  variable: { label: string; pluralLabel?: string },
  multipleRecipients: boolean,
) => (multipleRecipients && variable.pluralLabel) || variable.label;

export type NotificationVariable = (typeof notificationVariables)[number]["name"];

/** Variables remplies seulement lors d'un envoi à un groupe. */
export const groupVariables: readonly NotificationVariable[] = [
  "groupe",
  "parcours",
  "formation",
];

export const allVariables: readonly NotificationVariable[] = notificationVariables.map(
  ({ name }) => name,
);

const VARIABLE_PATTERN = /\{\{\s*([^{}]*?)\s*\}\}/g;

export const formatVariable = (name: string) => `{{${name}}}`;

export function findUnavailableVariables(
  text: string,
  available: readonly NotificationVariable[],
) {
  const names = [...text.matchAll(VARIABLE_PATTERN)].map((match) => match[1]);
  return [...new Set(names)].filter((name) => !available.some((variable) => variable === name));
}

/** Nombre de fois où une variable apparaît dans les textes saisis (`{{ prenom }}` compte comme `{{prenom}}`). */
export const countVariableUses = (texts: readonly string[], name: NotificationVariable) =>
  texts.reduce(
    (total, text) => total + [...text.matchAll(VARIABLE_PATTERN)].filter((match) => match[1] === name).length,
    0,
  );
