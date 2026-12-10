import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";

import ChangesConfirmationHost from "./ChangesConfirmationHost";
import { confirmChanges } from "./confirm-changes";
import { describeChanges } from "./describe-changes";

describe("confirmation des modifications", () => {
  it("ne retient que les champs modifiés, avec leur valeur avant et après", () => {
    expect(
      describeChanges(
        { title: "Ancien", description: "", visible: true },
        { title: "Nouveau", description: undefined, visible: false },
        { title: "Titre", description: "Description", visible: "Visible" },
      ),
    ).toEqual([
      { label: "Titre", before: "Ancien", after: "Nouveau" },
      { label: "Visible", before: "Oui", after: "Non" },
    ]);
  });

  it.each([
    ["Confirmer", true],
    ["Annuler", false],
  ])("répond selon le bouton « %s »", async (label, expected) => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => root.render(<ChangesConfirmationHost />));

    let answer: Promise<boolean> | undefined;
    await act(async () => {
      answer = confirmChanges([{ label: "Titre", before: "A", after: "B" }]);
    });
    expect(container.textContent).toContain("Titre");

    await act(async () => {
      Array.from(container.querySelectorAll("button"))
        .find((button) => button.textContent === label)
        ?.click();
    });
    await expect(answer).resolves.toBe(expected);
    expect(container.querySelector("dialog")).toBeNull();

    act(() => root.unmount());
    container.remove();
  });
});
