import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import PreviewObjectives from "./preview-objectives";
import PreviewSkills from "./preview-skills";

describe("aperçu d'un parcours sans contenu", () => {
  it("signale l'absence d'objectifs", () => {
    const markup = renderToStaticMarkup(<PreviewObjectives objectives={[]} onEdit={vi.fn()} />);
    expect(markup).toContain("Aucun objectif renseigné pour ce parcours.");
  });

  it("signale l'absence de compétences", () => {
    const markup = renderToStaticMarkup(<PreviewSkills skills={[]} onEdit={vi.fn()} />);
    expect(markup).toContain("Aucune compétence renseignée pour ce parcours.");
  });
});
