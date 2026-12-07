// Mêmes valeurs que `api/src/config/follow-up-form.ts`.
export const sendDelays = [
  "immediate",
  "1w",
  "2w",
  "3w",
  "1m",
  "2m",
  "3m",
  "4m",
  "5m",
  "6m",
] as const;
export type SendDelay = (typeof sendDelays)[number];

/** Délais proposés par le curseur, l'envoi immédiat étant un choix à part. */
export const deferredSendDelays = sendDelays.filter(
  (delay): delay is Exclude<SendDelay, "immediate"> => delay !== "immediate",
);

export const sendDelayLabels: Record<SendDelay, string> = {
  immediate: "Dès la fin du parcours",
  "1w": "1 semaine après",
  "2w": "2 semaines après",
  "3w": "3 semaines après",
  "1m": "1 mois après",
  "2m": "2 mois après",
  "3m": "3 mois après",
  "4m": "4 mois après",
  "5m": "5 mois après",
  "6m": "6 mois après",
};
