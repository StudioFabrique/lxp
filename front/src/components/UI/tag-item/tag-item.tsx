import type { CSSProperties, FC } from "react";
import { Check, X } from "lucide-react";

import type Tag from "../../../utils/interfaces/tag";
import { cn } from "../../../utils/cn";

type TagItemProps = {
  tag: Tag;
  noIcon?: boolean;
  disabled?: boolean;
  compact?: boolean;
  /** Renseigné, le tag devient une option à cocher dans une sélection. */
  selected?: boolean;
  onClick?: () => void;
};

const TagItem: FC<TagItemProps> = ({
  tag,
  noIcon = false,
  disabled = false,
  compact = false,
  selected,
  onClick,
}) => {
  const selectable = selected !== undefined;
  const style: CSSProperties = {
    backgroundColor: `color-mix(in srgb, ${tag.color} 20%, var(--color-base-100))`,
    color: "var(--color-base-content)",
  };
  const className = cn(
    "inline-flex items-center gap-2 rounded-lg border border-base-300 font-bold leading-5",
    compact ? "px-2.5 py-1 text-xs" : "min-h-8 px-4 py-1 text-sm",
    onClick && !disabled ? "cursor-pointer hover:brightness-95" : "cursor-default",
    selected && "border-primary ring-1 ring-primary",
  );
  const content = (
    <>
      {selected && <Check className="size-3.5 shrink-0" aria-hidden="true" />}
      <span>#{tag.name}</span>
      {onClick && !selectable && !noIcon && !disabled && (
        <X className="size-3.5 shrink-0 opacity-70" aria-hidden="true" />
      )}
    </>
  );

  // Une option non modifiable reste un bouton, pour que son état coché soit annoncé.
  if (!onClick || (disabled && !selectable)) {
    return <span className={className} style={style}>{content}</span>;
  }

  return (
    <button
      type="button"
      className={className}
      style={style}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
    >
      {content}
    </button>
  );
};

export default TagItem;
