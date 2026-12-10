import type { ReactNode } from "react";
import { cn } from "../../utils/cn";

type Props = {
  label: string;
  /** Sans valeur, le champ l'indique. */
  value?: ReactNode;
  className?: string;
};

/** Libellé et valeur d'un aperçu, à placer dans une liste de définitions. */
export default function PreviewField({
  label,
  value,
  className,
}: Readonly<Props>) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <dt className="text-sm text-base-content/60">{label}</dt>
      <dd
        className={cn(
          "wrap-break-word whitespace-pre-line",
          value ? "font-medium" : "text-base-content/60",
        )}
      >
        {value || "Non renseigné"}
      </dd>
    </div>
  );
}
