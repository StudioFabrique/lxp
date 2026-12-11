import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";

import EmailTemplateSettings from "./email-template-settings";

const click = (label: string) =>
  act(async () => {
    Array.from(document.querySelectorAll("button"))
      .find((button) => button.textContent?.trim() === label)
      ?.click();
  });

it("demande confirmation avant d’envoyer l’e-mail de test", async () => {
  const onSendTest = vi.fn();
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () =>
    root.render(
      <EmailTemplateSettings
        selectedTemplate="minimal"
        draftTemplate="minimal"
        instanceName="Organisme"
        website=""
        hasInstanceLogo={false}
        instanceColor="#ffffff"
        isOpen={false}
        isSaving={false}
        onOpen={vi.fn()}
        onClose={vi.fn()}
        onSelect={vi.fn()}
        onSave={vi.fn()}
        onSendTest={onSendTest}
      />,
    ),
  );

  await click("Envoyer un e-mail de test");
  expect(document.body.textContent).toContain("sera envoyé à l’adresse de votre compte");
  await click("Annuler");
  expect(onSendTest).not.toHaveBeenCalled();

  await click("Envoyer un e-mail de test");
  await click("Envoyer");
  expect(onSendTest).toHaveBeenCalledOnce();

  act(() => root.unmount());
  container.remove();
});
