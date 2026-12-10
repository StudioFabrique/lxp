"use client";

import { JSX } from "react";

const isMac =
  typeof window !== "undefined"
    ? navigator.platform.toUpperCase().includes("MAC")
    : false;

export const ShortcutKey = ({ children }: { children: string }): JSX.Element => {
  const className = "kbd kbd-xs font-semibold text-base-content/60";

  if (children === "Mod") {
    return <kbd className={className}>{isMac ? "⌘" : "Ctrl"}</kbd>; // ⌃
  }

  if (children === "Shift") {
    return <kbd className={className}>⇧</kbd>;
  }

  if (children === "Alt") {
    return <kbd className={className}>{isMac ? "⌥" : "Alt"}</kbd>;
  }

  return <kbd className={className}>{children}</kbd>;
};
