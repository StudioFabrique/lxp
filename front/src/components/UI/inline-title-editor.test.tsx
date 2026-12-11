import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import InlineTitleEditor from "./inline-title-editor";

let root: Root | null = null;
let container: HTMLDivElement;

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  container.remove();
});

const render = (props: { initialTitle: string; onEmpty?: () => void }) => {
  const onSave = vi.fn();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() =>
    root?.render(
      <InlineTitleEditor label="Titre du cours" onSave={onSave} {...props} />,
    ),
  );
  return onSave;
};

const save = () =>
  act(async () => {
    container
      .querySelector<HTMLButtonElement>(
        'button[aria-label="Enregistrer le titre"]',
      )
      ?.click();
  });

describe("InlineTitleEditor", () => {
  it("enregistre le titre sans ses espaces superflus", async () => {
    const onSave = render({ initialTitle: "  Introduction  " });

    await save();

    expect(onSave).toHaveBeenCalledWith("Introduction");
  });

  it("enregistre avec la touche Entrée", async () => {
    const onSave = render({ initialTitle: "Introduction" });

    await act(async () => {
      container
        .querySelector("input")
        ?.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
        );
    });

    expect(onSave).toHaveBeenCalledWith("Introduction");
  });

  it("signale un titre vide sans l'enregistrer", async () => {
    const onSave = render({ initialTitle: "   " });

    await save();

    expect(onSave).not.toHaveBeenCalled();
    expect(
      container.querySelector("input")?.getAttribute("aria-invalid"),
    ).toBe("true");
  });

  it("prévient l'appelant d'un titre vide", async () => {
    const onEmpty = vi.fn();
    const onSave = render({ initialTitle: "", onEmpty });

    await save();

    expect(onEmpty).toHaveBeenCalledOnce();
    expect(onSave).not.toHaveBeenCalled();
  });
});
