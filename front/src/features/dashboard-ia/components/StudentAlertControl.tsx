import { BellOff, BellRing } from "lucide-react";
import { cn } from "../../../utils/cn";

/** Active ou désactive les alertes d'un apprenant, enregistré dès le clic. */
export default function StudentAlertControl({
  name,
  disabled,
  pending,
  onToggle,
}: Readonly<{
  name: string;
  disabled: boolean;
  pending: boolean;
  onToggle: () => void;
}>) {
  const action = disabled ? "Activer" : "Désactiver";
  // L'icône reflète l'état actuel, le texte l'action proposée.
  const Icon = disabled ? BellOff : BellRing;

  return (
    <button
      type="button"
      aria-label={`${action} les alertes de ${name}`}
      className={cn(
        "btn btn-xs normal-case",
        disabled ? "btn-warning btn-soft" : "btn-outline",
      )}
      disabled={pending}
      onClick={onToggle}
    >
      <Icon className="size-3 shrink-0" aria-hidden="true" />
      {action} les alertes
    </button>
  );
}
