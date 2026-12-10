import { describe, expect, it } from "vitest";

import { getDeletionDetails } from "./deletion-details";

describe("getDeletionDetails", () => {
  it("accole à chaque sujet son nombre, y compris zéro", () => {
    expect(
      getDeletionDetails("parcours", {
        modules: 5,
        courses: 6,
        lessons: 12,
        activities: 0,
      })[0].label,
    ).toBe("Les modules (5), cours (6), leçons (12) et activités (0)");
  });

  it("reste lisible tant que les nombres ne sont pas connus", () => {
    expect(getDeletionDetails("course")[0].label).toBe("Ses leçons");
  });
});
