import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import TruncatedText from "./truncated-text";

let root: Root | null = null;

const render = (textWidth: number) => {
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(textWidth);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(100);
  const container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() =>
    root?.render(
      <MemoryRouter>
        <TruncatedText to="/parcours/1">Promo Réceptionniste</TruncatedText>
      </MemoryRouter>,
    ),
  );
  return container.firstElementChild!;
};

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("TruncatedText", () => {
  it("affiche le texte complet en tooltip et reste cliquable lorsqu'il est coupé", () => {
    const element = render(200);

    expect(element.getAttribute("data-tip")).toBe("Promo Réceptionniste");
    expect(element.classList.contains("tooltip")).toBe(true);
    expect(element.querySelector("a")?.getAttribute("href")).toBe("/parcours/1");
  });

  it("n'ajoute ni tooltip ni lien lorsque le texte tient en entier", () => {
    const element = render(100);

    expect(element.hasAttribute("data-tip")).toBe(false);
    expect(element.classList.contains("tooltip")).toBe(false);
    expect(element.querySelector("a")).toBeNull();
  });
});
