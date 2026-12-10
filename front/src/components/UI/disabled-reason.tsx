import type { PropsWithChildren } from "react";
import { cn } from "../../utils/cn";

const positions = {
  top: "tooltip-top",
  bottom: "tooltip-bottom",
  left: "tooltip-left",
  right: "tooltip-right",
};

type Props = PropsWithChildren<{
  /** Absente lorsque le bouton est utilisable. */
  reason?: string;
  position?: keyof typeof positions;
  className?: string;
}>;

/**
 * Explique au survol pourquoi un bouton est désactivé. L'infobulle est portée
 * par le conteneur : un bouton désactivé ne reçoit pas le survol.
 */
export default function DisabledReason({
  reason,
  position = "top",
  className,
  children,
}: Props) {
  return (
    <div
      className={cn(
        "flex",
        reason && "tooltip",
        reason && positions[position],
        className,
      )}
      data-tip={reason}
    >
      {children}
      {reason ? <span className="sr-only">{reason}</span> : null}
    </div>
  );
}
