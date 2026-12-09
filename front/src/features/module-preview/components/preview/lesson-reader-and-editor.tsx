import { SIDEBAR_LIMIT_ATTRIBUTE } from "../../hooks/use-sidebar-bottom-limit";
import {
  Activity,
  ActivityType,
} from "../../../../../src/utils/interfaces/activity";
import RatingPanelButton from "../../../../../src/components/UI/lesson-rating/rating-panel-button";
import { type PropsWithChildren, useCallback, useState } from "react";
import ActivityActionsMenu from "./activity-actions-menu";
import ActivityHeader from "../../../../features/lesson/components/edit/activities/activity-header";
import TiptapActivity from "../writing/tip-tap-activity";
import Lesson from "../../../../../src/utils/interfaces/lesson";
import ActivityDeleteModal from "./activity-delete-modal";
import ActivityPreview from "./activity-preview";
import ActivityContentSkeleton from "./activity-content-skeleton";
import IframeActivity from "./iframe-activity";
import { ActivitySelectMode } from "../../store/module-content-reducer";
import Modal from "../../../../components/UI/modal/modal";
import Video from "../../../lesson/components/edit/activities/video";
import ImageActivityEditor from "../../../lesson/components/edit/activities/image/image-activity-editor";
import ResourcePreview from "../../../lesson/components/edit/activities/resources/preview/resource-preview";
import ResourceUpload from "../../../lesson/components/edit/activities/resources/resource-upload";
import { cn } from "../../../../utils/cn";

type Props = {
  mode: ActivitySelectMode;
  parent?: "lesson" | "resource";
  parentId?: number;
  canEdit?: boolean;
  isLessonCompleted: boolean;
  selectedLesson?: Lesson;
  selectedActivity?: Activity;
  activityType: ActivityType;
  textActivityTitle?: string;
  textActivityTitleError?: string;
  textActivityContent?: string;
  iframeActivitySrc?: string;
  showDeleteModal: boolean;
  isLoading?: boolean;
  isActivityContentLoading?: boolean;
  fadeScrollButtonsOnly?: boolean;
  hideScrollButtons?: boolean;
  onEditTitle: (title: string) => void;
  onEditContent: (content: string) => void;
  onEditIframeSrc: (src: string) => void;
  onRateActivity?: (rating: number) => void;
  onEditActivity: () => void;
  onOpenDeleteModal: () => void;
  onDeleteActivity: () => void | Promise<unknown>;
  onCloseDeleteModal?: () => void;
  onClose: () => void;
  onBack: () => void;
  onRefreshActivity: (selectLastActivity?: boolean) => Promise<boolean>;
  onSaveActivity: (
    id?: number,
    title?: string,
    content?: string,
  ) => Promise<boolean>;
};

