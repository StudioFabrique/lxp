import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import IntroOrganisationFrame from "./IntroOrganisationFrame";

let root: Root | null = null;
let container: HTMLDivElement;

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  container.remove();
});

const render = (logoUrl: string | null, websiteUrl: string | null) => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() =>
    root?.render(
      <IntroOrganisationFrame
        name="ASFO Pyrénées"
        logoUrl={logoUrl}
        websiteUrl={websiteUrl}
      />,
    ),
  );
};

describe("IntroOrganisationFrame", () => {
  it("affiche le logo, le nom et le site sans son protocole", () => {
    render("/logo.png", "https://www.asfo.example/");

    expect(container.querySelector("img")?.getAttribute("src")).toBe(
      "/logo.png",
    );
    expect(container.textContent).toContain("ASFO Pyrénées");
    expect(container.textContent).toContain("www.asfo.example");
    expect(container.textContent).not.toContain("https://");
    const link = container.querySelector("a");
    expect(link?.getAttribute("href")).toBe("https://www.asfo.example/");
    expect(link?.getAttribute("target")).toBe("_blank");
    expect(link?.closest('[aria-hidden="true"]')).toBeNull();
  });

  it("affiche le nom seul sans logo ni site", () => {
    render(null, null);

    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("a")).toBeNull();
    expect(container.textContent).toContain("ASFO Pyrénées");
  });
});
