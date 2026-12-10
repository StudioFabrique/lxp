import type { PropsWithChildren, ReactNode } from "react";
import BoxWrapper from "../wrappers/BoxWrapper";
import { cn } from "../../utils/cn";
import { formatNumber } from "../../utils/helpers/format-number";

type StatBlockProps = PropsWithChildren<{
  label: string;
  /** Précision sous le libellé. */
  hint?: string;
  /** Un nombre est formaté pour l'affichage ; un texte (une date, par exemple) reste tel quel. */
  value: number | string;
  unit?: string;
  /** Icône placée devant le libellé. */
  icon?: ReactNode;
  /** Classe de couleur sémantique du chiffre ; `text-primary` par défaut. */
  valueClassName?: string;
  className?: string;
  /** Le bloc est porté par un bouton qui décrit déjà la valeur : on évite de la lire deux fois. */
  hideContentFromAssistiveTech?: boolean;
}>;

/**
 * Bloc de statistique commun à toute l'application : libellé à gauche, chiffre à droite.
 * Sa hauteur suit son contenu, sans minimum : un vide sous le chiffre n'aurait aucun rôle.
 * Étiré par un voisin plus haut, il reste centré verticalement.
 * `children` vient sous le chiffre (appel à l'action, par exemple).
 */
export default function StatBlock({
  label,
  hint,
  value,
  unit,
  icon,
  valueClassName,
  className,
  hideContentFromAssistiveTech = false,
  children,
}: Readonly<StatBlockProps>) {
  return (
    <BoxWrapper className={cn("justify-center gap-2 p-4 font-bold text-primary", className)}>
      <div
        aria-hidden={hideContentFromAssistiveTech || undefined}
        className="flex items-center justify-between gap-4"
      >
        <div className="flex min-w-0 items-center gap-2">
          {icon}
          <div className="min-w-0">
            <p className="text-sm">{label}</p>
            {hint && <p className="text-xs font-normal text-base-content/70">{hint}</p>}
          </div>
        </div>
        <p className={cn("shrink-0 text-3xl lg:text-4xl", valueClassName)}>
          {typeof value === "number" ? formatNumber(value) : value}
          {unit && <span className="ml-1 text-base">{unit}</span>}
        </p>
      </div>
      {children}
    </BoxWrapper>
  );
}
