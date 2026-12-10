import { useLayoutEffect, type RefObject } from "react";

/** Marque, dans le contenu, l'élément sous lequel la colonne de gauche ne doit pas descendre. */
export const SIDEBAR_LIMIT_ATTRIBUTE = "data-sticky-limit";
/** Valeur de l'attribut : la colonne s'arrête exactement au bas de l'élément, sans descendre jusqu'au bas de la page. */
export const SIDEBAR_LIMIT_STRICT = "strict";

const DESKTOP_QUERY = "(min-width: 768px)";
const MAIN_SELECTOR = "#main-scroll-container";
const CONTENT_SELECTOR = "[data-page-content]";
const CONTENT_COLUMN_SELECTOR = '[data-chatbot-target="module-content"]';

/**
 * Hauteur de la colonne de gauche : de son sommet jusqu'au bas de l'élément repéré par `SIDEBAR_LIMIT_ATTRIBUTE`
 * (le contenu et ses boutons de navigation), ou `null` s'il n'y en a pas.
 * Quand la carte de contenu tient dans un écran (`cardFits`), elle ne force pas la page à défiler : la colonne peut alors
 * descendre jusqu'au bas de la page (`pageEnd`), plus bas que la carte.
 */
export function sidebarLimitHeight({
  sidebarTop,
  limitBottom,
  pageEnd,
  cardFits,
}: Readonly<{
  sidebarTop: number;
  limitBottom: number | null;
  pageEnd: number | null;
  cardFits: boolean;
}>): number | null {
  if (limitBottom === null) return null;
  const bottom = cardFits && pageEnd !== null ? Math.max(limitBottom, pageEnd) : limitBottom;
  return Math.max(0, Math.floor(bottom - sidebarTop));
}

/**
 * Plafonne la hauteur de la colonne de gauche (collée) au bas de la carte de contenu de droite : en fin de page, la
 * carte de gauche s'arrête avec elle au lieu de descendre sous, vers les boutons de navigation.
 * @param gridRef grille qui contient les deux colonnes
 * @param sidebarRef cellule de la colonne de gauche
 */
export function useSidebarBottomLimit(
  gridRef: RefObject<HTMLElement | null>,
  sidebarRef: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  useLayoutEffect(() => {
    const grid = gridRef.current;
    const sidebar = sidebarRef.current;
    if (!grid || !sidebar || !enabled) return;

    // Sans `matchMedia` ou observateurs (environnements restreints), la colonne garde sa hauteur naturelle.
    if (typeof window.matchMedia !== "function" || typeof ResizeObserver === "undefined") return;
    const desktop = window.matchMedia(DESKTOP_QUERY);
    let frame = 0;
    const update = () => {
      frame = 0;
      const limit = grid.querySelector<HTMLElement>(`[${SIDEBAR_LIMIT_ATTRIBUTE}]`);
      const column = grid.querySelector<HTMLElement>(CONTENT_COLUMN_SELECTOR);
      const main = grid.closest<HTMLElement>(MAIN_SELECTOR);
      const content = main?.querySelector<HTMLElement>(CONTENT_SELECTOR);
      // La marge basse de la page reste libre : la colonne s'arrête au-dessus d'elle.
      const bottomMargin = content ? Number.parseFloat(getComputedStyle(content).marginBottom) || 0 : 0;
      const limitRect = limit?.getBoundingClientRect();
      // Colonne de droite (hauteur minimale d'écran comprise) ; sur une page courte, jusqu'au bas de la zone visible.
      const pageFits = main ? main.scrollHeight <= main.clientHeight + 1 : false;
      const pageEnd =
        column && main
          ? Math.max(column.getBoundingClientRect().bottom, pageFits ? main.getBoundingClientRect().bottom - bottomMargin : 0)
          : null;
      const height = desktop.matches
        ? sidebarLimitHeight({
            sidebarTop: sidebar.getBoundingClientRect().top,
            limitBottom: limitRect?.bottom ?? null,
            pageEnd,
            cardFits:
              limit?.getAttribute(SIDEBAR_LIMIT_ATTRIBUTE) !== SIDEBAR_LIMIT_STRICT &&
              (main && limitRect ? limitRect.height <= main.clientHeight : false),
          })
        : null;
      sidebar.style.height = height === null ? "" : `${height}px`;
      sidebar.style.alignSelf = height === null ? "" : "start";
      // Une marge basse négative égale à sa hauteur retire la colonne du calcul de la hauteur de la ligne : sans cela, la colonne
      // de droite (étirée à la ligne) descendrait avec elle, et chaque recalcul agrandirait la page sans fin.
      sidebar.style.marginBottom = height === null ? "" : `${-height}px`;
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    const observer = new ResizeObserver(schedule);
    observer.observe(grid);
    const main = grid.closest<HTMLElement>(MAIN_SELECTOR);
    if (main) observer.observe(main);
    // Le contenu change de hauteur (leçon, activité) sans que la grille entière bouge forcément.
    const mutations = new MutationObserver(schedule);
    mutations.observe(grid, { childList: true, subtree: true });
    desktop.addEventListener("change", schedule);
    window.addEventListener("resize", schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      mutations.disconnect();
      desktop.removeEventListener("change", schedule);
      window.removeEventListener("resize", schedule);
      sidebar.style.height = "";
      sidebar.style.alignSelf = "";
      sidebar.style.marginBottom = "";
    };
  }, [gridRef, sidebarRef, enabled]);
}
