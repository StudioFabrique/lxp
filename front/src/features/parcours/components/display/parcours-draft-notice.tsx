import { Send } from "lucide-react";

type Props = {
  /** Absent lorsque l'utilisateur peut modifier le parcours sans pouvoir le publier. */
  onPublish?: () => void;
  isPending: boolean;
};

/** Pastille posée sur l'image d'un parcours non publié. */
const ParcoursDraftNotice = ({ onPublish, isPending }: Props) => (
  <div className="absolute right-4 top-4 z-20 flex h-11 items-center gap-3 rounded-lg bg-primary px-1.5 text-sm font-semibold text-primary-content shadow-md">
    <span role="status" className="px-2.5">
      Non publié
    </span>
    {onPublish ? (
      <button type="button" className="btn btn-sm" onClick={onPublish} disabled={isPending}>
        {isPending ? (
          <span className="loading loading-spinner loading-xs" aria-hidden="true" />
        ) : (
          <Send className="size-4" aria-hidden="true" />
        )}
        Publier
      </button>
    ) : null}
  </div>
);

export default ParcoursDraftNotice;
