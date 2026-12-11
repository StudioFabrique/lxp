/** Vrai à partir du point de rupture `lg` : la scène est sur deux colonnes et le détail du niveau se pose à droite de la pyramide. */
export const isWideScreen = (): boolean =>
  typeof window !== "undefined" && window.matchMedia?.("(min-width: 1024px)").matches === true;
