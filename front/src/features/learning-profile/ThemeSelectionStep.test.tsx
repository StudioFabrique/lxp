import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { AuthContext } from "../../store/AuthProvider";
import { profileApi } from "../profile/api/profile.api";
import ThemeSelectionStep from "./ThemeSelectionStep";

vi.mock("../profile/api/profile.api", () => ({
  profileApi: { mutations: { addInstanceTheme: vi.fn() } },
}));
vi.mock("react-hot-toast", () => ({ default: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../auth/components/AuthOnboardingChatbot", () => ({ default: () => null }));

async function render(rank: number) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const auth = { user: { roles: [{ rank }] } } as unknown as React.ContextType<typeof AuthContext>;
  await act(async () =>
    root.render(
      <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <AuthContext value={auth}>
          {/* Comme le panneau d’onboarding, qui désactive les animations d’entrée de son contenu. */}
          <AnimatePresence initial={false}>
            <motion.div key="step">
              <ThemeSelectionStep />
            </motion.div>
          </AnimatePresence>
        </AuthContext>
      </QueryClientProvider>
      </MemoryRouter>,
    ),
  );
  return {
    addTiles: () => container.querySelectorAll('[aria-controls="theme-drawer-panel"]'),
    cleanup: () => {
      act(() => root.unmount());
      container.remove();
    },
  };
}

describe("choix du thème", () => {
  it("ne propose pas d’ajouter un thème aux autres rôles", async () => {
    const view = await render(1);
    expect(view.addTiles()).toHaveLength(0);
    view.cleanup();
  });

  it("permet au superadmin d’ajouter un thème à l’instance", async () => {
    vi.mocked(profileApi.mutations.addInstanceTheme).mockReturnValue(new Promise(() => {}));
    const view = await render(0);
    expect(view.addTiles()).toHaveLength(2);
    await act(async () => (view.addTiles()[0] as HTMLButtonElement).click());
    const add = Array.from(document.querySelectorAll<HTMLButtonElement>("#theme-drawer-panel article button"))
      .find((button) => button.textContent === "Ajouter");
    await act(async () => add?.click());
    expect(vi.mocked(profileApi.mutations.addInstanceTheme).mock.calls[0]?.[0]).toBe("lavender");
    view.cleanup();
  });

  it("fait apparaître l’aperçu après le tiroir", async () => {
    const view = await render(0);
    await act(async () => (view.addTiles()[0] as HTMLButtonElement).click());
    const preview = document.querySelector('[aria-label="Aperçu du thème"]');
    expect(preview?.parentElement?.style.opacity).toBe("0");
    view.cleanup();
  });
});
