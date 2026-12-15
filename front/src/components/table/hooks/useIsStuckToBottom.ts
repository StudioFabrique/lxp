import { useEffect, useState } from "react";

/** Écart entre la barre collée et le bas de l'écran (`bottom-3`). */
const STICKY_OFFSET = 12;

/**
 * Indique si un élément `sticky bottom-3` est collé en bas de la zone qui défile.
 * La zone observée s'arrête 1px au-dessus de sa position collée : il n'y est
 * alors plus entièrement visible, contrairement à quand il a repris sa place.
 */
export default function useIsStuckToBottom() {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [isStuck, setIsStuck] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);

  // Au chargement, la barre prend directement sa forme : l'animation ne suit qu'un défilement.
  useEffect(() => {
    if (!element || hasScrolled) return;
    const target: HTMLElement | Window =
      element.closest<HTMLElement>("#main-scroll-container") ?? window;
    const onScroll = () => setHasScrolled(true);
    target.addEventListener("scroll", onScroll, { once: true, passive: true });
    return () => target.removeEventListener("scroll", onScroll);
  }, [element, hasScrolled]);

  useEffect(() => {
    if (!element || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsStuck(
          entry.isIntersecting &&
            entry.intersectionRatio < 1 &&
            // Coupé par le bas, et non parti par le haut de l'écran.
            entry.boundingClientRect.bottom > (entry.rootBounds?.bottom ?? 0),
        );
      },
      {
        root: element.closest("#main-scroll-container"),
        rootMargin: `0px 0px -${STICKY_OFFSET + 1}px 0px`,
        threshold: [0, 1],
      },
    );
    observer.observe(element);

    return () => observer.disconnect();
  }, [element]);

  return { ref: setElement, isStuck, hasScrolled };
}
