import { AlignCenter, AlignLeft, AlignRight, type LucideIcon } from "lucide-react";
import { cn } from "../../../utils/cn";
import type { NotificationAlignment } from "../notification.types";

const options: { value: NotificationAlignment; label: string; icon: LucideIcon }[] = [
  { value: "left", label: "Aligner le texte à gauche", icon: AlignLeft },
  { value: "center", label: "Centrer le texte", icon: AlignCenter },
  { value: "right", label: "Aligner le texte à droite", icon: AlignRight },
];

type Props = {
  value: NotificationAlignment;
  onChange: (value: NotificationAlignment) => void;
};

/** Alignement du texte du message, repris par l'e-mail. */
const AlignmentButtons = ({ value, onChange }: Props) => (
  <div className="join" role="group" aria-label="Alignement du texte">
    {options.map(({ value: option, label, icon: Icon }) => (
      <button
        key={option}
        type="button"
        className={cn(
          "btn btn-square btn-xs join-item tooltip",
          option === value ? "btn-primary" : "btn-outline btn-primary",
        )}
        data-tip={label}
        aria-label={label}
        aria-pressed={option === value}
        onClick={() => onChange(option)}
      >
        <Icon className="size-4" aria-hidden="true" />
      </button>
    ))}
  </div>
);

export default AlignmentButtons;
