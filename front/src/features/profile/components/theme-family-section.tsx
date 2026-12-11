import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { cn } from "../../../utils/cn";
import { formatNumber } from "../../../utils/helpers/format-number";
import ThemeCard from "./theme-card";

type Props = {
  header: ReactNode;
  themes: readonly string[];
  selectedTheme?: string;
  onApply: (theme: string) => void;
  onRemove?: (theme: string) => void;
  /** Sans ce rappel, la tuile « Ajouter » n’est pas proposée. */
  onAdd?: () => void;
  isAddOpen?: boolean;
  gridClassName?: string;
  /** Thèmes montrés avant « Afficher plus », à accorder avec le nombre de colonnes. */
  visibleCount?: number;
};

export default function ThemeFamilySection({
  header,
  themes,
  selectedTheme,
  onApply,
  onRemove,
  onAdd,
  isAddOpen = false,
  gridClassName,
  visibleCount = 4,
}: Readonly<Props>) {
  const [expanded, setExpanded] = useState(false);
  const visibleThemes = expanded ? themes : themes.slice(0, visibleCount);

  return (
    <section>
      {header}
      <div
        className={cn(
          "grid gap-2",
          gridClassName ?? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-5",
        )}
      >
        {visibleThemes.map((theme) => (
          <ThemeCard
            key={theme}
            theme={theme}
            selected={
              selectedTheme === undefined ? undefined : theme === selectedTheme
            }
            onApply={() => onApply(theme)}
            onRemove={onRemove && (() => onRemove(theme))}
          />
        ))}
        {onAdd && (
          <button
            type="button"
            aria-expanded={isAddOpen}
            aria-controls="theme-drawer-panel"
            onClick={onAdd}
            className="flex min-h-16 items-center justify-center gap-2 rounded-xl border border-dashed border-base-content/30 bg-base-200/50 p-3 text-sm font-semibold text-base-content/70 transition hover:border-primary hover:bg-base-200 hover:text-primary"
          >
            <Plus className="size-5" aria-hidden="true" />
            Ajouter
          </button>
        )}
      </div>
      {themes.length > visibleCount && (
        <div className="mt-2 flex justify-center">
          <button
            type="button"
            className="btn btn-sm btn-ghost text-primary transition hover:scale-105 hover:bg-primary hover:text-primary-content"
            aria-expanded={expanded}
            onClick={() => setExpanded((current) => !current)}
          >
            {expanded
              ? "Afficher moins"
              : `Afficher plus de thèmes (${formatNumber(themes.length - visibleCount)})`}
          </button>
        </div>
      )}
    </section>
  );
}
