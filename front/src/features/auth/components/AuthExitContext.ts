import { createContext } from "react";

export type AuthExit = {
  /** Vrai quand la découverte du rôle suit : la page d'authentification s'efface avant la redirection. */
  isAnimated: boolean;
  /** Joue la sortie ; la promesse se résout quand la page a disparu (tout de suite sans animation). */
  play: () => Promise<void>;
};

export const AuthExitContext = createContext<AuthExit>({
  isAnimated: false,
  play: () => Promise.resolve(),
});
