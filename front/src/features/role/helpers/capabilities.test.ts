import { describe, expect, it } from "vitest";

import {
  capabilities,
  getCapabilityStates,
  getPermissionChanges,
} from "./capabilities";

describe("capacités des rôles", () => {
  it("n'attribue chaque permission qu'à une seule capacité", () => {
    const permissions = capabilities.flatMap((item) => item.permissions);

    expect(new Set(permissions).size).toBe(permissions.length);
  });

  it("distingue les capacités accordées, partielles et refusées", () => {
    const states = getCapabilityStates(["read:quiz", "update:parcours"]);

    expect(states.editParcours).toBe("granted");
    expect(states.takeQuizzes).toBe("partial");
    expect(states.manageUsers).toBe("denied");
  });

  it("ne modifie que les capacités dont l'état a changé", () => {
    const initial = getCapabilityStates(["read:quiz", "update:parcours"]);

    expect(
      getPermissionChanges(initial, {
        ...initial,
        editParcours: "denied",
        viewStats: "granted",
      }),
    ).toEqual({ grant: ["read:stats"], revoke: ["update:parcours"] });
  });

  it("ne renvoie aucun changement quand rien n'est modifié", () => {
    const initial = getCapabilityStates(["read:quiz"]);

    expect(getPermissionChanges(initial, { ...initial })).toEqual({
      grant: [],
      revoke: [],
    });
  });
});
