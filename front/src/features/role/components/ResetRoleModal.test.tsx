import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { roleApi } from "../api/role.api";
import ResetRoleModal from "./ResetRoleModal";

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("../api/role.api", () => ({
  roleApi: { queries: { getPermissions: vi.fn() } },
}));

const role = {
  _id: "role-id",
  role: "student",
  label: "Apprenant",
  rank: 3,
  model: "apprenant",
  protection: 1,
  userCount: 0,
  countRead: 0,
  countWrite: 0,
  countUpdate: 0,
  countDelete: 0,
};

describe("ResetRoleModal", () => {
  let root: Root | undefined;
  let container: HTMLDivElement;

  const render = async (permissions: string[], modelPermissions: string[]) => {
    vi.mocked(roleApi.queries.getPermissions).mockResolvedValue({
      permissions,
      modelPermissions,
      ressources: { ressources: [] },
      role,
    });
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    await act(async () => {
      root?.render(
        <QueryClientProvider client={new QueryClient()}>
          <ResetRoleModal
            role={role}
            isPending={false}
            onConfirm={vi.fn()}
            onCancel={vi.fn()}
          />
        </QueryClientProvider>,
      );
    });
  };

  afterEach(() => {
    act(() => root?.unmount());
    container.remove();
  });

  it("liste les droits qui vont changer", async () => {
    await render(["update:parcours"], ["read:stats"]);

    await vi.waitFor(() =>
      expect(container.textContent).toContain(
        "Voir la progression et les statistiques",
      ),
    );
    expect(container.textContent).toContain("Modifier et publier des parcours");
    expect(container.textContent).not.toContain("Gérer les groupes");
  });

  it("ne propose pas de réinitialiser un rôle conforme à son modèle", async () => {
    await render(["read:stats"], ["read:stats"]);

    await vi.waitFor(() =>
      expect(container.textContent).toContain("correspondent déjà"),
    );
    expect(
      [...container.querySelectorAll("button")].map((item) => item.textContent),
    ).not.toContain("Réinitialiser");
  });
});
