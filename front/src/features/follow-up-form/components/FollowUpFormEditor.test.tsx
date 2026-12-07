import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import FollowUpFormEditor from "./FollowUpFormEditor";
import { toFormValues } from "../follow-up-form.schema";

vi.mock("../../../components/guards/PermissionGuard", () => ({
  default: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("../../../components/buttons/FloatingBottomNavigation", () => ({
  default: ({ endActions }: { endActions: React.ReactNode }) => <div>{endActions}</div>,
}));

let root: Root | null = null;

const render = (onSubmit: () => void) => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() =>
    root?.render(
      <MemoryRouter>
        <FollowUpFormEditor
          parcours={{
            id: 1,
            title: "Parcours",
            endDate: "2027-04-02T00:00:00.000Z",
            formation: { id: 2, title: "Formation" },
          }}
          defaultValues={toFormValues()}
          submitLabel="Créer le formulaire"
          permission="write"
          isSaving={false}
          onSubmit={onSubmit}
        />
      </MemoryRouter>,
    ),
  );
  return container;
};

const submit = (container: HTMLElement) =>
  act(async () => {
    container.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
  });

const type = (element: HTMLInputElement | HTMLTextAreaElement, value: string) =>
  act(async () => {
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), "value")!.set!;
    setter.call(element, value);
    element.dispatchEvent(new Event("input", { bubbles: true }));
  });

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = "";
});

describe("FollowUpFormEditor", () => {
  it("règle le délai d'envoi avec le curseur", async () => {
    const onSubmit = vi.fn();
    const container = render(onSubmit);

    expect(container.textContent).not.toContain("Choisir les destinataires");
    expect(container.textContent).toContain("Envoi : Dès la fin du parcours");
    expect(container.textContent).toContain("Date de fin du parcours : 02/04/2027");
    expect(container.querySelector('input[type="range"]')).toBeNull();

    const [, deferred] = container.querySelectorAll<HTMLInputElement>('input[name$="-timing"]');
    await act(async () => deferred.click());
    expect(container.textContent).toContain("Envoi : 1 semaine après");

    await type(container.querySelector<HTMLInputElement>('input[type="range"]')!, "4");
    expect(container.textContent).toContain("Envoi : 2 mois après");

    await type(container.querySelector("textarea")!, "Question ?");
    await submit(container);
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ sendDelay: "2m" }));
  });

  it("n'envoie rien tant que la question est vide", async () => {
    const onSubmit = vi.fn();
    const container = render(onSubmit);

    await type(container.querySelector("textarea")!, "   ");
    await submit(container);

    expect(onSubmit).not.toHaveBeenCalled();
    expect(container.textContent).toContain("Renseignez la question.");
  });

  it("envoie une question libre sans choix", async () => {
    const onSubmit = vi.fn();
    const container = render(onSubmit);

    await type(container.querySelector("textarea")!, " Qu'avez-vous retenu ? ");
    await submit(container);

    expect(onSubmit).toHaveBeenCalledWith({
      sendDelay: "immediate",
      questions: [{ label: "Qu'avez-vous retenu ?", type: "free", choices: [] }],
    });
  });

  it("ajoute des questions avec le bouton plus et permet de les retirer", async () => {
    const onSubmit = vi.fn();
    const container = render(onSubmit);
    const click = (label: string) =>
      act(async () => {
        [...container.querySelectorAll("button")]
          .find((button) => (button.getAttribute("aria-label") ?? button.textContent) === label)!
          .click();
      });

    expect(container.querySelector('button[aria-label="Supprimer la question 1"]')).toBeNull();
    await click("Ajouter une question");
    await click("Ajouter une question");
    await click("Supprimer la question 2");

    const [first, second] = container.querySelectorAll("textarea");
    await type(first, "Première ?");
    await type(second, "Seconde ?");
    await submit(container);

    expect(onSubmit).toHaveBeenCalledWith({
      sendDelay: "immediate",
      questions: [
        { label: "Première ?", type: "free", choices: [] },
        { label: "Seconde ?", type: "free", choices: [] },
      ],
    });
  });

  it("ouvre les choix dans un drawer à la sélection du QCM", async () => {
    const container = render(vi.fn());
    const drawer = () => container.querySelector<HTMLInputElement>('input.drawer-toggle[id$="-choices"]');

    expect(drawer()).toBeNull();
    await act(async () => {
      container.querySelector<HTMLInputElement>('input[value="choice"]')!.click();
    });
    expect(drawer()?.checked).toBe(true);

    await act(async () => {
      [...container.querySelectorAll("button")]
        .filter((button) => button.textContent === "Terminer")
        .pop()!
        .click();
    });
    expect(drawer()?.checked).toBe(false);
  });

  it("exige des choix renseignés et distincts pour un QCM", async () => {
    const onSubmit = vi.fn();
    const container = render(onSubmit);

    await type(container.querySelector("textarea")!, "Satisfait ?");
    await act(async () => {
      container.querySelector<HTMLInputElement>('input[value="choice"]')!.click();
    });
    await submit(container);
    expect(onSubmit).not.toHaveBeenCalled();

    const [first, second] = container.querySelectorAll<HTMLInputElement>('input[aria-label^="Choix"]');
    await type(first, "Oui");
    await type(second, "oui");
    await submit(container);
    expect(container.textContent).toContain("Ce choix est déjà proposé.");

    await type(second, "Non");
    await submit(container);
    expect(onSubmit).toHaveBeenCalledWith({
      sendDelay: "immediate",
      questions: [{ label: "Satisfait ?", type: "choice", choices: ["Oui", "Non"] }],
    });
  });
});
