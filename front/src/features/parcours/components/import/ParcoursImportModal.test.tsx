import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import ParcoursImportModal from "./ParcoursImportModal";

let root: Root | null = null;

const render = (detectedTitle: string, onImport = vi.fn()) => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() =>
    root?.render(
      <ParcoursImportModal
        archive={new File(["archive"], "parcours.zip")}
        detectedFormationTitle={detectedTitle}
        formations={[{ id: 7, title: "Réceptionniste en hôtellerie" }]}
        initialFormationChoice="create"
        showAutomaticFormationOptionInitially
        isImporting={false}
        onCancel={vi.fn()}
        onImport={onImport}
        embedded
      />,
    ),
  );
  return container;
};

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = "";
});

describe("ParcoursImportModal", () => {
  it("propose le rattachement à la formation qui porte déjà ce nom", async () => {
    const onImport = vi.fn();
    const container = render("réceptionniste en hôtellerie", onImport);

    expect(container.querySelector("select")?.value).toBe("7");
    expect(container.textContent).toContain(
      "Rattacher à la formation « Réceptionniste en hôtellerie »",
    );
    expect(container.textContent).not.toContain("Créer automatiquement");
    expect(container.textContent).not.toContain("Créer une formation");

    await act(async () => {
      [...container.querySelectorAll("button")]
        .find((button) => button.textContent === "Importer le parcours")
        ?.click();
    });
    expect(onImport).toHaveBeenCalledWith(
      expect.objectContaining({ formationId: 7, createFormation: false }),
    );
  });

  it("propose la création lorsque le nom est nouveau", () => {
    const container = render("Nouvelle formation");

    expect(container.querySelector("select")?.value).toBe("create");
    expect(container.textContent).toContain("Créer automatiquement « Nouvelle formation »");
  });
});
