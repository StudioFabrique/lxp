import { useContext } from "react";
import { createPortal } from "react-dom";
import { useIsMobile } from "../../hooks/useMediaQuery";
import { useMobileHeaderActions } from "../../hooks/useMobileHeaderActions";
import { AbilityContext } from "../../rbac/AbilityProvider";
import type { AppAction, AppSubject } from "../../rbac/ability";
import { cn } from "../../utils/cn";
import HeaderActionButton from "./HeaderActionButton";
import HeaderActionsMenu from "./HeaderActionsMenu";
import type { HeaderAction } from "./header-actions";

type Props = {
  actions: HeaderAction[];
  className?: string;
  /** Repère `data-chatbot-target` posé sur le bouton unique ou sur le bouton du menu. */
  "data-chatbot-target"?: string;
};

/**
 * Actions d'un en-tête de page : un bouton s'il n'y en a qu'une, un menu « Actions rapides » au-delà.
 * Le compte porte sur les actions réellement autorisées pour l'utilisateur.
 * Sur mobile, le tiroir de la barre du haut est déjà le menu : les actions s'y affichent à plat.
 * Elles y sont déposées ici même, car ce composant n'est pas toujours rendu par l'en-tête de page.
 */
const HeaderActions = ({
  actions,
  className,
  "data-chatbot-target": chatbotTarget,
}: Props) => {
  const ability = useContext(AbilityContext);
  const isMobile = useIsMobile();
  const headerActions = useMobileHeaderActions();

  const visibleActions = actions.filter(
    ({ hidden, permission }) =>
      !hidden &&
      (!permission ||
        ability.can(permission.action as AppAction, permission.object as AppSubject)),
  );

  if (visibleActions.length === 0) return null;

  if (isMobile && headerActions !== null) {
    return headerActions.container
      ? createPortal(
          <ul className="flex w-full flex-col gap-2" aria-label="Actions de la page">
            {visibleActions.map((action) => (
              <li key={action.label}>
                <HeaderActionButton action={action} />
              </li>
            ))}
          </ul>,
          headerActions.container,
        )
      : null;
  }

  if (visibleActions.length === 1) {
    return (
      <div className={cn("flex shrink-0", className)} data-chatbot-target={chatbotTarget}>
        <HeaderActionButton action={visibleActions[0]} />
      </div>
    );
  }

  return (
    <HeaderActionsMenu
      actions={visibleActions}
      className={className}
      chatbotTarget={chatbotTarget}
    />
  );
};

export default HeaderActions;
