import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import StudentParcoursModal from "./StudentParcoursModal";

describe("StudentParcoursModal", () => {
  it("liste chaque parcours avec un lien vers son aperçu", () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <StudentParcoursModal
          parcours={[{ id: 3, title: "Promo 2026" }, { id: 8, title: "CDA 2027" }]}
          onClose={() => undefined}
        />
      </MemoryRouter>,
    );
    expect(markup).toContain("Promo 2026");
    expect(markup).toContain('href="/admin/parcours/view/3"');
    expect(markup).toContain('href="/admin/parcours/view/8"');
  });
});
