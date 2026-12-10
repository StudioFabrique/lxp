import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import type { SortingState } from "@tanstack/react-table";
import { describe, expect, it } from "vitest";

import { DataTable } from "./DataTable";

let current: SortingState = [];

const Table = () => {
  const [sorting, setSorting] = useState<SortingState>([
    { id: "name", desc: true },
  ]);
  current = sorting;
  return (
    <DataTable
      columns={[{ accessorKey: "name", header: "Nom" }]}
      data={[{ id: 1, name: "a" }]}
      sorting={sorting}
      setSorting={setSorting}
    />
  );
};

describe("DataTable : tri", () => {
  it("alterne entre décroissant et croissant, sans état intermédiaire", async () => {
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(async () => root.render(<Table />));
    const click = () =>
      act(async () => {
        container.querySelector<HTMLElement>("th > div")?.click();
      });

    await click();
    expect(current).toEqual([{ id: "name", desc: false }]);
    await click();
    expect(current).toEqual([{ id: "name", desc: true }]);

    act(() => root.unmount());
  });
});
