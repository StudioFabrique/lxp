let isSidebarSkeletonShown_ = false;

/** Le squelette de la barre latérale vient d'être affiché : la vraie barre doit prendre sa place sans rejouer l'entrée. */
export const markSidebarSkeletonShown = (): void => {
  isSidebarSkeletonShown_ = true;
};

/** Lecture seule, pour un squelette qui suit celui déjà affiché. */
export const isSidebarSkeletonShown = (): boolean => isSidebarSkeletonShown_;

/** Lit puis efface l'indice : il ne vaut que pour l'arrivée qui suit le squelette. */
export const consumeSidebarSkeletonShown = (): boolean => {
  const wasShown = isSidebarSkeletonShown_;
  isSidebarSkeletonShown_ = false;
  return wasShown;
};
