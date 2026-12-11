import { useState } from "react";
import { useBlocker } from "react-router";
import ChangesConfirmationModal from "../changes-confirmation/ChangesConfirmationModal";
import type { Change } from "../changes-confirmation/describe-changes";
import {
  consumeUnsavedChangesSkip,
  getUnsavedChanges,
} from "./unsaved-changes";
import { getExitPrompt, type ExitPrompt } from "./exit-prompt";

// La déconnexion mène hors de ces espaces : elle n'est pas retenue par la confirmation d'une vue.
const APP_PATH = /^\/(admin|student)(\/|$)/;

/** Monté une fois dans le routeur : retient la navigation tant que l'utilisateur n'a pas confirmé la perte. */
export default function UnsavedChangesGuard() {
  const [changes, setChanges] = useState<Change[]>([]);
  const [exitPrompt, setExitPrompt] = useState<{ render: ExitPrompt } | null>(
    null,
  );
  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (
      currentLocation.pathname === nextLocation.pathname &&
      currentLocation.search === nextLocation.search
    ) {
      return false;
    }
    if (consumeUnsavedChangesSkip()) return false;
    const prompt = getExitPrompt();
    if (prompt && APP_PATH.test(nextLocation.pathname)) {
      setExitPrompt({ render: prompt });
      return true;
    }
    setExitPrompt(null);
    const pending = getUnsavedChanges();
    setChanges(pending);
    return pending.length > 0;
  });

  if (blocker.state !== "blocked") return null;
  if (exitPrompt) {
    return exitPrompt.render({
      leave: () => blocker.proceed(),
      stay: () => blocker.reset(),
    });
  }

  return (
    <ChangesConfirmationModal
      changes={changes}
      title="Quitter sans enregistrer ?"
      description="Les modifications suivantes seront perdues :"
      cancelLabel="Rester sur la page"
      confirmLabel="Quitter sans enregistrer"
      onConfirm={() => blocker.proceed()}
      onCancel={() => blocker.reset()}
    />
  );
}
