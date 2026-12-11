import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import ListTableSection from "./ListTableSection";

type Row = { id: number; name: string };

let root: Root | null = null;
let container: HTMLDivElement;

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  container.remove();
});

const render = ({
  data = [],
  isLoading = false,
  searchValue = "",
}: {
  data?: Row[];
  isLoading?: boolean;
  searchValue?: string;
} = {}) => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() =>
    root?.render(
      <ListTableSection<Row>
        loadingLabel="Chargement des éléments"
        search={{
          value: searchValue,
          onChange: vi.fn(),
          placeholder: "Rechercher un élément",
          criteria: ["nom"],
        }}
        columns={[{ accessorKey: "name", header: "Nom" }]}
        data={data}
        isLoading={isLoading}
        emptyMessage="Aucun élément"
        pagination={{
          currentPage: 1,
          maxPage: 1,
          leftText: "Éléments : 1",
          onSetCurrentPage: vi.fn(),
          onSetPreviousPage: vi.fn(),
          onSetNextPage: vi.fn(),
        }}
      />,
    ),
  );
};

const searchField = () =>
  container.querySelector('input[aria-label="Rechercher un élément"]');

describe("ListTableSection", () => {
  it("n'affiche que le squelette au premier chargement", () => {
    render({ isLoading: true });

    expect(
      container.querySelector('[role="status"]')?.getAttribute("aria-label"),
    ).toBe("Chargement des éléments");
    expect(searchField()).toBeNull();
  });

  it("n'affiche que l'état vide quand la liste n'a aucun élément", () => {
    render();

    expect(container.textContent).toContain("Aucun élément");
    expect(searchField()).toBeNull();
    expect(container.textContent).not.toContain("Éléments : 1");
  });

  it("garde la recherche quand elle ne trouve rien", () => {
    render({ searchValue: "xyz" });

    expect(searchField()).not.toBeNull();
    expect(container.textContent).toContain("Aucun élément");
  });

  it("garde la recherche pendant qu'elle charge", () => {
    render({ isLoading: true, searchValue: "xyz" });

    expect(searchField()).not.toBeNull();
  });

  it("affiche la recherche, les lignes et la pagination", () => {
    render({ data: [{ id: 1, name: "Premier" }] });

    expect(searchField()).not.toBeNull();
    expect(container.querySelector("tbody")?.textContent).toContain("Premier");
    expect(container.textContent).toContain("Éléments : 1");
  });
});
