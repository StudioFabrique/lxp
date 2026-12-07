import { spawnSync } from "node:child_process";

type ClipboardRunner = (
  command: string,
  args: string[],
  input: string,
) => boolean;

const runClipboardCommand: ClipboardRunner = (command, args, input) =>
  spawnSync(command, args, {
    input,
    stdio: ["pipe", "ignore", "ignore"],
    timeout: 2000,
  }).status === 0;

const linuxCommands: [string, string[]][] = [
  ["wl-copy", []],
  ["xclip", ["-selection", "clipboard"]],
  ["xsel", ["--clipboard", "--input"]],
];

/** Retourne false si aucun outil de presse-papiers n'a pu copier le texte. */
export function copyToClipboard(
  text: string,
  platform: NodeJS.Platform = process.platform,
  run: ClipboardRunner = runClipboardCommand,
): boolean {
  const commands: [string, string[]][] =
    platform === "darwin"
      ? [["pbcopy", []]]
      : platform === "win32"
        ? [["clip", []]]
        : linuxCommands;

  return commands.some(([command, args]) => run(command, args, text));
}
