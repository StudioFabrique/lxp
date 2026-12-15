import { useEffect, useState } from "react";
import { isSidebarSkeletonShown, markSidebarSkeletonShown } from "./sidebar-skeleton-handoff";
import SidebarSkeleton from "./SidebarSkeleton";
import { readIntroFirstRunHint } from "../../features/intro-presentation/intro-first-run-hint";
import { cn } from "../../utils/cn";
import { isDashboardLanding } from "../../features/intro-presentation/intro-presentation-status";

/** Full-page placeholder used while authentication and route modules resolve. */
export default function AppLoadingSkeleton() {
  // Sur le dashboard, la barre dépend du compte : réduite à la première présentation,
  // complète ensuite. Tant qu'on l'ignore, on ne dessine ni l'une ni l'autre plutôt
  // que de montrer la mauvaise.
  const introHint = isDashboardLanding(window.location.pathname)
    ? readIntroFirstRunHint()
    : false;
  const isIntroFirstRun = introHint === true;
  const isSidebarUnknown = introHint === null;

  // Lu avant que l'effet ci-dessous ne marque ce squelette lui-même.
  const [wasShownDuringLogin] = useState(isSidebarSkeletonShown);
  const showsSidebar = !isSidebarUnknown && !isIntroFirstRun;
  useEffect(() => {
    if (showsSidebar) markSidebarSkeletonShown();
  }, [showsSidebar]);

  return (
    <div role="status" aria-label="Chargement de l’application" className="relative flex h-dvh flex-col gap-2 bg-base-100 p-2 md:flex-row">
      <span className="sr-only">Chargement de l’application…</span>
      {/* Mobile seulement : sur bureau, la découverte du rôle qui ouvre la première connexion masque la barre latérale. */}
      {!isSidebarUnknown && isIntroFirstRun && (
        <div
          aria-hidden="true"
          className="absolute left-2 top-2 z-10 flex h-16 w-[min(32rem,calc(100vw-1rem))] items-center md:hidden justify-between gap-5 rounded-xl border border-(--sidebar-border) bg-(--sidebar-bg) px-3"
        >
          <div className="skeleton h-[31px] w-24 rounded opacity-60" />
          <div className="skeleton h-12 max-w-80 flex-1 rounded-lg opacity-60" />
          <div className="skeleton size-8 rounded-lg opacity-60" />
        </div>
      )}
      {!isSidebarUnknown && !isIntroFirstRun && (
      <>
      {/* Mobile : la navigation est une barre en haut de l'écran (menu, section, logo), pas une colonne. */}
      <div
        aria-hidden="true"
        className="flex h-12 shrink-0 animate-[app-sidebar-enter_0.9s_cubic-bezier(0.22,1,0.36,1)_both] items-center gap-2 rounded-xl border border-(--sidebar-border) bg-(--sidebar-bg) p-2 md:hidden"
      >
        <div className="skeleton size-8 shrink-0 rounded-lg opacity-60" />
        <div className="skeleton h-4 w-32 rounded opacity-60" />
        <div className="skeleton ml-auto h-5 w-16 rounded opacity-60" />
      </div>
      {/* Déjà glissé en place pendant la sortie de la page de connexion : il ne bouge plus. */}
      <SidebarSkeleton animated={!wasShownDuringLogin} />
      </>
      )}
      {/* La présentation remplace le contenu de la page : un fond uni, pas de squelette de page. Le spinner
          n'apparaît que si l'attente se prolonge, pour ne pas clignoter entre la connexion et la séquence. */}
      {isIntroFirstRun ? (
        <div className="absolute inset-0 grid place-items-center" aria-hidden="true">
          <div className="animate-[app-fade-in_0.3s_ease-out_0.8s_both]">
            <span className="loading loading-spinner loading-lg text-primary" />
          </div>
        </div>
      ) : null}
      {/* Un chargement bref ne montre pas le contenu : il n'apparaît qu'au-delà d'une seconde, pour éviter le clignotement. */}
      <main className={cn("min-w-0 flex-1 overflow-hidden", isIntroFirstRun ? "invisible" : "animate-[app-fade-in_0.3s_ease-out_1s_both]")} aria-hidden="true">
        <div className="mx-auto mt-4 mb-[4vh] md:mt-[8vh] w-[90%] space-y-6 xl:w-[80%]">
          <div className="flex min-h-20 items-center gap-3 rounded-lg border border-base-300 bg-base-200 px-4">
            <div className="skeleton size-7 rounded-lg" />
            <div className="space-y-2"><div className="skeleton h-5 w-40" /><div className="skeleton h-3 w-52 max-w-[45vw]" /></div>
          </div>
          <div className="flex min-h-80 flex-col justify-between gap-5 rounded-lg border border-base-300 bg-base-200 p-5">
            <div className="skeleton h-10 w-full rounded-lg" />
            <div className="skeleton h-5 w-2/3 rounded-lg" />
            <div className="skeleton h-12 w-full rounded-lg" />
          </div>
        </div>
      </main>
    </div>
  );
}
