import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import { formatNumber } from "../../utils/helpers/format-number";
import StatBlock from "./stat-block";

const render = (element: React.ReactElement) => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(element));
  return {
    container,
    unmount: () => {
      act(() => root.unmount());
      container.remove();
    },
  };
};

describe("StatBlock", () => {
  it("formate les nombres, garde les textes tels quels et n'impose pas de hauteur minimale", () => {
    const { container, unmount } = render(
      <>
        <StatBlock label="Tokens" hint="Depuis le début" value={1234567} />
        <StatBlock label="Dernière analyse" value="09/12/2026 14:00:00" />
      </>,
    );

    expect(container.textContent).toContain(formatNumber(1234567));
    expect(container.textContent).toContain("Depuis le début");
    expect(container.textContent).toContain("09/12/2026 14:00:00");
    expect(container.innerHTML).not.toMatch(/min-h-/);
    unmount();
  });

  it("peut masquer son contenu aux lecteurs d'écran quand un bouton le décrit", () => {
    const { container, unmount } = render(
      <StatBlock label="Connexions" value={3} hideContentFromAssistiveTech>
        <button type="button">Voir le détail</button>
      </StatBlock>,
    );

    expect(container.querySelector('[aria-hidden="true"]')?.textContent).toContain("Connexions");
    expect(container.querySelector("button")).not.toBeNull();
    unmount();
  });
});