// Composant pour prévisualiser et editer une leçon avec son activité selectionné
const LessonReaderAndEditor = ({
  mode,
  parent = "lesson",
  parentId,
  canEdit,
  isLessonCompleted,
  selectedLesson,
  selectedActivity,
  activityType,
  textActivityTitle,
  textActivityTitleError,
  iframeActivitySrc,
  textActivityContent,
  showDeleteModal,
  isLoading,
  isActivityContentLoading = false,
  fadeScrollButtonsOnly,
  hideScrollButtons,
  onEditContent,
  onEditTitle,
  onEditIframeSrc,
  onRateActivity,
  onEditActivity,
  onOpenDeleteModal,
  onCloseDeleteModal,
  onDeleteActivity,
  onClose,
  onBack,
  onRefreshActivity,
  onSaveActivity,
  children,
}: PropsWithChildren<Props>) => {
  const [headerSticky, setHeaderSticky] = useState(false);
  const lessonRating = selectedLesson?.lessonRating?.[0]?.rating;

  const hasOwnEditorHeader =
    canEdit &&
    (mode === "write" || mode === "edit") &&
    ["video", "image"].includes(activityType);
  const isResourceEditor =
    canEdit &&
    (mode === "write" || mode === "edit") &&
    activityType === "resource";

  const handleMediaSaved = useCallback(async () => {
    await onRefreshActivity(mode === "write");
  }, [mode, onRefreshActivity]);

  const handleFinishResourceEditing = useCallback(async () => {
    if (mode === "edit") {
      const saved = await onSaveActivity(
        selectedActivity?.id,
        textActivityTitle,
      );
      if (!saved) return;
    }
    await onRefreshActivity(false);
  }, [
    mode,
    onRefreshActivity,
    onSaveActivity,
    selectedActivity?.id,
    textActivityTitle,
  ]);

  const handleConfirmDelete = useCallback(
    () => onDeleteActivity(),
    [onDeleteActivity],
  );

  return (
    <>
      {showDeleteModal && selectedActivity && textActivityTitle && onCloseDeleteModal && (
        <Modal title="Supprimer l'activité" leftLabel="Annuler">
          <ActivityDeleteModal
            onCloseDeleteModal={onCloseDeleteModal}
            onConfirmDelete={handleConfirmDelete}
            textActivityTitle={textActivityTitle}
            isOpen
          />
        </Modal>
      )}

      {/* Carte de contenu et boutons de navigation : la colonne de gauche descend jusqu'au bas de cet ensemble. */}
      <div {...{ [SIDEBAR_LIMIT_ATTRIBUTE]: "" }} className="flex flex-col gap-5">
        {isLessonCompleted && lessonRating && onRateActivity && (
          <div className="w-full flex justify-end items-center">
            <RatingPanelButton
              note={lessonRating}
              onRateContent={onRateActivity}
            />
          </div>
        )}

        {/* Rendu de l'activité */}
        <div
          className="bg-base-200 border border-base-300 rounded-lg p-3 md:p-6 mb-4 shadow-sm relative"
        >
          {/* Header de l'activité : titre et menu contextuel */}
          {isResourceEditor ? (
            <ActivityHeader
              title={textActivityTitle || "Ressources"}
              activityType="resource"
              titleEditable
              autoFocusTitle={mode === "write"}
              titleError={textActivityTitleError}
              onEditTitle={onEditTitle}
              className="font-semibold text-primary flex justify-between items-center mb-6"
              titleClassName="text-lg md:text-2xl font-bold first-letter:uppercase"
              cancelLabel={mode === "edit" ? "Terminer" : "Annuler"}
              cancelClassName={
                mode === "edit"
                  ? "btn btn-primary text-base-100"
                  : "btn btn-outline"
              }
              cancelDisabled={isLoading}
              onCancel={mode === "edit" ? handleFinishResourceEditing : onBack}
            />
          ) : !hasOwnEditorHeader &&
            canEdit &&
            (mode === "write" || mode === "edit") ? (
            <ActivityHeader
              title={textActivityTitle || ""}
              activityType={activityType}
              titleEditable
              autoFocusTitle={mode === "write"}
              titleError={textActivityTitleError}
              onEditTitle={onEditTitle}
              className="font-semibold flex justify-between items-center mb-4"
              titleClassName="text-lg md:text-2xl font-bold flex-1"
              cancelLabel="Annuler"
              cancelClassName="btn btn-sm btn-outline"
              cancelDisabled={isLoading}
              onCancel={mode === "write" ? onBack : onClose}
              enableSticky
              onStickyChange={setHeaderSticky}
              fadeScrollButtonsOnly={fadeScrollButtonsOnly}
              hideScrollButtons={hideScrollButtons}
            />
          ) : !hasOwnEditorHeader ? (
            <ActivityHeader
              title={textActivityTitle ?? ""}
              activityType={activityType}
              className="font-semibold text-primary flex justify-between items-center mb-6"
              titleClassName="text-lg md:text-2xl font-bold first-letter:uppercase"
              enableSticky
              fadeScrollButtonsOnly={fadeScrollButtonsOnly}
              hideScrollButtons={hideScrollButtons}
            >
              {selectedActivity && canEdit && (
                <ActivityActionsMenu
                  activity={selectedActivity}
                  permissionSubject={parent}
                  onEditActivity={onEditActivity}
                  onOpenDeleteModal={onOpenDeleteModal}
                  disabled={mode !== "read" || isActivityContentLoading}
                />
              )}
            </ActivityHeader>
          ) : null}

          {/* Afficher l'éditeur TipTap si le type de l'activité est "text" */}
          {isActivityContentLoading ? (
            <ActivityContentSkeleton />
          ) : activityType === "text" ? (
            <div className={cn(mode === "read" ? "mt-4" : undefined)}>
              <TiptapActivity
                key={`tiptap-${mode}`}
                mode={mode}
                id={selectedActivity?.id}
                title={textActivityTitle}
                content={textActivityContent}
                onEditTitle={onEditTitle}
                onEditContent={onEditContent}
                onSave={onSaveActivity}
                onFinishSaving={onClose}
                headerSticky={headerSticky}
              />
            </div>
          ) : activityType === "iframe" ? (
            /* Si "iframe", afficher l'éditeur iframe */
            <IframeActivity
              key={selectedActivity?.id ?? "new-iframe"}
              mode={mode}
              src={iframeActivitySrc}
              onChangeSrc={onEditIframeSrc}
              onSave={onSaveActivity}
              onFinishSaving={onClose}
            />
          ) : activityType === "video" && hasOwnEditorHeader ? (
            <Video
              key={selectedActivity?.id ?? "new-video"}
              activity={selectedActivity}
              isEditing={mode === "edit"}
              parentId={parentId ?? selectedLesson?.id}
              parent={parent}
              onCancel={mode === "write" ? onBack : onClose}
              onSaved={handleMediaSaved}
            />
          ) : activityType === "image" && hasOwnEditorHeader ? (
            <ImageActivityEditor
              key={selectedActivity?.id ?? "new-image"}
              activity={selectedActivity}
              parentId={parentId ?? selectedLesson?.id}
              parent={parent}
              onCancel={() => (mode === "write" ? onBack() : onClose())}
              onSaved={handleMediaSaved}
            />
          ) : activityType === "resource" && isResourceEditor ? (
            mode === "write" ? (
              <ResourceUpload
                parentId={parentId ?? selectedLesson?.id}
                parent={parent}
                title={textActivityTitle}
                onCancel={() => onBack()}
                onSaved={handleMediaSaved}
              />
            ) : selectedActivity ? (
              <ResourcePreview
                activity={selectedActivity}
                parent={parent}
                onCancel={() => undefined}
              />
            ) : null
          ) : (
            /* Sinon afficher l'activité d'un autre type "video", "image" ou "resources" */
            <ActivityPreview activity={selectedActivity} />
          )}
        </div>

        {/* Boutons de navigation */}
        <div className="flex justify-end items-center">
          {isActivityContentLoading ? (
            <div className="skeleton h-10 w-44" aria-hidden="true" />
          ) : children}
        </div>
      </div>
    </>
  );
};

export default LessonReaderAndEditor;
