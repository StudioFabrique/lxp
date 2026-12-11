import type { ReactNode } from "react";

/** Confirmation propre à une vue, affichée à la place de la navigation tant qu'elle n'a pas répondu. */
export type ExitPrompt = (actions: {
  leave: () => void;
  stay: () => void;
}) => ReactNode;

let current: ExitPrompt | null = null;

/** Réservé à `useExitPrompt`. Renvoie la fonction de désinscription. */
export function registerExitPrompt(prompt: ExitPrompt) {
  current = prompt;
  return () => {
    if (current === prompt) current = null;
  };
}

/** Réservé à `UnsavedChangesGuard`. */
export function getExitPrompt(): ExitPrompt | null {
  return current;
}
