import type { Change } from "./describe-changes";

type Handler = (changes: Change[]) => Promise<boolean>;

let handler: Handler | null = null;

/** Réservé à `ChangesConfirmationHost`. Renvoie la fonction de désinscription. */
export function registerChangesConfirmation(next: Handler) {
  handler = next;
  return () => {
    if (handler === next) handler = null;
  };
}

/**
 * Présente les changements avant un enregistrement ; `false` si l'utilisateur
 * renonce. Sans changement à montrer (ou sans hôte monté, comme dans les tests
 * d'un formulaire isolé), l'enregistrement se poursuit.
 */
export function confirmChanges(changes: Change[]): Promise<boolean> {
  if (changes.length === 0 || !handler) return Promise.resolve(true);
  return handler(changes);
}
