import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import NoPublishedParcours from "./NoPublishedParcours";

const render = (ids: number[]) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <NoPublishedParcours drafts={ids.map((id) => ({ id, title: `Parcours ${id}` }))} />
    </MemoryRouter>,
  );

describe("NoPublishedParcours", () => {
  it("mène à l'aperçu du seul brouillon", () => {
    const host = document.createElement("div");
    host.innerHTML = render([4]);
    const link = host.querySelector("a");
    expect(link?.textContent).toBe("Publiez");
    expect(link?.getAttribute("href")).toBe("/admin/parcours/edit/4?step=7");
  });

  it("propose chaque brouillon quand il y en a plusieurs", () => {
    const markup = render([4, 5]);
    expect(markup).toContain('href="/admin/parcours/edit/4?step=7"');
    expect(markup).toContain('href="/admin/parcours/edit/5?step=7"');
  });

  it("n'affiche aucun lien sans brouillon à gérer", () => {
    expect(render([])).not.toContain("<a ");
  });
});
