import { formatNumber } from "../../../../utils/helpers/format-number";

const VISIBLE_COUNT = 3;

type Props = {
  items: Array<{ id?: number; text: string }>;
};

/** Aperçu d'une carte repliée : les premiers éléments sur une ligne chacun, puis le compte des autres. */
export default function CollapsiblePreviewList({ items }: Readonly<Props>) {
  const remaining = items.length - VISIBLE_COUNT;

  return (
    <span className="flex min-w-0 flex-col gap-1.5 text-sm">
      {items.slice(0, VISIBLE_COUNT).map((item) => (
        <span
          key={item.id ?? item.text}
          className="truncate first-letter:uppercase"
        >
          {item.text}
        </span>
      ))}
      {remaining > 0 ? (
        <span className="text-xs text-base-content/60">
          +{formatNumber(remaining)}
        </span>
      ) : null}
    </span>
  );
}
