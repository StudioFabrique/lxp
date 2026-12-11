import type { ReactNode } from "react";
import { Link } from "react-router";

import { cn } from "../../utils/cn";

type ImageActionButtonProps = {
  /** Nom accessible, qui nomme aussi l'élément visé (« Modifier le module X »). */
  label: string;
  tooltip: string;
  /** Icône seule ; sa taille suit celle du bouton. */
  children: ReactNode;
  tone?: "default" | "danger";
  size?: "xs" | "sm";
  /** `false` pour la même action sur une carte sans image. */
  overImage?: boolean;
  tooltipClassName?: string;
  /** Rend un lien ; sans destination, le composant rend un bouton. */
  to?: string;
  onClick?: () => void;
};

/** Action d'une carte, posée en général sur son image d'en-tête. */
export default function ImageActionButton({
  label,
  tooltip,
  children,
  tone = "default",
  size = "sm",
  overImage = true,
  tooltipClassName = "tooltip-left",
  to,
  onClick,
}: Readonly<ImageActionButtonProps>) {
  const isDanger = tone === "danger";
  const className = cn(
    "btn btn-square tooltip",
    size === "xs" ? "btn-xs" : "btn-sm",
    tooltipClassName,
    isDanger && "text-error",
    overImage
      ? cn(
          "border-0 bg-base-100/90 shadow-sm transition hover:scale-110",
          // Le fond opaque fait paraître le bouton plus gros qu'un bouton transparent : il est un peu réduit.
          size === "sm" && "size-7",
          isDanger
            ? "hover:bg-error hover:text-error-content"
            : "text-base-content hover:bg-primary hover:text-primary-content",
        )
      : "btn-ghost",
  );

  return to ? (
    <Link
      to={to}
      className={className}
      data-tip={tooltip}
      aria-label={label}
      onClick={onClick}
    >
      {children}
    </Link>
  ) : (
    <button
      type="button"
      className={className}
      data-tip={tooltip}
      aria-label={label}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
