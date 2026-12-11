import { describe, expect, it } from "vitest";
import {
  assignmentFormIsValid,
  distributeScore,
  emptyAssignmentForm,
} from "./assignment-form.helpers";

describe("assignmentFormIsValid", () => {
  it("laisse un cours sans devoir valide", () => {
    expect(assignmentFormIsValid(emptyAssignmentForm())).toBe(true);
  });

  it("exige une échéance et des instructions", () => {
    expect(
      assignmentFormIsValid({
        ...emptyAssignmentForm(),
        required: true,
      }),
    ).toBe(false);
  });

  it("exige que les critères couvrent exactement le barème", () => {
    const assignment = {
      ...emptyAssignmentForm(),
      required: true,
      dueAt: "2026-10-01T12:00",
      instructions: "Produire une synthèse.",
      criteria: [
        { key: "a", label: "Fond", weight: 12 },
        { key: "b", label: "Forme", weight: 8 },
      ],
    };

    expect(assignmentFormIsValid(assignment)).toBe(true);
    expect(
      assignmentFormIsValid({
        ...assignment,
        criteria: assignment.criteria.slice(0, 1),
      }),
    ).toBe(false);
  });
});

describe("distributeScore", () => {
  const criteria = (count: number) =>
    Array.from({ length: count }, (_, index) => ({
      key: String(index),
      label: "Critère",
      weight: 0,
    }));
  const weights = (count: number, maxScore: number) =>
    distributeScore(criteria(count), maxScore).map(({ weight }) => weight);

  it("répartit le barème à parts égales", () => {
    expect(weights(2, 20)).toEqual([10, 10]);
  });

  it("garde le total exact quand la division ne tombe pas juste", () => {
    expect(weights(3, 20)).toEqual([7, 6.5, 6.5]);
  });

  it("accepte une grille vide", () => {
    expect(weights(0, 20)).toEqual([]);
  });
});
