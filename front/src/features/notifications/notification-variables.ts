// Mêmes variables que `api/src/config/notification.ts`.
export const notificationVariables = [
  { name: "prenom", label: "Prénom du destinataire" },
  { name: "nom", label: "Nom du destinataire" },
  { name: "expediteur", label: "Votre nom" },
  { name: "organisation", label: "Nom de l'organisme" },
  { name: "groupe", label: "Nom du groupe" },
  { name: "parcours", label: "Parcours du groupe" },
  { name: "formation", label: "Formation du groupe" },
] as const;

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

/** Aperçu : une variable sans valeur d'exemple reste visible telle quelle. */
export const renderPreview = (
  text: string,
  values: Partial<Record<NotificationVariable, string>>,
) =>
  text.replace(
    VARIABLE_PATTERN,
    (match, name: string) => values[name as NotificationVariable] ?? match,
  );
