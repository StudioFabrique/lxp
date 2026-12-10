import type { LucideIcon } from "lucide-react";
import { cn } from "../../../utils/cn";

export type ModalDetail = {
  icon: LucideIcon;
  label: string;
  labelClassName?: string;
};

type Props = {
  items: ModalDetail[];
  className?: string;
};

/** Panneau d'une modale de confirmation : ce que l'action concerne ou entraîne, une ligne par élément. */
export default function ModalDetailList({ items, className }: Readonly<Props>) {
  return (
    <ul
      className={cn(
        // Une longue liste défile dans le panneau : le titre et les boutons restent visibles.
        "max-h-[45dvh] shrink-0 overflow-y-auto divide-y divide-base-300 rounded-lg border border-base-300 bg-base-200 px-4 text-sm text-base-content",
        className,
      )}
    >
      {items.map(({ icon: Icon, label, labelClassName }) => (
        <li key={label} className="flex items-center gap-3 py-3">
          <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <span className={labelClassName}>{label}</span>
        </li>
      ))}
    </ul>
  );
}
