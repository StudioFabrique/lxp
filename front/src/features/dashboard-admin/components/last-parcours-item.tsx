import type { FormationParcoursSummary } from "../interfaces/parcours-summary";
import { Edit3, Plus } from "lucide-react";
import { cn } from "../../../utils/cn";
import { normalizeImageSource } from "../../../utils/images/image-source";
import defaultParcoursImage from "../../../assets/images/new-parcours-default.jpg";
import PermissionGuard from "../../../components/guards/PermissionGuard";
import ParcoursActionsMenu from "../../parcours/components/list/parcours-actions-menu";
import HierarchicalListCard from "../../../components/UI/hierarchical-list-card/HierarchicalListCard";
import { formatNumber } from "../../../utils/helpers/format-number";

const fullDateFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function getDatesTooltip(startDate: string | null, endDate: string | null) {
  const formatDate = (date: string | null) => {
    if (!date) return "non définie";

    const parsedDate = new Date(date);
    return Number.isNaN(parsedDate.getTime())
      ? "non définie"
      : fullDateFormatter.format(parsedDate);
  };

  return `Du ${formatDate(startDate)} au ${formatDate(endDate)}`;
}

type LastParcoursItemProps = {
  formation?: FormationParcoursSummary;
  maxParcoursShown?: number;
  isManagementView?: boolean;
  baseRoute?: "admin" | "student";
  onCreateFormation?: () => void;
  isFirstFormation?: boolean;
  onCreateParcours?: (formationId: number) => void;
  onEditFormation?: (formationId: number) => void;
  onDeleteParcours?: (
    parcours: FormationParcoursSummary["parcours"][number],
  ) => void;
  onExportParcours?: (
    parcours: FormationParcoursSummary["parcours"][number],
  ) => void;
  onUseParcoursAsTemplate?: (
    parcours: FormationParcoursSummary["parcours"][number],
  ) => void;
  fullWidth?: boolean;
  disableHoverScale?: boolean;
};

const LastParcoursItem = ({
  formation,
  maxParcoursShown = 2,
  isManagementView = false,
  baseRoute = "admin",
  onCreateFormation,
  isFirstFormation = false,
  onCreateParcours,
  onEditFormation,
  onDeleteParcours,
  onExportParcours,
  onUseParcoursAsTemplate,
  fullWidth,
  disableHoverScale = false,
}: LastParcoursItemProps) => {
  const usesFullWidthLayout = fullWidth ?? baseRoute === "student";

  return (
    <HierarchicalListCard
      label={formation ? "Formation" : undefined}
      title={formation?.title}
      truncateTitle
      items={formation?.parcours.map((item) => ({
        id: item.id,
        title: item.title,
        description: getDatesTooltip(item.startDate, item.endDate),
        subDescription: item.isPublished ? (
          <span className="text-success">Publié</span>
        ) : (
          <span className="text-info">Non publié</span>
        ),
        image: {
          src: normalizeImageSource(item.thumb) ?? defaultParcoursImage,
          alt: `Illustration du parcours ${item.title}`,
        },
        to: `/${baseRoute}/parcours/view/${item.id}`,
        // Côté administration, la ligne cliquable suffit : pas de bouton d'ouverture en plus.
        hideLinkAction: baseRoute === "admin",
        ariaLabel: `Prévisualiser le parcours ${item.title}`,
        action:
          isManagementView && baseRoute === "admin" && onDeleteParcours ? (
            (dismissOverflow, menuControl) => (
              <ParcoursActionsMenu
                parcours={item}
                menuControl={menuControl}
                onDelete={(parcours) => {
                  dismissOverflow();
                  onDeleteParcours(parcours);
                }}
                onExport={
                  onExportParcours
                    ? (parcours) => {
                        dismissOverflow();
                        onExportParcours(parcours);
                      }
                    : undefined
                }
                onUseAsTemplate={
                  onUseParcoursAsTemplate
                    ? (parcours) => {
                        dismissOverflow();
                        onUseParcoursAsTemplate(parcours);
                      }
                    : undefined
                }
              />
            )
          ) : undefined,
      }))}
      action={
        formation &&
        isManagementView &&
        onEditFormation &&
        formation.canManage !== false ? (
          <PermissionGuard action="update" object="formation">
            <button
              type="button"
              className="btn btn-square btn-sm btn-ghost tooltip tooltip-left"
              data-tip="Modifier la formation"
              aria-label={`Modifier la formation ${formation.title}`}
              onClick={() => onEditFormation(formation.id)}
            >
              <Edit3 className="size-[1.2em]" />
            </button>
          </PermissionGuard>
        ) : undefined
      }
      maxItemsShown={maxParcoursShown}
      showMore={isManagementView}
      emptyMessage="Aucun parcours associé"
      moreItemsLabel={(count) => `Afficher plus de parcours (${formatNumber(count)})`}
      overflowTitle={
        formation ? `Autres parcours de ${formation.title}` : undefined
      }
      footer={
        formation && baseRoute === "admin" && !usesFullWidthLayout ? (
          <PermissionGuard action="write" object="parcours">
            <button
              type="button"
              data-chatbot-target="formation-add-parcours"
              onClick={() => onCreateParcours?.(formation.id)}
              className={cn("btn btn-sm btn-dash mx-5", {
                "self-end": formation.parcours.length > 0,
              })}
            >
              <Plus className="size-[1.2em]" />
              <span>Ajouter un parcours</span>
            </button>
          </PermissionGuard>
        ) : undefined
      }
      placeholder={
        !formation ? (
          <PermissionGuard action="write" object="formation">
            <div className="relative w-fit">
              {isFirstFormation && (
                <span
                  className="pointer-events-none absolute -inset-1 rounded-field bg-primary/30 blur-md motion-safe:animate-pulse"
                  aria-hidden="true"
                />
              )}
              <button
                type="button"
                // Repère de l'assistant virtuel, qui guide vers ce bouton tant que la première formation n'existe pas.
                data-chatbot-target={isFirstFormation ? "first-formation" : undefined}
                className={cn(
                  // h-auto : le libellé peut passer sur deux lignes dans une carte étroite sans coller aux bords du bouton.
                  "btn relative h-auto min-h-10 py-2.5 text-center",
                  isFirstFormation ? "btn-primary btn-lg" : "btn-dash",
                )}
                onClick={onCreateFormation}
              >
                <Plus className="size-[1.2em]" />
                <span>
                  {isFirstFormation
                    ? "Créer ma première formation"
                    : "Créer une formation"}
                </span>
              </button>
            </div>
          </PermissionGuard>
        ) : undefined
      }
      fullWidth={usesFullWidthLayout}
      disableHoverScale={disableHoverScale}
    />
  );
};

export default LastParcoursItem;
