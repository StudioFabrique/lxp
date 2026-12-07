import { describe, expect, it } from "vitest";

import type { FollowUpResponse } from "./follow-up-form.types";
import { summarizeResponses } from "./responses-summary";

const response = (id: number, note: string, choice: string, text: string): FollowUpResponse => ({
  id,
  firstname: "Camille",
  lastname: `Test ${id}`,
  answeredAt: "2026-12-07",
  answers: [
    // Identifiants différents : formulaire réenregistré entre les deux réponses.
    { questionId: id * 10, label: "Note ?", type: "scale", value: note },
    { questionId: id * 10 + 1, label: "Choix ?", type: "choice", value: choice },
    { questionId: id * 10 + 2, label: "Avis ?", type: "free", value: text },
  ],
});

describe("summarizeResponses", () => {
  it("regroupe les réponses d'une même question et calcule la moyenne", () => {
    const [scale, choice, free] = summarizeResponses([
      response(1, "8", "Oui", "Bien"),
      response(2, "5", "Oui", "Dense"),
    ]);

    expect(scale).toMatchObject({ total: 2, average: 6.5 });
    expect(scale!.distribution).toHaveLength(10);
    expect(scale!.distribution[7]).toEqual({ value: "8", count: 1 });
    expect(choice!.distribution).toEqual([{ value: "Oui", count: 2 }]);
    expect(free!.texts.map((item) => item.value)).toEqual(["Bien", "Dense"]);
    expect(free!.texts[0]!.author).toBe("Camille Test 1");
  });

  it("ne produit rien sans réponse", () => {
    expect(summarizeResponses([])).toEqual([]);
  });
});
