import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import { AuthExitContext } from "../components/AuthExitContext";
import { useAuthExit } from "./useAuthExit";

const Probe = () => <p>{useAuthExit(true).canRedirect ? "redirige" : "attend"}</p>;

describe("sortie de la page d’authentification", () => {
  it("redirige tout de suite sans animation", async () => {
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(async () => root.render(<Probe />));
    expect(container.textContent).toBe("redirige");
    act(() => root.unmount());
  });

  it("attend la fin de l’animation avant de rediriger", async () => {
    let finish = () => {};
    const done = new Promise<void>((resolve) => { finish = resolve; });
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(async () =>
      root.render(
        <AuthExitContext value={{ isAnimated: true, play: () => done }}>
          <Probe />
        </AuthExitContext>,
      ),
    );
    expect(container.textContent).toBe("attend");
    await act(async () => finish());
    expect(container.textContent).toBe("redirige");
    act(() => root.unmount());
  });
});
