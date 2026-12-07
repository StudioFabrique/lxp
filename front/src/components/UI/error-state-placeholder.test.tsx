import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import ErrorStatePlaceholder from "./error-state-placeholder";

describe("ErrorStatePlaceholder", () => {
  it.each([false, true])("annonce l'erreur sans bandeau rouge (compact : %s)", (compact) => {
    const markup = renderToStaticMarkup(
      <ErrorStatePlaceholder title="Chargement impossible" onRetry={vi.fn()} compact={compact} />,
    );

    expect(markup).toContain('role="alert"');
    expect(markup).toContain("Chargement impossible");
    expect(markup).toContain("Réessayer");
    expect(markup).not.toContain("alert-error");
  });

  it("n'affiche pas de bouton sans reprise possible", () => {
    expect(renderToStaticMarkup(<ErrorStatePlaceholder title="Erreur" />)).not.toContain("<button");
  });
});
