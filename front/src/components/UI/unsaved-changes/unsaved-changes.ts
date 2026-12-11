import type { Change } from "../changes-confirmation/describe-changes";

type Source = () => Change[];

const sources = new Set<Source>();
let skipNext = false;

/** Réservé à `useUnsavedChanges`. Renvoie la fonction de désinscription. */
export function registerUnsavedChanges(source: Source) {
  sources.add(source);
  return () => {
    sources.delete(source);
  };
}

/** Changements en cours de tous les formulaires affichés. */
export function getUnsavedChanges(): Change[] {
  return [...sources].flatMap((source) => source());
}

/**
 * À appeler juste avant la redirection qui suit un enregistrement réussi : le
 * formulaire contient encore la saisie, mais elle n'est plus à perdre.
 */
export function skipUnsavedChangesWarning() {
  skipNext = true;
}

/** Réservé à `UnsavedChangesGuard` : l'autorisation ne vaut que pour une navigation. */
export function consumeUnsavedChangesSkip(): boolean {
  const skip = skipNext;
  skipNext = false;
  return skip;
}
