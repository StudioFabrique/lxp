import type React from "react";
import { useRef, type RefObject } from "react";
import { motion } from "motion/react";
import { cn } from "../../../utils/cn";
import { useSidebarBottomLimit } from "../hooks/use-sidebar-bottom-limit";

type ModuleContentLayoutProps = {
  header: React.ReactNode;
  toolbar: React.ReactNode;
  sidebar: React.ReactNode;
  children: React.ReactNode;
  isSidebarCollapsed?: boolean;
  /**
   * Mobile : la colonne de gauche n'est gardée que lorsqu'elle sert à autre chose que naviguer
   * (vue calendrier). Sinon la navigation s'ouvre en plein écran depuis la barre du haut
   * et le contenu occupe toute la largeur.
   */
  showSidebarOnMobile?: boolean;
  /** Début de la zone de contenu (barre d'outils) : la page y amène le défilement après une navigation depuis l'extérieur. */
  startRef?: RefObject<HTMLDivElement | null>;
};

/**
 * Conteneur structurel de la page ModuleContent.
 * Il encapsule la logique de présentation et la mise en page des aperçus de leçons en utilisant des props.
 */
const ModuleContentLayout = ({
  header,
  toolbar,
  sidebar,
  children,
  isSidebarCollapsed = false,
  showSidebarOnMobile = false,
  startRef,
}: ModuleContentLayoutProps) => {
  const gridRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  // La colonne de gauche s'arrête au bas de la carte de contenu de droite (hors boutons de navigation).
  useSidebarBottomLimit(gridRef, sidebarRef, !isSidebarCollapsed);
  return (
    <div className="w-full overflow-x-clip">
      {header}

      <div ref={startRef} className="scroll-mt-4">
        {toolbar}
      </div>

      <div
        ref={gridRef}
        className={cn(
          "mt-5 grid w-full gap-2 sm:gap-3 lg:grid-cols-3 lg:gap-5",
          showSidebarOnMobile
            ? "grid-cols-[minmax(7.5rem,1fr)_minmax(0,2fr)] sm:grid-cols-[minmax(9rem,1fr)_minmax(0,2fr)]"
            : "grid-cols-1 md:grid-cols-[minmax(14rem,1fr)_minmax(0,2fr)]",
        )}
      >
        {!isSidebarCollapsed && (
          <motion.div
            ref={sidebarRef}
            // Sans carte de contenu à suivre, la cellule déborde de la marge basse de la page (`mb-[4vh]` d'`AppWrapper`) : la carte collée peut ainsi
            // aller jusqu'au bas de l'écran en fin de page, au lieu d'être arrêtée 4 vh plus haut par la fin de sa cellule.
            className={cn("min-w-0 md:-mb-[4vh]", !showSidebarOnMobile && "hidden md:block")}
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: "auto", opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            {sidebar}
          </motion.div>
        )}
        <div
          data-chatbot-target="module-content"
          className={cn(
            "flex flex-col gap-2 min-w-0 min-h-[80vh]",
            isSidebarCollapsed
              ? showSidebarOnMobile
                ? "col-span-2 lg:col-span-3"
                : "col-span-1 md:col-span-2 lg:col-span-3"
              : "col-span-1 lg:col-span-2",
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

export default ModuleContentLayout;
