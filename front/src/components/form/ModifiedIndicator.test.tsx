import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useForm } from "react-hook-form";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import FormInput from "./FormInput";
import ModifiedFieldsProvider from "./ModifiedFieldsProvider";

type Values = { title: string };
const EditForm = ({ enabled }: { enabled?: boolean }) => {
  const form = useForm<Values>({ defaultValues: { title: "Initial" } });
  return (
    <ModifiedFieldsProvider control={form.control} enabled={enabled}>
      <FormInput label="Titre" name="title" register={form.register} />
      <button type="button" onClick={() => form.reset(form.getValues())}>
        Enregistrer
      </button>
    </ModifiedFieldsProvider>
  );
};

describe("ModifiedIndicator", () => {
  let container: HTMLDivElement;
  let root: Root;
  const dot = () => container.querySelector("label [data-modified-indicator]");
  const type = (value: string) =>
    act(async () => {
      const input = container.querySelector("input") as HTMLInputElement;
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set?.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it("apparaît à la modification et disparaît au retour à la valeur enregistrée", async () => {
    await act(async () => root.render(<EditForm />));
    expect(dot()).toBeNull();

    await type("Nouveau");
    expect(dot()?.getAttribute("data-tip")).toBe("Ancienne valeur : Initial");

    await type("Initial");
    expect(dot()).toBeNull();
  });

  it("disparaît une fois la nouvelle valeur enregistrée", async () => {
    await act(async () => root.render(<EditForm />));
    await type("Nouveau");

    await act(async () => container.querySelector("button")?.click());
    expect(dot()).toBeNull();
  });

  it("reste absent en création", async () => {
    await act(async () => root.render(<EditForm enabled={false} />));
    await type("Nouveau");
    expect(dot()).toBeNull();
  });
});
