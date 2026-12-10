import type { PropsWithChildren } from "react";

/** Met en valeur ce sur quoi porte une confirmation (nom d'une personne, d'un contenu…). */
export default function ModalSubject({ children }: PropsWithChildren) {
  return <strong className="font-bold text-primary">{children}</strong>;
}
