import { act } from "react";
import { createRoot } from "react-dom/client";
import { useForm } from "react-hook-form";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ModuleCreateFormValues } from "../../../parcours.schema";
import ModuleEditDrawer from "./ModuleEditDrawer";

const Harness = ({ isOpen, onCancel }: { isOpen: boolean; onCancel: () => void }) => {
  const { register, formState } = useForm<ModuleCreateFormValues>();
  return (
    <ModuleEditDrawer
      isOpen={isOpen}
      register={register}
      errors={formState.errors}
      isSubmitting={false}
      onSetFile={vi.fn()}
      onSubmit={vi.fn()}
      onCancel={onCancel}
    />
  );
};

describe("ModuleEditDrawer", () => {
  const container = document.createElement("div");
  let root: ReturnType<typeof createRoot>;

  const render = async (isOpen: boolean, onCancel = vi.fn()) => {
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => root.render(<Harness isOpen={isOpen} onCancel={onCancel} />));
  };

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
  });

  it("n'affiche le formulaire qu'à l'ouverture", async () => {
    await render(false);
    expect(document.querySelector("#module-form")).toBeNull();
  });

  it("annule la modification à la fermeture du panneau", async () => {
    const onCancel = vi.fn();
    await render(true, onCancel);
    expect(document.querySelector("#module-form")).not.toBeNull();

    await act(async () =>
      document.querySelector<HTMLButtonElement>('[aria-label="Fermer le panneau"]')?.click(),
    );

    expect(onCancel).toHaveBeenCalledOnce();
  });
});
