import type { PropsWithChildren } from "react";
import { cn } from "../../utils/cn";

type Props = PropsWithChildren<{
  title?: string;
  className?: string;
}>;

/** Bloc d'un aperçu : un contour dans la carte, sans carte imbriquée. */
export default function PreviewSection({
  title,
  className,
  children,
}: Readonly<Props>) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-xl border border-base-300 p-4",
        className,
      )}
    >
      {title ? (
        <h3 className="text-sm font-bold text-base-content/70">{title}</h3>
      ) : null}
      {children}
    </section>
  );
}
