import type { ReactNode } from "react";
import ModalSubject from "./modal-subject";

/** Met en valeur les passages entre guillemets d'un titre : ils nomment son sujet. */
export function highlightQuoted(text: string): ReactNode[] {
  // Les groupes capturés placent les sujets aux positions impaires.
  return text
    .split(/(?<=«\s)([^»]+?)(?=\s»)/)
    .map((part, index) =>
      index % 2 === 1 ? <ModalSubject key={index}>{part}</ModalSubject> : part,
    );
}
