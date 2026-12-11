import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, it, vi } from "vitest";

import { parcoursApi } from "../../../api/parcours.api";
import { useParcoursEdit } from "../../../hooks/useParcoursEdit";
import ParcoursPreviewModules from "../preview/parcours-preview-modules.component";
import ModuleComponent from "./module";

const module = { id: 7, title: "Module illustré", description: "Description", duration: 10, quizInstructions: "", contacts: [], bonusSkills: [], skills: [], thumb: null };

vi.mock("../../../../../components/guards/PermissionGuard", () => ({ default: ({ children }: { children: ReactNode }) => children }));
vi.mock("../../../hooks/useParcoursModules", () => ({ useParcoursModules: () => ({ modules: [module] }) }));
vi.mock("../../../hooks/useParcoursQuery", () => ({ useParcoursQuery: () => ({ data: undefined, isLoading: false, error: null }) }));
vi.mock("../../../api/parcours.api", () => ({
  parcoursApi: { queries: { getModules: vi.fn() }, mutations: {} },
}));

function Page() {
  const { actualStep, updateStep, setModuleFormOpened } = useParcoursEdit();
  return actualStep.id === 4
    ? <ModuleComponent setModuleFormOpened={setModuleFormOpened} />
    : <ParcoursPreviewModules onEdit={updateStep} />;
}

it("met en évidence le module depuis l’aperçu du parcours, sans ouvrir son formulaire", async () => {
  HTMLDialogElement.prototype.showModal ??= function () {};
  HTMLDialogElement.prototype.close ??= function () {};
  const scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  vi.mocked(parcoursApi.queries.getModules).mockResolvedValue({
    modules: [module],
    parcoursData: { id: 12, formationId: 1, contacts: [], bonusSkills: [] },
  });
  const router = createMemoryRouter(
    [{ path: "/admin/parcours/edit/:id", element: <Page /> }],
    { initialEntries: ["/admin/parcours/edit/12?step=7"] },
  );
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => root.render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  ));

  await act(async () => container.querySelector<HTMLAnchorElement>('[aria-label="Modifier le module Module illustré"]')?.click());
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });

  expect(scrollIntoView.mock.contexts).toContain(document.getElementById("parcours-module-7"));
  expect(router.state.location.search).toBe("?step=4&moduleId=7");
  expect(document.body.textContent).not.toContain("Informations générales");
  act(() => root.unmount());
  container.remove();
});
