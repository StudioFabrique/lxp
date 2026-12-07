import { ChartColumn, ListChecks, Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router";
import PermissionGuard from "../../../components/guards/PermissionGuard";
import HierarchicalListCard from "../../../components/UI/hierarchical-list-card/HierarchicalListCard";
import { formatNumber } from "../../../utils/helpers/format-number";
import { formatTitle } from "../../../utils/helpers/text-helpers";
import { questionTypeLabels } from "../follow-up-form.schema";
import type { FollowUpForm } from "../follow-up-form.types";
import { sendDelayLabels } from "../send-delay";

type Props = {
  form: FollowUpForm;
  /** Absent sur les écrans de consultation. */
  onDelete?: (form: FollowUpForm) => void;
};

const FollowUpFormCard = ({ form, onDelete }: Props) => {
  const path = `/admin/follow-up-forms/${form.id}`;
  const parcoursTitle = formatTitle(form.parcours.title);

  return (
    <HierarchicalListCard
      label="Parcours"
      title={form.parcours.title}
      truncateTitle
      description={
        <>
          <p>Formation : {formatTitle(form.parcours.formation.title)}</p>
          <p>Envoi : {sendDelayLabels[form.sendDelay]}</p>
          <p>Réponses : {formatNumber(form.responsesCount)}</p>
        </>
      }
      action={
        <div className="flex items-center gap-1">
          <Link
            className="btn btn-square btn-sm btn-ghost tooltip tooltip-left"
            data-tip="Voir les réponses"
            aria-label={`Voir les réponses de ${parcoursTitle}`}
            to={`${path}/responses`}
          >
            <ChartColumn className="size-[1.2em]" />
          </Link>
          <PermissionGuard action="update" object="parcours">
            <Link
              className="btn btn-square btn-sm btn-ghost tooltip tooltip-left"
              data-tip="Modifier le formulaire"
              aria-label={`Modifier le formulaire de ${parcoursTitle}`}
              to={path}
            >
              <Pencil className="size-[1.2em]" />
            </Link>
          </PermissionGuard>
          {onDelete && (
            <PermissionGuard action="delete" object="parcours">
              <button
                type="button"
                className="btn btn-square btn-sm btn-ghost text-error tooltip tooltip-left"
                data-tip="Supprimer le formulaire"
                aria-label={`Supprimer le formulaire de ${parcoursTitle}`}
                onClick={() => onDelete(form)}
              >
                <Trash2 className="size-[1.2em]" />
              </button>
            </PermissionGuard>
          )}
        </div>
      }
      items={form.questions.map((question) => ({
        id: question.id,
        title: question.label,
        description: questionTypeLabels[question.type],
        icon: <ListChecks />,
        to: path,
        hideLinkAction: true,
      }))}
      maxItemsShown={3}
      emptyMessage="Aucune question"
      moreItemsLabel={(count) => `Afficher plus de questions (${formatNumber(count)})`}
      overflowTitle={`Questions de ${parcoursTitle}`}
    />
  );
};

export default FollowUpFormCard;
