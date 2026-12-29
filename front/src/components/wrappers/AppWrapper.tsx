import { PropsWithChildren, ReactNode, useCallback, useMemo, useRef, useState } from "react";
import { useFormPageAutoFocus } from "../../hooks/useFormPageAutoFocus";
import { consumeSidebarSkeletonShown } from "../loaders/sidebar-skeleton-handoff";
import { useIsMobile } from "../../hooks/useMediaQuery";
import { useIntroPresentation } from "../../features/intro-presentation/useIntroPresentation";
import { useVisualPreferences } from "../../store/VisualPreferences";
import { cn } from "../../utils/cn";
import { MobileHeaderActionsProvider } from "../../store/MobileHeaderActionsProvider";
import { StickyBarStackProvider } from "../headers/sticky-bar-stack";
import { SidebarRetractionContext } from "../../store/SidebarRetractionContext";

type Props = {
  sidebar: ReactNode;
};

const AppWrapper = ({ children, sidebar }: PropsWithChildren<Props>) => {
  const { sidebarPhase } = useIntroPresentation();
  const isMobile = useIsMobile();
  const { animations } = useVisualPreferences();
  // Venue d'un squelette de barre déjà glissé en place : la vraie barre le remplace sans rejouer l'entrée.
  const [followsSkeleton] = useState(consumeSidebarSkeletonShown);
  const mainRef = useRef<HTMLElement>(null);
  useFormPageAutoFocus(mainRef);
  // Nombre de contenus plein écran demandant le recul de la barre latérale.
  const [retractions, setRetractions] = useState(0);
  const retain = useCallback(() => {
    setRetractions((count) => count + 1);
    return () => setRetractions((count) => count - 1);
  }, []);
  const retraction = useMemo(() => ({ retain }), [retain]);
  const isRetracted = retractions > 0;

  return (
    <SidebarRetractionContext.Provider value={retraction}>
    <MobileHeaderActionsProvider>
    {/* `dvh` et non `vh` : sur mobile, `100vh` dépasse la zone visible tant que la barre du navigateur est affichée,
        la page défilait alors en plus de `main` et la barre du haut partait avec elle. */}
    <div className="relative flex flex-col h-dvh overflow-hidden p-2 bg-base-100 box-border">
      <div className="flex flex-col md:flex-row gap-2 h-full overflow-hidden">
        {/* Sidebar */}
        {/* Sous `md`, la barre latérale devient une barre de navigation en haut de l'écran. */}
        {/* Pendant la présentation sur mobile, la barre est une bande horizontale en haut à gauche, posée sur le contenu ;
            pendant la découverte du rôle, elle est masquée. */}
        <aside
          // Barre reculée : hors du focus clavier et de la lecture d'écran tant que l'aperçu est ouvert.
          inert={isRetracted}
          className={cn(
            "md:transition-transform md:duration-500 md:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
            isRetracted && "md:-translate-x-[130%]",
            // Au-dessus des éléments du contenu (calendrier, en-têtes sticky jusqu'à z-30) pour que
            // la bulle du questionnaire ne passe pas dessous ; sous les modales et tiroirs (z-50).
            "z-40",
            // Apparition en fondu et glissement à la connexion, au rechargement et au retour de la séquence (la barre masquée se réaffiche).
            // `backwards` et non `both` : une animation qui conserve sa dernière valeur de `translate` l'emporte sur la classe de recul.
            animations && !followsSkeleton && "animate-[app-sidebar-enter_0.9s_cubic-bezier(0.22,1,0.36,1)_backwards] motion-reduce:animate-none",
            // Sur mobile, la barre réduite de la présentation se pose sur le contenu ; sur bureau, la barre complète reste dans la page.
            isMobile && sidebarPhase !== "normal" ? "absolute left-2 top-2" : "md:h-full",
            sidebarPhase === "gone" && "hidden",
          )}
        >
          {sidebar}
        </aside>

        {/* Le contenu défile sous les bords de la zone : deux fondus de quelques pixels, légers (hors de la zone qui défile,
            donc sans toucher aux éléments flottants ; le haut reste plus court que le padding des en-têtes collés) évitent qu'il soit coupé net, alors que la barre latérale est arrondie. */}
        <div className="relative h-full min-h-0 w-full min-w-0">
          <main
            ref={mainRef}
            id="main-scroll-container"
            // La place de la barre de défilement est réservée des deux côtés : le contenu reste centré
            // et ne bouge pas d'une page à l'autre, qu'elle défile ou non.
            className="min-h-0 min-w-0 overflow-y-auto w-full h-full relative [scrollbar-gutter:stable_both-edges]"
          >
            {/* Children */}

            <StickyBarStackProvider>
              <div className="flex min-h-full min-w-0 justify-center">
                <div data-page-content className="min-w-0 mt-4 md:mt-[8vh] mb-[4vh] max-md:mb-24 xl:w-[80%] w-[90%]">
                  {children}
                </div>
              </div>
            </StickyBarStackProvider>
          </main>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-20 h-1.5 bg-gradient-to-b from-base-100/60 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-2 bg-gradient-to-t from-base-100/70 to-transparent"
          />
        </div>
      </div>
    </div>
    </MobileHeaderActionsProvider>
    </SidebarRetractionContext.Provider>
  );
};

export default AppWrapper;
