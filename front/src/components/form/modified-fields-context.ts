import { createContext } from "react";

export type FieldChange = {
  isModified: boolean;
  /** Valeur enregistrée, avant la modification. */
  saved?: unknown;
};

/** Compare un champ à sa valeur enregistrée. Hors formulaire d'édition, aucun n'est modifié. */
export const ModifiedFieldsContext = createContext<
  (name: string) => FieldChange
>(() => ({ isModified: false }));
