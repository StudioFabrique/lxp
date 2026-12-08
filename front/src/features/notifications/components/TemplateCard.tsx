import { Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router";
import { templatePath } from "../notification.paths";
import type { NotificationTemplate } from "../notification.types";

type Props = {
  template: NotificationTemplate;
  onDelete: (template: NotificationTemplate) => void;
};

const TemplateCard = ({ template, onDelete }: Props) => (
  <article className="card bg-base-100 shadow-sm">
    <div className="card-body gap-3">
      <div>
        <span className="badge badge-neutral">{template.isShared ? "Partagé" : "Personnel"}</span>
      </div>
      <h3 className="card-title text-base break-words">{template.name}</h3>
      <p className="text-sm font-bold break-words">{template.subject}</p>
      <p className="line-clamp-4 text-sm whitespace-pre-wrap text-base-content/70">
        {template.body}
      </p>
      {template.canManage && (
        <div className="card-actions justify-end">
          <Link
            className="btn btn-ghost btn-sm"
            to={templatePath(template.id)}
            aria-label={`Modifier le modèle « ${template.name} »`}
          >
            <Pencil className="size-4" aria-hidden="true" />
            Modifier
          </Link>
          <button
            type="button"
            className="btn btn-ghost btn-sm text-error"
            onClick={() => onDelete(template)}
            aria-label={`Supprimer le modèle « ${template.name} »`}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            Supprimer
          </button>
        </div>
      )}
    </div>
  </article>
);

export default TemplateCard;
