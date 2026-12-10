import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import ParcoursDraftNotice from "./parcours-draft-notice";

describe("ParcoursDraftNotice", () => {
  it("signale l'état non publié et propose la publication", () => {
    const html = renderToStaticMarkup(
      <ParcoursDraftNotice onPublish={() => {}} isPending={false} />,
    );

    expect(html).toContain("Non publié");
    expect(html).toContain("<button");
  });

  it("n'offre pas la publication sans le droit de publier", () => {
    const html = renderToStaticMarkup(<ParcoursDraftNotice isPending={false} />);

    expect(html).not.toContain("<button");
  });
});
