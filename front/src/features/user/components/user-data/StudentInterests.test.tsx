import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";

import type User from "../../../../utils/interfaces/user";
import StudentInterests from "./StudentInterests";

vi.mock("../../../profile/components/information/LinkPreview", () => ({
  default: ({ link }: { link: { url: string } }) => <a>{link.url}</a>,
}));

const student = {
  hobbies: ["Lecture", "Escalade", "Cuisine", "Voile"].map((title) => ({
    title,
  })),
  links: [{ url: "https://exemple.fr", type: "website" }],
} as unknown as User;

describe("StudentInterests", () => {
  it("montre les trois premières passions, puis tout dans une modale", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => root.render(<StudentInterests student={student} />));

    expect(container.textContent).toContain("Cuisine");
    expect(container.textContent).not.toContain("Voile");
    expect(container.textContent).toContain("https://exemple.fr");

    await act(async () => {
      Array.from(container.querySelectorAll("button"))
        .find((button) => button.textContent === "Voir plus (1)")
        ?.click();
    });
    expect(document.body.textContent).toContain("Voile");

    act(() => root.unmount());
    container.remove();
  });

  it("n'ajoute rien à la bannière sans passion ni lien", async () => {
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(async () =>
      root.render(<StudentInterests student={{} as User} />),
    );

    expect(container.innerHTML).toBe("");
    act(() => root.unmount());
  });
});
