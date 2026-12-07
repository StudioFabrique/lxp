import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import FollowUpAnswersForm from "./FollowUpAnswersForm";

let root: Root | null = null;

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = "";
});

describe("FollowUpAnswersForm", () => {
  it("exige une réponse à chaque question puis envoie les valeurs choisies", async () => {
    const onSubmit = vi.fn();
    const container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() =>
      root?.render(
        <FollowUpAnswersForm
          questions={[
            { id: 1, label: "Choix ?", type: "choice", choices: ["Oui", "Non"] },
            { id: 2, label: "Note ?", type: "scale", choices: [] },
          ]}
          isSending={false}
          onSubmit={onSubmit}
        />,
      ),
    );
    const click = (selector: string) =>
      act(async () => container.querySelector<HTMLElement>(selector)!.click());

    expect(container.querySelector('input[value="0"]')).toBeNull();
    expect(container.querySelectorAll('input[name="answers.1.value"]')).toHaveLength(10);

    await click('button[type="submit"]');
    expect(onSubmit).not.toHaveBeenCalled();
    expect(container.textContent).toContain("Répondez à cette question.");

    await click('input[value="Non"]');
    await click('input[value="10"]');
    await click('button[type="submit"]');
    expect(onSubmit).toHaveBeenCalledWith([
      { questionId: 1, value: "Non" },
      { questionId: 2, value: "10" },
    ]);
  });
});
