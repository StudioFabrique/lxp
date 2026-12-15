import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot } from "react-dom/client";
import toast from "react-hot-toast";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { AuthContext } from "../../../store/AuthProvider";
import { notificationApi } from "../api/notification.api";
import type { Editor } from "@tiptap/core";
import { docToText, textToDoc } from "../editor/variable-text";
import MessageForm from "./MessageForm";

vi.mock("../api/notification.api", async (importOriginal) => {
  const original = await importOriginal<typeof import("../api/notification.api")>();
  return {
    ...original,
    notificationApi: {
      recipients: vi.fn(async () => [
        { id: "u1", name: "Camille Durand", firstname: "Camille", lastname: "Durand" },
      ]),
      templates: vi.fn(async () => [
        { id: 1, name: "Relance", subject: "Modèle", body: "Texte", isShared: true, canManage: false },
      ]),
      send: vi.fn(async () => ({ id: 1, recipientCount: 1 })),
      preview: vi.fn(async () => ({ subject: "Rappel {{nom}}", html: "<p>Bonjour Camille</p>"})),
    },
  };
});

vi.mock("react-hot-toast", () => ({ default: { error: vi.fn(), success: vi.fn() } }));

const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 20)));

describe("MessageForm", () => {
  it("n'envoie qu'après validation puis confirmation, variables insérées comprises", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    act(() =>
      root.render(
        <QueryClientProvider client={new QueryClient()}>
          <AuthContext.Provider
            value={{ user: { firstname: "a", lastname: "b" } } as React.ContextType<typeof AuthContext>}
          >
            <MemoryRouter>
              <MessageForm groups={[]} />
            </MemoryRouter>
          </AuthContext.Provider>
        </QueryClientProvider>,
      ),
    );
    await settle();
    // Objet puis message : le premier éditeur est l'objet, le dernier le message.
    const editors = () =>
      [...container.querySelectorAll(".ProseMirror")].map(
        (element) => (element as unknown as { editor: Editor }).editor,
      );
    const editor = () => editors()[1];
    const editorText = () => docToText(editor().getJSON());
    const button = (label: string) =>
      [...container.querySelectorAll("button")].find((item) => item.textContent?.trim().startsWith(label))!;
    // Le bouton d'envoi est dans l'en-tête de la page : on soumet le formulaire directement.
    const submit = () => ({
      click: () => container.querySelector<HTMLFormElement>("form")!.requestSubmit(),
    });

    // Consulter et appliquer un modèle ne soumet pas le formulaire.
    act(() => button("Choisir le modèle").click());
    await settle();
    await act(async () => button("Utiliser").click());
    await settle();
    expect(editorText()).toBe("Texte");
    expect(toast.error).not.toHaveBeenCalled();

    await act(async () => submit().click());
    await settle();
    expect(toast.error).toHaveBeenCalledWith("Choisissez au moins un destinataire.");
    expect(container.textContent).not.toContain("Choisissez au moins un destinataire.");
    expect(notificationApi.send).not.toHaveBeenCalled();

    // Annuler dans le panneau ne retient aucune sélection ; valider la reporte.
    const check = () =>
      act(() => container.querySelector<HTMLInputElement>('input[aria-label="Sélectionner Camille Durand"]')!.click());
    act(() => button("Étudiants").click());
    await settle();
    check();
    await act(async () => button("Annuler").click());
    expect(container.textContent).not.toContain("sélectionnés :");

    act(() => button("Étudiants").click());
    await settle();
    check();
    await act(async () => button("Valider").click());
    await settle();
    expect(container.textContent).toContain("Étudiants sélectionnés : 1");
    expect(notificationApi.send).not.toHaveBeenCalled();

    act(() => {
      editors()[0].chain().setContent(textToDoc("Rappel {{nom}}")).run();
    });
    // L'objet affiche aussi ses variables en pastilles.
    expect(container.querySelector('[data-variable="nom"]')).not.toBeNull();
    act(() => {
      editor().chain().setContent(textToDoc("Bonjour ")).focus("end").run();
    });
    act(() => button("Prénom du destinataire").click());
    expect(editorText()).toBe("Bonjour {{prenom}}");
    // La variable s'affiche comme une pastille, sans compteur.
    expect(container.querySelector('[data-variable="prenom"]')!.textContent).toBe("Prénom du destinataire");
    act(() => button("Nom de l'organisme").click());
    // Alignement du texte : « gauche » par défaut, un clic pour centrer.
    expect(container.querySelector('button[aria-label="Aligner le texte à gauche"]')!.getAttribute("aria-pressed")).toBe("true");
    act(() => container.querySelector<HTMLButtonElement>('button[aria-label="Centrer le texte"]')!.click());
    expect(container.querySelector('button[aria-label="Centrer le texte"]')!.getAttribute("aria-pressed")).toBe("true");

    await act(async () => submit().click());
    await settle();
    expect(notificationApi.send).not.toHaveBeenCalled();
    expect(notificationApi.preview).toHaveBeenCalledExactlyOnceWith({
      audience: "students",
      subject: "Rappel {{nom}}",
      body: "Bonjour {{prenom}}{{organisation}}",
      align: "center",
      recipientIds: ["u1"],
    });
    expect(container.querySelector("iframe")!.getAttribute("srcdoc")).toBe("<p>Bonjour Camille</p>");
    expect(container.querySelector("iframe")!.getAttribute("sandbox")).toBe("");

    const confirm = [...container.querySelectorAll("dialog button")].find(
      (item) => item.textContent === "Envoyer",
    ) as HTMLButtonElement;
    await act(async () => confirm.click());
    await settle();
    expect(notificationApi.send).toHaveBeenCalledExactlyOnceWith({
      audience: "students",
      recipientIds: ["u1"],
      subject: "Rappel {{nom}}",
      body: "Bonjour {{prenom}}{{organisation}}",
      align: "center",
    });

    act(() => root.unmount());
    container.remove();
  });
});
