import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

import NewParcoursForm from "./new-parcours-form";

const formations = [
  {
    id: 7,
    title: "Formation test",
    parcours: [1, 2, 3].map((id) => ({ id, title: `Parcours ${id}` })),
  },
];

async function renderForm(
  initialFormationId?: number,
  choices = formations,
) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <MemoryRouter>
        <NewParcoursForm
          formations={choices}
          initialFormationId={initialFormationId}
          onSubmit={vi.fn()}
        />
      </MemoryRouter>,
    );
  });
  return {
    container,
    cleanup: async () => {
      await act(async () => root.unmount());
      container.remove();
    },
  };
}

describe("NewParcoursForm", () => {
  it("place le focus sur le nom si la formation est présélectionnée", async () => {
    const { container, cleanup } = await renderForm(7);
    expect(document.activeElement).toBe(
      container.querySelector("input[name=title]"),
    );
    await cleanup();
  });

  it("résume les parcours restants sans bouton de dépliage", async () => {
    const { container, cleanup } = await renderForm();
    expect(container.textContent).not.toContain("Parcours 3");
    expect(container.textContent).toContain("+ 1 autre parcours");
    expect(container.textContent).not.toContain("Afficher plus");
    await cleanup();
  });

  const manyFormations = [1, 2, 3, 4].map((id) => ({
    id,
    title: `Formation ${id}`,
    parcours: [],
  }));
  const choice = (container: HTMLElement, id: number) =>
    container.querySelector(`button[aria-label="Choisir la formation Formation ${id}"]`);

  it("affiche trois formations par page, sans choix de la taille de page", async () => {
    const { container, cleanup } = await renderForm(undefined, manyFormations);
    expect(choice(container, 3)).not.toBeNull();
    expect(choice(container, 4)).toBeNull();
    expect(container.textContent).not.toContain("25");

    const next = container.querySelector<HTMLButtonElement>('[aria-label="Page suivante"]');
    await act(async () => next?.click());

    expect(choice(container, 3)).toBeNull();
    expect(choice(container, 4)).not.toBeNull();
    await cleanup();
  });

  it("garde les cartes affichées après un choix", async () => {
    const { container, cleanup } = await renderForm(undefined, manyFormations);
    await act(async () => (choice(container, 2) as HTMLButtonElement).click());

    expect(choice(container, 2)?.getAttribute("aria-pressed")).toBe("true");
    expect(choice(container, 1)).not.toBeNull();
    expect(container.textContent).not.toContain("Changer de formation");
    await cleanup();
  });

  it("ouvre la page de la formation présélectionnée", async () => {
    const { container, cleanup } = await renderForm(4, manyFormations);
    expect(choice(container, 4)?.getAttribute("aria-pressed")).toBe("true");
    await cleanup();
  });

  it("sélectionne la première formation par défaut, les autres restant visibles", async () => {
    const { container, cleanup } = await renderForm(undefined, manyFormations);
    expect(choice(container, 1)?.getAttribute("aria-pressed")).toBe("true");
    expect(choice(container, 2)).not.toBeNull();
    expect(container.querySelector("input[name=title]")).not.toBeNull();
    await cleanup();
  });

  it("place le focus sur le nom après la sélection d'une formation", async () => {
    const { container, cleanup } = await renderForm(undefined, manyFormations);

    await act(async () => (choice(container, 2) as HTMLButtonElement).click());

    expect(document.activeElement).toBe(
      container.querySelector("input[name=title]"),
    );
    await cleanup();
  });
});
