import { Pencil, Trash2 } from "lucide-react";
import { cloneElement, ReactNode, useContext } from "react";
import { ResourceListItem } from "../../views/ResourcesHome";
import { AbilityContext } from "../../../../rbac/AbilityProvider";
import PermissionGuard from "../../../../components/guards/PermissionGuard";
import HierarchicalListCard from "../../../../components/UI/hierarchical-list-card/HierarchicalListCard";
import activityIconType from "../../../../utils/helpers/activity-icon-type";
import { ACTIVITIES } from "../../../../config/urls";
import { formatNumber } from "../../../../utils/helpers/format-number";
import ImageActionButton from "../../../../components/UI/image-action-button";

type Props = {
  resourcesList?: ResourceListItem[] | null;
  children?: ReactNode;
  onDeleteResource?: (resource: ResourceListItem) => void;
};

export default function ResourcesListCard({
  resourcesList,
  children,
  onDeleteResource,
}: Readonly<Props>) {
  const ability = useContext(AbilityContext);
  const adminView = Boolean(onDeleteResource);
  const list = Array.isArray(resourcesList) ? resourcesList : [];
  if (!list.length) return <>{children}</>;
  return (
    <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 xl:grid-cols-3">
      {list.map((resource) => {
        const path = adminView
          ? `/admin/resources/edit/${resource.id}`
          : `/student/ressources/details/${resource.id}`;
        const hasHeaderImage = Boolean(resource.imageUrl);
        return (
          <HierarchicalListCard
            key={resource.id}
            label="Ressource supplémentaire"
            title={resource.title}
            headerBackgroundImage={
              resource.imageUrl
                ? `${ACTIVITIES}images/${encodeURIComponent(resource.imageUrl)}`
                : undefined
            }
            description={
              <div className="flex flex-wrap gap-x-2 gap-y-1">
                <span>{resource.author}</span>
              </div>
            }
            action={
              <div className="flex items-center gap-1">
                {adminView && (
                  <PermissionGuard action="update" object="resource">
                    <ImageActionButton
                      overImage={hasHeaderImage}
                      tooltip="Modifier la ressource"
                      label={`Modifier la ressource ${resource.title}`}
                      to={path}
                    >
                      <Pencil className="size-[1.2em]" />
                    </ImageActionButton>
                  </PermissionGuard>
                )}
                {onDeleteResource && ability.can("delete", "resource") && (
                  <ImageActionButton
                    tone="danger"
                    overImage={hasHeaderImage}
                    tooltip="Supprimer la ressource"
                    label={`Supprimer la ressource ${resource.title}`}
                    onClick={() => onDeleteResource(resource)}
                  >
                    <Trash2 className="size-[1.2em]" />
                  </ImageActionButton>
                )}
              </div>
            }
            items={(resource.activities ?? []).map((activity) => ({
              id: activity.id,
              title: activity.title ?? "Activité",
              description: `Activité ${activity.order + 1}`,
              icon: cloneElement(activityIconType(activity.type), {
                strokeWidth: 1.5,
              }),
              to: `${path}?activityId=${activity.id}`,
            }))}
            emptyMessage="Aucune activité associée"
            moreItemsLabel={(count) => `Afficher plus d'activités (${formatNumber(count)})`}
            overflowTitle={`Activités de ${resource.title}`}
          />
        );
      })}
    </section>
  );
}
