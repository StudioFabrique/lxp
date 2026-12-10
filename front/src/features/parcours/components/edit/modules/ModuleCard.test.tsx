import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";

import type { ModuleData } from "../../../interfaces/new-module";
import ModuleCard from "./ModuleCard";

vi.mock("../../../../../components/guards/PermissionGuard", () => ({
  default: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("../../../../role/hooks/useRoleLabels", () => ({
  useRoleLabels: () => ({ teamLabel: "Équipe pédagogique" }),
}));

const module: ModuleData = {
  id: 1,
  title: "Module",
  description: "",
  duration: 2,
  thumb: "",
  contacts: [
    { id: 3, idMdb: "c3", firstname: "ada", lastname: "lovelace", role: "" },
  ],
  skills: [],
};

describe("ModuleCard", () => {
  it("ne retire un membre qu'après confirmation", async () => {
    const onRemoveContact = vi.fn();
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () =>
      root.render(
        <ModuleCard module={module} onRemoveContact={onRemoveContact} />,
      ),
    );
    const click = (matches: (button: HTMLButtonElement) => boolean) =>
      act(async () => {
        Array.from(document.querySelectorAll("button")).find(matches)?.click();
      });
    const clickTrash = () =>
      click((button) =>
        Boolean(
          button.getAttribute("aria-label")?.startsWith("Retirer le membre"),
        ),
      );
    const clickLabel = (label: string) =>
      click((button) => button.textContent === label);

    await clickTrash();
    expect(document.body.textContent).toContain(
      "Voulez-vous retirer Ada Lovelace",
    );
    await clickLabel("Annuler");
    expect(onRemoveContact).not.toHaveBeenCalled();

    await clickTrash();
    await clickLabel("Retirer");
    expect(onRemoveContact).toHaveBeenCalledWith(3);

    act(() => root.unmount());
    container.remove();
  });
});
