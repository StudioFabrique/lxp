import { useEffect, useLayoutEffect, useRef } from "react";
import { registerExitPrompt, type ExitPrompt } from "./exit-prompt";

/**
 * Demande confirmation avant de quitter la vue pour une autre page de
 * l'application ; `null` laisse partir sans rien demander.
 */
export function useExitPrompt(prompt: ExitPrompt | null) {
  const promptRef = useRef(prompt);
  useLayoutEffect(() => {
    promptRef.current = prompt;
  });
  const isActive = prompt !== null;
  useEffect(() => {
    if (!isActive) return;
    return registerExitPrompt((actions) => promptRef.current?.(actions));
  }, [isActive]);
}
