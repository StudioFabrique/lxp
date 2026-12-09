import { Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router";
import HierarchicalListCard from "../../../components/UI/hierarchical-list-card/HierarchicalListCard";
import { templatePath } from "../notification.paths";
import type { NotificationTemplate } from "../notification.types";

type Props = {
  template: NotificationTemplate;
  onDelete: (template: NotificationTemplate) => void;
};

const TemplateCard = ({ template, onDelete }: Props) => (
  <HierarchicalListCard
    label="Modèle"
    labelAccessory={
      <span className="badge badge-neutral badge-sm">
        {template.isShared ? "Partagé" : "Personnel"}
      </span>
    }
    title={template.name}
    truncateTitle
    action={
      template.canManage ? (
        <div className="flex items-center gap-1">
          <Link
            className="btn btn-square btn-sm btn-ghost tooltip tooltip-left"
            data-tip="Modifier le modèle"
            aria-label={`Modifier le modèle « ${template.name} »`}
            to={templatePath(template.id)}
          >
            <Pencil className="size-[1.2em]" />
          </Link>
          <button
            type="button"
            className="btn btn-square btn-sm btn-ghost text-error tooltip tooltip-left"
            data-tip="Supprimer le modèle"
            aria-label={`Supprimer le modèle « ${template.name} »`}
            onClick={() => onDelete(template)}
          >
            <Trash2 className="size-[1.2em]" />
          </button>
        </div>
      ) : undefined
    }
  >
    <div className="flex flex-col gap-1">
      <p className="text-sm font-bold break-words">{template.subject}</p>
      <p className="line-clamp-4 text-sm whitespace-pre-wrap text-base-content/70">
        {template.body}
      </p>
    </div>
  </HierarchicalListCard>
);

export default TemplateCard;
