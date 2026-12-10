import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import ParcoursDraftNotice from "./parcours-draft-notice";

describe("ParcoursDraftNotice", () => {
  it("signale l'état non publié, la publication restant dans les actions rapides", () => {
    const html = renderToStaticMarkup(<ParcoursDraftNotice />);

    expect(html).toContain("Non publié");
    expect(html).not.toContain("<button");
  });
});
