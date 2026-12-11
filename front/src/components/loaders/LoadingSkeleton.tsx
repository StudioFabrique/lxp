import { useRef } from "react";
import { useFillRemainingHeight } from "../../hooks/useFillRemainingHeight";
import { cn } from "../../utils/cn";

export type LoadingSkeletonProps = {
  /** `block` : un seul bloc jusqu'au bas de la page, pour une liste entière sans saut à l'arrivée des données. */
  variant?: "block" | "cards" | "rows" | "detail" | "panel";
  className?: string;
  label?: string;
};

const placeholders = [0, 1, 2];

/** Tout chargement visible passe par un squelette, jamais par un simple texte. */
export default function LoadingSkeleton({
  variant = "panel",
  className,
  label = "Chargement du contenu",
}: Readonly<LoadingSkeletonProps>) {
  const blockRef = useRef<HTMLDivElement>(null);
  useFillRemainingHeight(blockRef);

  return (
    <div role="status" aria-label={label} className={cn("skeleton-delayed w-full", className)}>
      <span className="sr-only">{label}…</span>
      {variant === "block" && (
        // Même hauteur plancher que l'état vide, qui prend souvent sa suite.
        <div ref={blockRef} className="skeleton min-h-[50vh] w-full rounded-xl" aria-hidden="true" />
      )}
      {variant === "cards" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
          {placeholders.map((item) => (
            <div key={item} className="skeleton h-52 w-full rounded-box" />
          ))}
        </div>
      )}
      {variant === "rows" && (
        <div className="space-y-3" aria-hidden="true">
          {placeholders.map((item) => (
            <div key={item} className="skeleton h-12 w-full" />
          ))}
        </div>
      )}
      {variant === "detail" && (
        <div className="space-y-5" aria-hidden="true">
          <div className="skeleton h-44 w-full rounded-box" />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="skeleton h-72 rounded-box" />
            <div className="skeleton h-72 rounded-box lg:col-span-2" />
          </div>
        </div>
      )}
      {variant === "panel" && (
        <div className="space-y-4 rounded-box border border-base-300 bg-base-100 p-5" aria-hidden="true">
          <div className="skeleton h-5 w-2/3" />
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-4/5" />
          <div className="skeleton h-24 w-full" />
        </div>
      )}
    </div>
  );
}
