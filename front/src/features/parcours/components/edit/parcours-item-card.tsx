import type { ReactNode } from "react";

type Props = {
  /** Repère visuel de l'élément : numéro, badge ou icône. */
  leading: ReactNode;
  text: string;
  actions?: ReactNode;
};

/** Carte d'un objectif ou d'une compétence dans l'édition d'un parcours. */
export default function ParcoursItemCard({
  leading,
  text,
  actions,
}: Readonly<Props>) {
  return (
    <article className="flex w-full items-center gap-4 rounded-xl border border-base-300 p-4 transition-colors hover:border-primary/60 hover:bg-base-100">
      <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10 text-lg font-bold text-primary">
        {leading}
      </div>
      {/* Hauteur libre : un texte long passe à la ligne au lieu de déborder. */}
      <p className="min-w-0 flex-1 font-medium wrap-break-word first-letter:uppercase">
        {text}
      </p>
      {/* Mobile : les actions s'empilent, centrées sur la hauteur du texte. */}
      {actions ? (
        <div className="flex shrink-0 flex-col items-center gap-1 md:flex-row">
          {actions}
        </div>
      ) : null}
    </article>
  );
}
