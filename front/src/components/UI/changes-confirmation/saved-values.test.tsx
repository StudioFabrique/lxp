import { act, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";

import { describeChanges } from "./describe-changes";

describe("valeurs de référence d'un formulaire chargé après son affichage", () => {
  it("compare la saisie aux données passées à `reset`", async () => {
    const onChanges = vi.fn();
    const Form = ({ loaded }: { loaded?: string }) => {
      const form = useForm({ defaultValues: { title: "" } });
      const { reset } = form;
      useEffect(() => {
        if (loaded) reset({ title: loaded });
      }, [loaded, reset]);
      return (
        <form
          onSubmit={form.handleSubmit((values) =>
            onChanges(
              describeChanges(form.formState.defaultValues, values, {
                title: "Titre",
              }),
            ),
          )}
        >
          <input {...form.register("title")} />
        </form>
      );
    };
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => root.render(<Form />));
    await act(async () => root.render(<Form loaded="Enregistré" />));
    await act(async () => {
      const input = container.querySelector("input") as HTMLInputElement;
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set?.call(input, "Saisi");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => container.querySelector("form")?.requestSubmit());

    expect(onChanges).toHaveBeenCalledWith([
      { label: "Titre", before: "Enregistré", after: "Saisi" },
    ]);

    act(() => root.unmount());
    container.remove();
  });
});
