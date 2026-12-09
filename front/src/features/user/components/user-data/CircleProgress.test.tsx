import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import CircleProgress from "./CircleProgress";

describe("CircleProgress", () => {
  it("expose la valeur bornée et dessine l'arc", () => {
    const markup = renderToStaticMarkup(<CircleProgress value={140} label="Test" />);
    expect(markup).toContain('aria-valuenow="100"');
    expect(markup).toContain("stroke-dashoffset");
  });

  it("ne dessine pas d'arc à 0 %, seule la piste reste", () => {
    const markup = renderToStaticMarkup(<CircleProgress value={0} label="Test" />);
    expect(markup).toContain('aria-valuenow="0"');
    expect(markup).not.toContain("stroke-dashoffset");
    expect(markup).toContain("stroke-base-300");
  });
});
