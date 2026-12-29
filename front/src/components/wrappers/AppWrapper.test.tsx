// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { useRetractSidebar } from "../../hooks/useRetractSidebar";
import AppWrapper from "./AppWrapper";

vi.mock("../../features/intro-presentation/useIntroPresentation", () => ({
  useIntroPresentation: () => ({ sidebarPhase: "normal" }),
}));
vi.mock("../../hooks/useMediaQuery", () => ({ useIsMobile: () => false }));
vi.mock("../../store/VisualPreferences", () => ({
  useVisualPreferences: () => ({ animations: true }),
}));

vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

function FullScreenContent() {
  useRetractSidebar(true);
  return null;
}

describe("AppWrapper", () => {
  it("fait reculer la barre latérale pendant un contenu plein écran, animation d'entrée comprise", async () => {
    const container = document.createElement("div");
    const root = createRoot(container);

    await act(async () =>
      root.render(
        <MemoryRouter>
          <AppWrapper sidebar={<nav>Menu</nav>}>
            <FullScreenContent />
          </AppWrapper>
        </MemoryRouter>,
      ),
    );

    const aside = container.querySelector("aside")!;
    expect(aside.hasAttribute("inert")).toBe(true);
    expect(aside.classList.contains("md:-translate-x-[130%]")).toBe(true);
    // jsdom n'applique pas la cascade : une animation en `both` ou `forwards` figerait `translate` et annulerait le recul.
    expect(aside.className).not.toMatch(/app-sidebar-enter\S*_(both|forwards)\]/);

    await act(async () => root.unmount());
  });
});
