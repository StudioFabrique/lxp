import { describe, expect, it, jest } from "@jest/globals";
import { copyToClipboard } from "../copy-to-clipboard.ts";

describe("copyToClipboard", () => {
  it("utilise pbcopy sur macOS", () => {
    const run = jest.fn(
      (_command: string, _args: string[], _input: string) => true,
    );

    expect(copyToClipboard("cle", "darwin", run)).toBe(true);
    expect(run).toHaveBeenCalledWith("pbcopy", [], "cle");
  });

  it("essaie les outils Linux suivants après un échec", () => {
    const run = jest.fn(
      (command: string, _args: string[], _input: string) => command === "xclip",
    );

    expect(copyToClipboard("cle", "linux", run)).toBe(true);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("signale l'absence d'outil disponible", () => {
    expect(copyToClipboard("cle", "linux", () => false)).toBe(false);
  });
});
