import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { AuthContext } from "../../../store/AuthProvider";
import NotificationsHome from "./NotificationsHome";

vi.mock("../../../components/headers/Header", () => ({
  default: ({ title, children }: { title: string; children: React.ReactNode }) => (
    <header>
      <h2>{title}</h2>
      {children}
    </header>
  ),
}));
vi.mock("../components/NotificationsList", () => ({
  default: ({ filter }: { filter: string }) => <p data-testid="list">{filter}</p>,
}));
vi.mock("../components/MessagesList", () => ({
  default: () => <p data-testid="list">Notifications envoyées</p>,
}));

const render = (rank: number) => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() =>
    root.render(
      <AuthContext.Provider
        value={{ user: { roles: [{ rank }] } } as React.ContextType<typeof AuthContext>}
      >
        <MemoryRouter>
          <NotificationsHome />
        </MemoryRouter>
      </AuthContext.Provider>,
    ),
  );
  return {
    container,
    button: (label: string) =>
      [...container.querySelectorAll("button")].find((item) =>
        item.textContent?.startsWith(label),
      )!,
    list: () => container.querySelector('[data-testid="list"]')?.textContent,
    unmount: () => {
      act(() => root.unmount());
      container.remove();
    },
  };
};

describe("NotificationsHome", () => {
  it("affiche aux administrateurs les messages envoyés par défaut, en premier, sans choix « Tout »", () => {
    const { container, button, list, unmount } = render(1);

    expect(container.querySelector("h2")?.textContent).toBe("Centre des notifications");
    expect(
      container.querySelector('a[href="/admin/notifications/new"]')?.textContent,
    ).toContain("Envoyer une notification");
    expect(button("Tout")).toBeUndefined();
    expect(container.querySelector('a[href="/admin/notifications/templates"]')).toBeNull();
    expect(container.querySelector("button")?.textContent).toContain("Notifications envoyées");
    expect(button("Notifications envoyées").getAttribute("aria-pressed")).toBe("true");
    expect(list()).toBe("Notifications envoyées");

    act(() => button("Formulaires de suivi de parcours").click());
    expect(list()).toBe("Formulaires de suivi de parcours");

    // Recliquer sur le filtre actif le conserve.
    act(() => button("Formulaires de suivi de parcours").click());
    expect(list()).toBe("Formulaires de suivi de parcours");
    unmount();
  });

  it("limite les formateurs aux messages et leur permet d'en envoyer", () => {
    const { container, button, list, unmount } = render(2);

    expect(button("Formulaires de suivi de parcours")).toBeUndefined();
    expect(list()).toBe("Notifications envoyées");
    expect(container.querySelector('a[href="/admin/notifications/new"]')).not.toBeNull();
    unmount();
  });
});
