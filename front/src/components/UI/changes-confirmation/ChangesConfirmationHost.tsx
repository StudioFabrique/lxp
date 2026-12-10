import { useCallback, useEffect, useState } from "react";
import ChangesConfirmationModal from "./ChangesConfirmationModal";
import { registerChangesConfirmation } from "./confirm-changes";
import type { Change } from "./describe-changes";

type Request = { changes: Change[]; resolve: (confirmed: boolean) => void };

/** Monté une fois à la racine : affiche les demandes de `confirmChanges`. */
export default function ChangesConfirmationHost() {
  const [request, setRequest] = useState<Request | null>(null);

  useEffect(
    () =>
      registerChangesConfirmation(
        (changes) =>
          new Promise((resolve) => {
            setRequest((previous) => {
              previous?.resolve(false);
              return { changes, resolve };
            });
          }),
      ),
    [],
  );

  const answer = useCallback(
    (confirmed: boolean) => {
      request?.resolve(confirmed);
      setRequest(null);
    },
    [request],
  );

  return request ? (
    <ChangesConfirmationModal
      changes={request.changes}
      onConfirm={() => answer(true)}
      onCancel={() => answer(false)}
    />
  ) : null;
}
