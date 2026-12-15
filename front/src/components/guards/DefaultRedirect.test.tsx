import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import { AuthContext } from "../../store/AuthProvider";
import { DEFAULT_DEMO_CONFIG, DemoContext } from "../../store/DemoContext";
import { onboardingApi } from "../../features/auth/api/onboarding.api";
import DefaultRedirect from "./DefaultRedirect";

vi.mock("../../features/auth/api/onboarding.api", () => ({
  onboardingApi: { getSetupStatus: vi.fn() },
}));

const getSetupStatus = vi.mocked(onboardingApi.getSetupStatus);

let container: HTMLDivElement;
let root: Root;

const renderAtRoot = async ({ demoMode = false, isLoggedIn = false } = {}) => {
  await act(async () => {
    root.render(
      <DemoContext value={{ ...DEFAULT_DEMO_CONFIG, demoMode, isConfigLoaded: true }}>
        <AuthContext value={{ isLoggedIn, isAppInitialized: true } as never}>
          <MemoryRouter initialEntries={["/"]}>
            <Routes>
              <Route path="/login" element={<p>page-connexion</p>} />
              <Route path="/init" element={<p>page-premier-admin</p>} />
              <Route path="/demo" element={<p>page-demo</p>} />
              <Route path="*" element={<DefaultRedirect />} />
            </Routes>
          </MemoryRouter>
        </AuthContext>
      </DemoContext>,
    );
  });
  return container.textContent;
};

describe("DefaultRedirect", () => {
  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    getSetupStatus.mockReset();
    container = document.createElement("div");
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  });

  it("mène directement à /init sans administrateur", async () => {
    getSetupStatus.mockResolvedValue({ hasAdmins: false, activationTokenTtlMinutes: 30 });
    expect(await renderAtRoot()).toBe("page-premier-admin");
  });

  it("mène à /login quand un administrateur existe", async () => {
    getSetupStatus.mockResolvedValue({ hasAdmins: true, activationTokenTtlMinutes: 30 });
    expect(await renderAtRoot()).toBe("page-connexion");
  });

  it("mène à /login si le statut est illisible", async () => {
    getSetupStatus.mockRejectedValue(new Error("indisponible"));
    expect(await renderAtRoot()).toBe("page-connexion");
  });

  it("ne lit pas le statut pour une session ouverte", async () => {
    expect(await renderAtRoot({ isLoggedIn: true })).toBe("page-connexion");
    expect(getSetupStatus).not.toHaveBeenCalled();
  });

  it("mène à /demo sur l'instance de démonstration", async () => {
    expect(await renderAtRoot({ demoMode: true })).toBe("page-demo");
    expect(getSetupStatus).not.toHaveBeenCalled();
  });
});
