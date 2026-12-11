import { X } from "lucide-react";
import { themeLabels } from "../../../config/themes";
import { cn } from "../../../utils/cn";

type Props = {
  theme: string;
  /** Absent quand la liste ne désigne pas de thème choisi : toutes les cartes sont alors actives. */
  selected?: boolean;
  onApply: () => void;
  onRemove?: () => void;
};

export default function ThemeCard({
  theme,
  selected,
  onApply,
  onRemove,
}: Readonly<Props>) {
  const label = themeLabels[theme] ?? theme;
  return (
    <div
      data-theme={theme}
      className={cn(
        "group relative flex h-16 min-w-0 cursor-pointer items-center gap-3 rounded-xl border bg-base-300 p-3 text-left shadow-sm transition hover:-translate-y-0.5",
        selected === false
          ? "border-base-300 hover:border-primary/70"
          : "border-primary",
        selected && "ring-2 ring-primary/50",
      )}
    >
      <button
        type="button"
        aria-label={`Appliquer le thème ${label}`}
        aria-pressed={selected}
        onClick={onApply}
        className="absolute inset-0 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      />
      <span className="pointer-events-none flex size-9 shrink-0 overflow-hidden rounded-full ring-1 ring-base-content/20">
        <span className="h-full w-1/2 bg-primary" />
        <span className="h-full w-1/2 bg-secondary" />
      </span>
      <span className="pointer-events-none line-clamp-2 min-w-0 flex-1 text-sm font-semibold leading-tight text-base-content">
        {label}
      </span>
      {onRemove && (
        <button
          type="button"
          aria-label={`Retirer le thème ${label}`}
          onClick={onRemove}
          className="btn btn-ghost btn-xs btn-circle relative z-10 shrink-0 opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
