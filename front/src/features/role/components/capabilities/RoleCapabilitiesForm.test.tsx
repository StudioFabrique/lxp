import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { confirmChanges } from "../../../../components/UI/changes-confirmation/confirm-changes";
import { roleApi } from "../../api/role.api";
import RoleCapabilitiesForm from "./RoleCapabilitiesForm";

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock(
  "../../../../components/UI/changes-confirmation/confirm-changes",
  () => ({ confirmChanges: vi.fn().mockResolvedValue(true) }),
);

vi.mock("../../api/role.api", () => ({
  roleApi: {
    mutations: {
      updatePermissions: vi.fn().mockResolvedValue({ message: "ok" }),
    },
  },
}));

vi.mock("../../../../rbac/AbilityProvider", async () => {
  const { createContext } = await import("react");
  return { AbilityContext: createContext({ can: () => true }) };
});

vi.mock("../../../../components/headers/PageHeader", () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe("RoleCapabilitiesForm", () => {
  let root: Root | undefined;
  let container: HTMLDivElement;

  const render = (locked = false) => {
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    act(() =>
      root?.render(
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter>
            <RoleCapabilitiesForm
              role={{
                _id: "role-id",
                role: "tutor",
                label: "Tuteur",
                rank: 2,
                protection: locked ? 2 : 0,
              }}
              permissions={["update:parcours", "read:quiz"]}
            />
          </MemoryRouter>
        </QueryClientProvider>,
      ),
    );
  };

  const checkbox = (label: string) => {
    const element = [...container.querySelectorAll("label")].find(
      (item) => item.textContent === label,
    );
    return container.querySelector<HTMLInputElement>(
      `[id="${element?.htmlFor}"]`,
    )!;
  };

  afterEach(() => {
    act(() => root?.unmount());
    container.remove();
    vi.clearAllMocks();
  });

  it("reflète les droits accordés et partiels du rôle", () => {
    render();

    expect(checkbox("Modifier et publier des parcours").checked).toBe(true);
    expect(checkbox("Répondre aux quiz").indeterminate).toBe(true);
    expect(checkbox("Gérer les groupes").checked).toBe(false);
  });

  it("n'envoie que les capacités modifiées", async () => {
    render();

    act(() => checkbox("Modifier et publier des parcours").click());
    act(() => checkbox("Voir la progression et les statistiques").click());
    await act(async () => {
      container.querySelector("form")?.requestSubmit();
    });

    await vi.waitFor(() =>
      expect(roleApi.mutations.updatePermissions).toHaveBeenCalledWith(
        "role-id",
        { grant: ["read:stats"], revoke: ["update:parcours"] },
      ),
    );
  });

  it("récapitule les changements et n'enregistre rien sans confirmation", async () => {
    vi.mocked(confirmChanges).mockResolvedValueOnce(false);
    render();

    act(() => checkbox("Gérer les groupes").click());
    await act(async () => {
      container.querySelector("form")?.requestSubmit();
    });

    await vi.waitFor(() =>
      expect(confirmChanges).toHaveBeenCalledWith([
        { label: "Gérer les groupes", before: "Refusé", after: "Accordé" },
      ]),
    );
    expect(roleApi.mutations.updatePermissions).not.toHaveBeenCalled();
  });

  it("empêche toute modification d'un rôle verrouillé", () => {
    render(true);

    expect(checkbox("Gérer les groupes").disabled).toBe(true);
    expect(container.querySelector('button[type="submit"]')).toBeNull();
  });

  it("propose de dupliquer un rôle verrouillé et explique pourquoi", () => {
    render(true);

    expect(container.textContent).toContain("ne sont pas modifiables");
    expect(container.textContent).toContain("Dupliquer ce rôle");
  });

  it("ne propose pas de duplication pour un rôle modifiable", () => {
    render(false);

    expect(container.textContent).not.toContain("Dupliquer ce rôle");
  });
});
