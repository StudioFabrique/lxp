import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

import NotificationsHome from "./NotificationsHome";

vi.mock("../../../components/headers/Header", () => ({
  default: ({ children }: { children: React.ReactNode }) => <header>{children}</header>,
}));
vi.mock("../components/NotificationsList", () => ({
  default: ({ filter }: { filter: string }) => (
    <p data-testid="list">{filter}</p>
  ),
}));

describe("NotificationsHome", () => {
  it("affiche les formulaires de suivi par défaut, sans choix « Tout »", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    act(() =>
      root.render(
        <MemoryRouter>
          <NotificationsHome />
        </MemoryRouter>,
      ),
    );
    const button = (label: string) =>
      [...container.querySelectorAll("button")].find((item) =>
        item.textContent?.startsWith(label),
      )!;
    const list = () => container.querySelector('[data-testid="list"]')?.textContent;

    expect(button("Envoyer une notification").disabled).toBe(true);
    expect(button("Tout")).toBeUndefined();
    expect(button("Formulaires de suivi de parcours").getAttribute("aria-pressed")).toBe("true");
    expect(list()).toBe("Formulaires de suivi de parcours");

    act(() => button("Notifications périodiques").click());
    expect(list()).toBe("Notifications périodiques");

    // Recliquer sur le filtre actif le conserve.
    act(() => button("Notifications périodiques").click());
    expect(list()).toBe("Notifications périodiques");

    act(() => root.unmount());
    container.remove();
  });
});
