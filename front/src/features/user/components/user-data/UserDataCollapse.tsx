import type { ReactNode } from "react";
import { BoxWrapperNestingContext } from "../../../../components/wrappers/box-wrapper-nesting";

type Props = {
  title: string;
  /** Sous-titre sous le titre, toujours visible. */
  description?: string;
  /** Élément à droite du titre, visible fermé (une jauge, une période). */
  aside?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
};

/** Section repliable de la fiche apprenant : `<details>` daisyUI, la section se lit sans ouvrir de JavaScript. */
export default function UserDataCollapse({
  title,
  description,
  aside,
  defaultOpen = false,
  children,
}: Readonly<Props>) {
  return (
    <details
      className="collapse collapse-arrow rounded-lg border border-base-300 bg-base-200 shadow-sm"
      open={defaultOpen}
    >
      <summary className="collapse-title flex items-center justify-between gap-4 py-4 pr-12">
        <span className="flex min-w-0 flex-col">
          <span className="text-xl font-bold">{title}</span>
          {description ? (
            <span className="text-sm font-normal text-base-content/60">{description}</span>
          ) : null}
        </span>
        {aside}
      </summary>
      <div className="collapse-content">
        {/* Les cadres contenus se démarquent du fond de la section. */}
        <BoxWrapperNestingContext.Provider value>
          <div className="flex flex-col gap-4 pt-2">{children}</div>
        </BoxWrapperNestingContext.Provider>
      </div>
    </details>
  );
}
