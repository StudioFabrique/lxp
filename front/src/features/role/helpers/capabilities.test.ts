import { describe, expect, it } from "vitest";

import {
  capabilities,
  capabilityGroups,
  getCapabilityGroupsForRank,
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

describe("getCapabilityGroupsForRank", () => {
  it("garde tous les droits pour un modèle administrateur ou formateur", () => {
    expect(getCapabilityGroupsForRank(1)).toBe(capabilityGroups);
    expect(getCapabilityGroupsForRank(2)).toBe(capabilityGroups);
  });

  it("ne propose à un apprenant que les droits qu'il peut recevoir", () => {
    const ids = getCapabilityGroupsForRank(3).flatMap((group) =>
      group.capabilities.map(({ id }) => id),
    );

    expect(ids).toEqual([
      "viewContent",
      "viewResources",
      "viewStats",
      "followCourses",
      "takeQuizzes",
      "useAssistant",
      "viewPeople",
    ]);
  });
});
