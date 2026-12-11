import { act } from "react";
import { createRoot } from "react-dom/client";
import { createMemoryRouter, Outlet, RouterProvider } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { skipUnsavedChangesWarning } from "./unsaved-changes";
import UnsavedChangesGuard from "./UnsavedChangesGuard";
import { useExitPrompt } from "./useExitPrompt";
import { useUnsavedChanges } from "./useUnsavedChanges";

let pending = true;

function PromptPage() {
  useExitPrompt(({ leave }) => (
    <button type="button" onClick={leave}>Partir quand même</button>
  ));
  return <p>Présentation</p>;
}

function EditPage() {
  useUnsavedChanges(() =>
    pending ? [{ label: "Titre", before: "Ancien", after: "Nouveau" }] : [],
  );
  return <p>Formulaire</p>;
}

async function render() {
  const router = createMemoryRouter(
    [
      {
        element: (
          <>
            <Outlet />
            <UnsavedChangesGuard />
          </>
        ),
        children: [
          { path: "/", element: <EditPage /> },
          { path: "/ailleurs", element: <p>Autre page</p> },
          { path: "/admin/presentation", element: <PromptPage /> },
          { path: "/admin/user", element: <p>Utilisateurs</p> },
          { path: "/login", element: <p>Connexion</p> },
        ],
      },
    ],
    { initialEntries: ["/"] },
  );
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(<RouterProvider router={router} />));
  cleanup = () => {
    act(() => root.unmount());
    container.remove();
  };
  return { router, container };
}

let cleanup = () => {};
afterEach(() => {
  cleanup();
  pending = true;
});

const click = (container: HTMLElement, label: string) =>
  act(async () => {
    Array.from(container.querySelectorAll("button"))
      .find((button) => button.textContent === label)
      ?.click();
  });

describe("modifications non enregistrées", () => {
  it("retient la navigation, montre les changements et permet de rester", async () => {
    const { router, container } = await render();
    await act(async () => router.navigate("/ailleurs"));
    expect(container.textContent).toContain("Quitter sans enregistrer ?");
    expect(container.textContent).toContain("Ancien");
    expect(container.textContent).toContain("Nouveau");

    await click(container, "Rester sur la page");
    expect(router.state.location.pathname).toBe("/");
    expect(container.textContent).toContain("Formulaire");
  });

  it("quitte la page après confirmation", async () => {
    const { router, container } = await render();
    await act(async () => router.navigate("/ailleurs"));
    await click(container, "Quitter sans enregistrer");
    expect(router.state.location.pathname).toBe("/ailleurs");
  });

  it("demande la confirmation propre à une vue avant de la quitter", async () => {
    pending = false;
    const { router, container } = await render();
    await act(async () => router.navigate("/admin/presentation"));
    await act(async () => router.navigate("/admin/user"));
    expect(router.state.location.pathname).toBe("/admin/presentation");

    await click(container, "Partir quand même");
    expect(router.state.location.pathname).toBe("/admin/user");
  });

  it("ne retient pas la sortie vers la connexion", async () => {
    pending = false;
    const { router } = await render();
    await act(async () => router.navigate("/admin/presentation"));
    await act(async () => router.navigate("/login"));
    expect(router.state.location.pathname).toBe("/login");
  });

  it("laisse partir sans changement", async () => {
    pending = false;
    const { router } = await render();
    await act(async () => router.navigate("/ailleurs"));
    expect(router.state.location.pathname).toBe("/ailleurs");
  });

  it("ne retient pas la redirection qui suit un enregistrement", async () => {
    const { router } = await render();
    skipUnsavedChangesWarning();
    await act(async () => router.navigate("/ailleurs"));
    expect(router.state.location.pathname).toBe("/ailleurs");
  });
});
