import { useEffect, useLayoutEffect, useRef } from "react";
import type { Change } from "../changes-confirmation/describe-changes";
import { registerUnsavedChanges } from "./unsaved-changes";

/**
 * Déclare les changements non enregistrés d'un formulaire d'édition : quitter la
 * page demande alors confirmation. `getChanges` n'est appelée qu'au moment de
 * partir, et renvoie une liste vide s'il n'y a rien à perdre.
 */
export function useUnsavedChanges(getChanges: () => Change[]) {
  const getChangesRef = useRef(getChanges);
  useLayoutEffect(() => {
    getChangesRef.current = getChanges;
  });
  useEffect(() => registerUnsavedChanges(() => getChangesRef.current()), []);
}
