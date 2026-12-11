import type { PropsWithChildren } from "react";
import { Network } from "lucide-react";

import BoxWrapper from "../../components/wrappers/BoxWrapper";
import { cn } from "../../utils/cn";

/** Les enfants prennent la place des actions, à droite du titre. */
type Props = PropsWithChildren<{
  className?: string;
}>;

/** Titre de la présentation, avec la même présentation que les en-têtes de page. */
const IntroSceneHeading = ({ className, children }: Props) => (
  <BoxWrapper
    className={cn(
      "themed-page-header h-auto w-full flex-row items-center gap-3 px-4 py-4 text-left shadow-none",
      className,
    )}
  >
    <Network aria-hidden="true" className="size-7 shrink-0" />
    <div className={cn("min-w-0", children && "max-w-[60%] shrink-0")}>
      <h1
        id="intro-presentation-title"
        className="text-xl font-extrabold leading-tight text-balance"
      >
        Comment s'organisent vos contenus ?
      </h1>
      <p className="text-xs">De l’organisme de formation jusqu’aux activités.</p>
    </div>
    {/* Toujours sur la même ligne : les actions se resserrent plutôt que d'agrandir l'en-tête. */}
    {children ? <div className="ml-auto min-w-0">{children}</div> : null}
  </BoxWrapper>
);

export default IntroSceneHeading;
