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

async function renderForm(initialFormationId?: number) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <MemoryRouter>
        <NewParcoursForm
          formations={formations}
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

  it("déplie les parcours restants dans la carte, sans seconde modale", async () => {
    const { container, cleanup } = await renderForm();
    expect(container.textContent).not.toContain("Parcours 3");

    const more = [...container.querySelectorAll("button")].find(
      (button) => button.textContent === "Afficher plus de parcours (1)",
    );
    await act(async () => more?.click());

    expect(container.textContent).toContain("Parcours 3");
    expect(container.querySelector("dialog")).toBeNull();
    await cleanup();
  });

  it("place le focus sur le nom après la sélection d'une formation", async () => {
    const { container, cleanup } = await renderForm();
    const choose = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Choisir la formation Formation test"]',
    );
    expect(container.querySelector("input[name=title]")).toBeNull();
    expect(container.textContent).not.toContain("Donner un nom au parcours");

    await act(async () => choose?.click());

    const title = container.querySelector<HTMLInputElement>(
      "input[name=title]",
    );
    expect(title).not.toBeNull();
    expect(document.activeElement).toBe(title);
    await cleanup();
  });
});
