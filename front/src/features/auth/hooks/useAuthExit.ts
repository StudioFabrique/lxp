import { useContext, useEffect, useState } from "react";
import { AuthExitContext } from "../components/AuthExitContext";

/**
 * Pour une redirection vers l'application : dès que `isLeaving` est vrai, joue la sortie.
 * `canRedirect` reste faux tant que la page n'a pas fini de disparaître.
 */
export function useAuthExit(isLeaving: boolean) {
  const { isAnimated, play } = useContext(AuthExitContext);
  const [hasLeft, setHasLeft] = useState(false);

  useEffect(() => {
    if (!isLeaving || !isAnimated) return;
    let active = true;
    void play().then(() => {
      if (active) setHasLeft(true);
    });
    return () => {
      active = false;
    };
  }, [isLeaving, isAnimated, play]);

  return { canRedirect: !isAnimated || hasLeft, play };
}
