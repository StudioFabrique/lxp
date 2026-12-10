import type { LucideIcon } from "lucide-react";

export type HeaderAction = {
  label: string;
  icon: LucideIcon;
  /** Destination de navigation ; à défaut, l'action est un bouton qui appelle `onSelect`. */
  to?: string;
  onSelect?: () => void;
  permission?: { action: string; object: string };
  /** Condition d'affichage qui ne relève pas d'une permission (rang, état de la page). */
  hidden?: boolean;
  /** Traitement en cours : l'action est désactivée et un indicateur de chargement s'affiche. */
  pending?: boolean;
  /** Action destructrice, signalée en couleur d'erreur. */
  danger?: boolean;
};
