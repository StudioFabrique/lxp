import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { highlightQuoted } from "./highlight-quoted";

describe("highlightQuoted", () => {
  it("ne met en valeur que ce qui est entre guillemets", () => {
    const markup = renderToStaticMarkup(
      <>
        {highlightQuoted("Supprimer le cours « Accueil » du module « Base »")}
      </>,
    );

    expect(markup.replace(/ class="[^"]*"/g, "")).toBe(
      "Supprimer le cours « <strong>Accueil</strong> » du module « <strong>Base</strong> »",
    );
  });

  it("laisse intact un titre sans guillemets", () => {
    expect(renderToStaticMarkup(<>{highlightQuoted("Publier")}</>)).toBe(
      "Publier",
    );
  });
});
