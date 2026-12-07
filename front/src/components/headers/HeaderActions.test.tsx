import { PlusCircle } from "lucide-react";
import type { ContextType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import { AbilityContext } from "../../rbac/AbilityProvider";
import HeaderActions from "./HeaderActions";
import type { HeaderAction } from "./header-actions";

const createUser: HeaderAction = {
  label: "Créer un utilisateur",
  icon: PlusCircle,
  to: "/admin/user/add",
};
const createFormation: HeaderAction = {
  label: "Créer une formation",
  icon: PlusCircle,
  permission: { action: "write", object: "formation" },
};

const render = (actions: HeaderAction[], allowed = true) => {
  const ability = { can: () => allowed } as unknown as ContextType<typeof AbilityContext>;
  return renderToStaticMarkup(
    <MemoryRouter>
      <AbilityContext.Provider value={ability}>
        <HeaderActions actions={actions} />
      </AbilityContext.Provider>
    </MemoryRouter>,
  );
};

describe("HeaderActions", () => {
  it("affiche directement une action unique", () => {
    const markup = render([createUser]);

    expect(markup).toContain('href="/admin/user/add"');
    expect(markup).not.toContain("Actions rapides");
  });

  it("regroupe plusieurs actions dans un menu", () => {
    const markup = render([createUser, createFormation]);

    expect(markup).toContain("Actions rapides");
    expect(markup).toContain('aria-haspopup="menu"');
  });

  it("ne compte que les actions visibles et autorisées", () => {
    const markup = render(
      [createUser, createFormation, { ...createUser, label: "Masquée", hidden: true }],
      false,
    );

    expect(markup).toContain("Créer un utilisateur");
    expect(markup).not.toContain("Actions rapides");
    expect(markup).not.toContain("Créer une formation");
  });

  it("n'affiche rien sans action disponible", () => {
    expect(render([createFormation], false)).toBe("");
  });
});
