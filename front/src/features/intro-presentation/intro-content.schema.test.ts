import { describe, expect, it } from "vitest";

import { introModulesSchema } from "./intro-content.schema";

describe("introModulesSchema", () => {
  it("extrait la liste des modules de la réponse { modules, parcoursData }", () => {
    const parsed = introModulesSchema.parse({
      modules: [{ id: 1, title: "Accueil", duration: 14 }],
      parcoursData: { formationId: 3 },
    });
    expect(parsed).toEqual([{ id: 1, title: "Accueil" }]);
  });

  it("rejette une réponse sans liste de modules", () => {
    expect(introModulesSchema.safeParse([{ id: 1, title: "Accueil" }]).success).toBe(false);
  });
});
