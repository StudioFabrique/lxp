import { useEffect, useState, useContext } from "react";
import { ArrowDownUp, FileText, Plus } from "lucide-react";
import { monitorForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { Activity } from "../../../../../src/utils/interfaces/activity";
import FadeWrapper from "../../../../../src/components/wrappers/FadeWrapper";
import PermissionGuard from "../../../../components/guards/PermissionGuard";
import { AbilityContext } from "../../../../rbac/AbilityProvider";
import ActivityItem from "./activity-item";
import {
  BaseEventPayload,
  ElementDragType,
} from "@atlaskit/pragmatic-drag-and-drop/dist/types/internal-types";
import { cn } from "../../../../utils/cn";
import { formatNumber } from "../../../../utils/helpers/format-number";
import EmptyStatePlaceholder from "../../../../components/UI/empty-state-placeholder";

type ActivityListProps = {
  readOnly?: boolean;
  showUnreadIndicators?: boolean;
  activities?: Activity[];
  lessonId?: number;
  selectedActivity?: Activity | null;
  newActivityButtonDisabled?: boolean;
  canEdit?: boolean;
  isLoading: boolean;
  onActivityReorder?: (args: BaseEventPayload<ElementDragType>) => void;
  onSelectActivity?: (activity: Activity) => void;
  onClickCreateActivity?: () => void;
  isReorderingActivities?: boolean;
  onReorderingActivitiesChange?: (isReordering: boolean) => void;
};

export default function ActivityList({
  readOnly = false,
  showUnreadIndicators = false,
  activities,
  lessonId,
  selectedActivity,
  newActivityButtonDisabled,
  canEdit,
  isLoading,
  onActivityReorder,
  onSelectActivity,
  onClickCreateActivity,
  isReorderingActivities,
  onReorderingActivitiesChange,
}: Readonly<ActivityListProps>) {
  const ability = useContext(AbilityContext);
  const [localIsReordering, setLocalIsReordering] = useState(false);
  const isReordering = isReorderingActivities ?? localIsReordering;

  const canUserEdit = Boolean(!readOnly && canEdit && ability.can("update", "lesson"));

  useEffect(() => {
    if (!isReordering || !canUserEdit || !onActivityReorder) return;
    return monitorForElements({
      canMonitor: ({ source }) => source.data.type === "activity" && source.data.lessonId === lessonId,
      onDrop({ source, location }) {
        const destination = location.current.dropTargets[0];
        if (destination?.data.type !== "activity" || destination.data.lessonId !== lessonId) return;
        onActivityReorder({ source, location });
      },
    });
  }, [canUserEdit, isReordering, lessonId, onActivityReorder]);

  const isEmpty = !isLoading && !activities?.length;
  const createButton = !readOnly && onClickCreateActivity && canEdit && !isReordering && (
    <PermissionGuard action="update" object="lesson">
      <button
        className={cn("btn btn-primary opacity-70 btn-xs gap-1", !isEmpty && "mt-2")}
        disabled={newActivityButtonDisabled}
        data-chatbot-target="module-add-activity"
        onClick={onClickCreateActivity}
      >
        <Plus className="h-3.5 w-3.5" />
        Ajouter une activité
      </button>
    </PermissionGuard>
  );

  if (isEmpty) {
    return (
      <EmptyStatePlaceholder
        compact
        withBorder={false}
        icon={FileText}
        title="Aucune activité"
      >
        {createButton}
      </EmptyStatePlaceholder>
    );
  }

  return (
    <FadeWrapper>
      <div className="flex w-full flex-col items-center gap-1 px-4 transition-all mt-2 select-none">
        <div className="mb-1 mt-2 flex w-full items-center justify-between pb-1 text-xs font-semibold text-base-content/60">
          {isLoading ? (
            <div className="skeleton h-4 w-24" aria-hidden="true" />
          ) : (
            <div className=" flex items-center gap-0.5">
              <span>Activités</span>
              <span>
                {(activities?.length || 0) > 1
                  ? `(${formatNumber(activities?.length ?? 0)})`
                  : null}
              </span>
            </div>
          )}
          {canUserEdit && (activities?.length ?? 0) > 1 && (
            <button
              type="button"
              className={cn("btn btn-xs tooltip", isReordering ? "btn-primary" : "btn-ghost text-base-content")}
              data-tip={isReordering ? "Terminer" : "Réorganiser les activités"}
              aria-label={isReordering ? "Terminer la réorganisation des activités" : "Réorganiser les activités"}
              aria-pressed={isReordering}
              onClick={() => {
                if (onReorderingActivitiesChange) {
                  onReorderingActivitiesChange(!isReordering);
                } else {
                  setLocalIsReordering((current) => !current);
                }
              }}
            >
              <ArrowDownUp className="size-4" />
            </button>
          )}
        </div>
        {isLoading ? (
          <output aria-label="Chargement des activités" className="block w-full space-y-2">
            <span className="sr-only">Chargement des activités…</span>
            {[0, 1, 2].map((item) => <div key={item} className="skeleton h-8 w-full" aria-hidden="true" />)}
          </output>
        ) : (
          activities?.map((activity, index) => (
            <ActivityItem
              key={activity.id}
              disabled={readOnly}
              activity={activity}
              showUnreadIndicator={showUnreadIndicators}
              index={index}
              lessonId={lessonId}
              isSelected={selectedActivity?.id === activity.id}
              canEdit={canUserEdit}
              isReordering={isReordering}
              onSelect={() => onSelectActivity?.(activity)}
            />
          ))
        )}
        {!isEmpty && createButton}
      </div>
    </FadeWrapper>
  );
}
