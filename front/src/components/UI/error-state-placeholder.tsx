import { CloudAlert } from "lucide-react";
import EmptyStatePlaceholder from "./empty-state-placeholder";

type Props = {
  title: string;
  description?: string;
  /** Absent lorsque réessayer n'a pas de sens. */
  onRetry?: () => void;
  isRetrying?: boolean;
  /** Pour un panneau, une modale ou un bloc de formulaire, où la pleine hauteur serait disproportionnée. */
  compact?: boolean;
  withBorder?: boolean;
};

/** Échec de chargement d'une vue : même présentation que les états vides, sans bandeau rouge. */
const ErrorStatePlaceholder = ({
  title,
  description = "Réessayez dans un instant.",
  onRetry,
  isRetrying = false,
  compact = false,
  withBorder = true,
}: Props) => {
  const retry = onRetry && (
    <button
      type="button"
      className={compact ? "btn btn-outline btn-primary btn-sm" : "btn btn-primary"}
      disabled={isRetrying}
      onClick={() => onRetry()}
    >
      Réessayer
    </button>
  );

  return (
    <div role="alert" className="w-full">
      {compact ? (
        <div className="flex flex-col items-center gap-4 py-6 text-center">
          <CloudAlert className="size-10 text-primary" aria-hidden="true" />
          <div className="flex flex-col gap-1">
            <p className="text-balance font-bold text-primary">{title}</p>
            <p className="text-balance text-sm text-base-content/80">{description}</p>
          </div>
          {retry}
        </div>
      ) : (
        <EmptyStatePlaceholder
          icon={CloudAlert}
          title={title}
          description={description}
          withBorder={withBorder}
        >
          {retry}
        </EmptyStatePlaceholder>
      )}
    </div>
  );
};

export default ErrorStatePlaceholder;
