import { Inbox, type LucideIcon } from "lucide-react";
import { useRef, type PropsWithChildren } from "react";

import FadeWrapper from "../wrappers/FadeWrapper";
import BoxWrapper from "../wrappers/BoxWrapper";
import CursorGlowCard from "./cursor-glow-card";
import { cn } from "../../utils/cn";
import { useFillRemainingHeight } from "../../hooks/useFillRemainingHeight";

type EmptyStatePlaceholderProps = PropsWithChildren<{
  title: string;
  /** Explique la suite à donner (« Créez votre premier groupe pour… »). */
  description?: string;
  /** Illustration liée au contenu de la page ; `Inbox` par défaut. */
  icon?: LucideIcon;
  withBorder?: boolean;
  /** Dans les modales et panneaux, où la pleine hauteur serait disproportionnée. */
  compact?: boolean;
  /**
   * Occupe la hauteur du conteneur flex parent, au lieu de se régler sur le bas de la page.
   * Le message reste alors en haut.
   */
  fill?: boolean;
}>;

const EmptyStatePlaceholder = ({
  title,
  description,
  icon: PlaceholderIcon = Inbox,
  children,
  withBorder = true,
  compact = false,
  fill = false,
}: EmptyStatePlaceholderProps) => {
  const contentRef = useRef<HTMLDivElement>(null);
  // Bordure + padding du BoxWrapper (p-5) sous le contenu quand l'encadré est visible.
  useFillRemainingHeight(contentRef, withBorder ? 22 : 0);

  // Même rayon que le halo (`rounded-xl` de CursorGlowCard, qui rogne ses enfants) : avec le rayon par défaut
  // du cadre, ses coins dépassent et leur bordure est coupée.
  const placeholder = (
    <BoxWrapper
      unstyled={!withBorder}
      className={cn(
        withBorder && "rounded-xl border border-base-300 bg-transparent",
        // Pas de centrage vertical : dans un conteneur très haut, le message sortirait de l'écran.
        fill && "flex-1 pt-48",
        // Le cadre prend la hauteur du parent : le message se centre dedans plutôt que de rester en haut.
        compact && !fill && "justify-center",
      )}
    >
      <FadeWrapper>
        <div
          // Sans référence, la hauteur n'est pas étirée jusqu'en bas de la page.
          ref={compact || fill ? undefined : contentRef}
          className={cn(
            "flex flex-col items-center justify-center text-center",
            compact ? "gap-3 py-6" : "gap-6 sm:gap-8",
            !compact && !fill && "min-h-[50vh]",
          )}
        >
          <PlaceholderIcon
            aria-hidden="true"
            className={cn("text-primary", compact ? "size-12" : "size-20 sm:size-28")}
          />
          <div className="flex w-full max-w-xl flex-col items-center gap-3">
            <p className={cn("text-balance font-bold text-primary", compact ? "text-lg" : "text-2xl")}>{title}</p>
            {description ? (
              <p className="text-balance text-base text-base-content/80">
                {description}
              </p>
            ) : null}
          </div>
          {children ? (
            <div className="flex flex-wrap items-center justify-center gap-3">
              {children}
            </div>
          ) : null}
        </div>
      </FadeWrapper>
    </BoxWrapper>
  );

  return withBorder ? (
    <CursorGlowCard
      className={cn("bg-base-200", fill && "flex flex-1 flex-col")}
      glowSize={6}
      disableHoverScale={fill}
    >
      {placeholder}
    </CursorGlowCard>
  ) : (
    placeholder
  );
};

export default EmptyStatePlaceholder;
