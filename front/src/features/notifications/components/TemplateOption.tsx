import type { NotificationTemplate } from "../notification.types";

type Props = {
  template: NotificationTemplate;
  onUse: (template: NotificationTemplate) => void;
};

const TemplateOption = ({ template, onUse }: Props) => (
  <details className="collapse collapse-arrow border border-base-300">
    <summary className="collapse-title font-bold break-words">{template.name}</summary>
    <div className="collapse-content flex flex-col gap-2">
      <div>
        <span className="badge badge-neutral badge-sm">
          {template.isShared ? "Partagé" : "Personnel"}
        </span>
      </div>
      <p className="text-sm font-bold break-words">{template.subject}</p>
      <p className="text-sm break-words whitespace-pre-wrap">{template.body}</p>
      <button
        type="button"
        className="btn btn-primary btn-sm self-end"
        onClick={() => onUse(template)}
        aria-label={`Utiliser le modèle « ${template.name} »`}
      >
        Utiliser
      </button>
    </div>
  </details>
);

export default TemplateOption;
