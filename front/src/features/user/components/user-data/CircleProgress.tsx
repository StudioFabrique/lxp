import type { ReactNode } from "react";
import { cn } from "../../../../utils/cn";

type Props = {
  /** Pourcentage de 0 à 100, borné à l'affichage. */
  value: number;
  /** Nom accessible de la jauge. */
  label: string;
  /** Classe de couleur du trait (ex. `text-primary`, `text-success`). */
  colorClassName?: string;
  /** Diamètre en pixels. */
  size?: number;
  /** Épaisseur du trait en pixels. */
  thickness?: number;
  /** Contenu au centre, par défaut le pourcentage. */
  children?: ReactNode;
};

const VIEW_BOX = 100;

/** Cercle de progression : piste claire, arc aux extrémités arrondies qui part du haut, valeur au centre. */
export default function CircleProgress({
  value,
  label,
  colorClassName = "text-primary",
  size = 96,
  thickness = 8,
  children,
}: Readonly<Props>) {
  const percent = Math.min(Math.max(Math.round(value), 0), 100);
  // Le trait est dessiné dans un repère de 100 unités, quel que soit le diamètre affiché.
  const stroke = (thickness / size) * VIEW_BOX;
  const radius = (VIEW_BOX - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <div
      className={cn("relative inline-grid shrink-0 place-items-center", colorClassName)}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <svg viewBox={`0 0 ${VIEW_BOX} ${VIEW_BOX}`} className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={radius} fill="none" strokeWidth={stroke} className="stroke-base-300" />
        {percent > 0 ? (
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            stroke="currentColor"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - percent / 100)}
            className="transition-[stroke-dashoffset] duration-700 motion-reduce:transition-none"
          />
        ) : null}
      </svg>
      <span className="relative text-base-content">{children}</span>
    </div>
  );
}
