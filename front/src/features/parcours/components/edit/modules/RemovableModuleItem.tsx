import type { PropsWithChildren } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import PermissionGuard from "../../../../../components/guards/PermissionGuard";
import { cn } from "../../../../../utils/cn";

type Props = PropsWithChildren<{
  /** Texte affiché au survol de l'élément. */
  tooltip: string;
  removeLabel: string;
  /** Absent lorsque l'élément ne peut pas être retiré. */
  onRemove?: () => void;
  isRemoving?: boolean;
  disabled?: boolean;
  /** Arrondi du voile de retrait, accordé à la forme de l'élément. */
  overlayClassName?: string;
}>;

/** Élément d'une carte de module, retirable par la corbeille qui apparaît au survol. */
export default function RemovableModuleItem({
  tooltip,
  removeLabel,
  onRemove,
  isRemoving = false,
  disabled = false,
  overlayClassName = "rounded-lg",
  children,
}: Props) {
  return (
    <div className="group/item tooltip tooltip-top relative" data-tip={tooltip}>
      {children}
      {onRemove ? (
        <PermissionGuard action="update" object="module">
          <button
            type="button"
            className={cn(
              "absolute inset-0 z-10 flex cursor-pointer items-center justify-center bg-base-100/60 text-error opacity-0 backdrop-blur-sm transition-opacity focus-visible:opacity-100 group-hover/item:opacity-100 disabled:cursor-default",
              overlayClassName,
              isRemoving && "opacity-100",
            )}
            aria-label={removeLabel}
            disabled={disabled}
            onClick={onRemove}
          >
            {isRemoving ? (
              <LoaderCircle
                className="size-5 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <Trash2 className="size-5" aria-hidden="true" />
            )}
          </button>
        </PermissionGuard>
      ) : null}
    </div>
  );
}
