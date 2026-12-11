import { BadgeQuestionMark, Check, LockKeyhole } from "lucide-react";
import { createPortal } from "react-dom";
import useCourseQuiz from "../../../quiz/hooks/use-course-quiz";
import useSmartQuizPrompt from "../../../quiz/hooks/use-smart-quiz-prompt";
import AdminActivityNavigation from "./admin-activity-navigation";
import MobileActivityNavigation, { type MobileNextAction } from "./mobile-activity-navigation";
import ActivityTypeSelection from "./activity-type-selection";
import LessonReaderAndEditor from "./lesson-reader-and-editor";
import NoActivityPlaceholder from "./no-activity-placeholder";
import StudentActivityNavigation from "./student-activity-navigation";
import type { ModuleContentStore } from "../../hooks/use-module-content";
import FadeWrapper from "../../../../components/wrappers/FadeWrapper";
import { useCallback, useLayoutEffect, useRef, useState } from "react";

const ModuleContentPreview = ({
  store,
  smartQuizState,
  quizState,
  canEditSelectedLesson,
  canNavigateAsAdmin = false,
  aiIndexed = true,
  mobileNavigationSlot = null,
}: {
  store: ModuleContentStore;
  smartQuizState: ReturnType<typeof useSmartQuizPrompt>;
  quizState: ReturnType<typeof useCourseQuiz>;
  canEditSelectedLesson?: boolean;
  canNavigateAsAdmin?: boolean;
  aiIndexed?: boolean;
  /** Mobile : zone de la barre du bas où déposer les boutons précédent / suivant. */
  mobileNavigationSlot?: HTMLElement | null;
}) => {
  const {
    state,
    computed,
    dispatch,
    lessonActions,
    activityActions,
    isLoading,
  } = store;
  const {
    selectedLesson,
    selectedActivity,
    modalVisibility,
    textActivityContent,
    mode,
  } = state;
  const contentRef = useRef<HTMLDivElement>(null);
  const [previousContentHeight, setPreviousContentHeight] = useState<number>();
  const isActivityContentLoading = store.isActivityContentLoading;

  const handleNextActivity = () => {
    if (canNavigateAsAdmin) {
      dispatch({ type: "go_to_next_activity" });
    } else {
      smartQuizState.handleNextActivity();
    }
  };

  const handlePreviousActivity = () => {
    dispatch({ type: "go_to_previous_activity" });
  };

  // Mobile : même enchaînement que les boutons de la page (activité suivante, puis leçon ou cours suivant).
  const isStudentLessonLocked = !computed.isLessonCompleted && !computed.areAllActivitiesRead;
  const mobileNext: MobileNextAction | null = !computed.isLastActivitySelected
    ? { label: "Activité suivante", onClick: handleNextActivity }
    : canNavigateAsAdmin
      ? computed.hasNextLesson
        ? {
            label: computed.isLastLessonOfCurrentCourse ? "Cours suivant" : "Leçon suivante",
            disabled: modalVisibility !== "none",
            onClick: lessonActions.nextLesson,
          }
        : null
      : computed.isLastLessonSelected && computed.isLessonCompleted
        ? null
        : {
            label: computed.isLessonCompleted ? "Leçon suivante" : "Marquer la leçon comme terminée",
            icon: computed.isLessonCompleted
              ? undefined
              : isStudentLessonLocked
                ? <LockKeyhole className="size-5" aria-hidden="true" />
                : <Check className="size-5" aria-hidden="true" />,
            disabled: modalVisibility !== "none" || isStudentLessonLocked,
            onClick: smartQuizState.handleCompleteLesson,
          };

  const lessonActivities = selectedLesson?.activities ?? [];
  const selectedActivityIndex = selectedActivity
    ? lessonActivities.findIndex((activity) => activity.id === selectedActivity.id)
    : -1;
  const mobileActivityPosition =
    selectedActivityIndex >= 0
      ? { current: selectedActivityIndex + 1, total: lessonActivities.length }
      : null;

  useLayoutEffect(() => {
    const content = contentRef.current;
    if (isActivityContentLoading || mode !== "read" || !content) return;

    const measure = () => {
      const height = content.getBoundingClientRect().height;
      if (height > 0) setPreviousContentHeight(height);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, [isActivityContentLoading, mode]);

  const editTitle = useCallback(
    (title: string) => dispatch({ type: "update_activity_title", title }),
    [dispatch],
  );
  const editIframeSrc = useCallback(
    (src: string) => dispatch({ type: "update_activity_iframe_src", src }),
    [dispatch],
  );
  const editContent = useCallback(
    (content: string) =>
      dispatch({ type: "update_activity_content", content }),
    [dispatch],
  );

  const quizButton =
    computed.isLastActivitySelected &&
    computed.isLastLessonOfCurrentCourse &&
    aiIndexed ? (
      <button
        className="btn btn-secondary btn-outline"
        onClick={quizState.onLoadQuizzes}
      >
        <BadgeQuestionMark />
        Je veux me tester
      </button>
    ) : null;

  if (
    !isActivityContentLoading &&
    !selectedLesson?.activities?.length &&
    !["activity_type_selection", "write"].includes(mode)
  ) {
    return (
      <div data-fill-column className="flex flex-1 flex-col">
        <NoActivityPlaceholder key={selectedLesson?.id} />
      </div>
    );
  }

  if (mode === "activity_type_selection") {
    return (
      <ActivityTypeSelection
        onSelectType={activityActions.selectActivityType}
        onCancel={() =>
          dispatch({ type: "select_last_activity_from_current_lesson" })
        }
      />
    );
  }

  return (
    <div
      ref={contentRef}
      style={isActivityContentLoading ? { minHeight: previousContentHeight ?? 500 } : undefined}
    >
      <FadeWrapper>
      {mode === "read" && mobileNavigationSlot &&
        createPortal(
          <MobileActivityNavigation
            isFirstActivitySelected={computed.isFirstActivitySelected}
            position={mobileActivityPosition}
            next={mobileNext}
            onPreviousActivity={handlePreviousActivity}
          />,
          mobileNavigationSlot,
        )}
      <LessonReaderAndEditor
        isLessonCompleted={computed.isLessonCompleted}
        canEdit={canEditSelectedLesson}
        mode={mode}
        textActivityContent={textActivityContent}
        textActivityTitle={
          mode === "write" ? state.newActivityTitle : selectedActivity?.title
        }
        textActivityTitleError={mode !== "read" ? state.titleError : undefined}
        selectedActivity={selectedActivity}
        activityType={
          selectedActivity?.type ||
          (mode === "write" && state.activityType) ||
          "text"
        }
        iframeActivitySrc={
          mode === "write" ? state.newActivitySrc : selectedActivity?.url
        }
        selectedLesson={selectedLesson}
        showDeleteModal={modalVisibility === "deletionModal"}
        isLoading={isLoading}
        isActivityContentLoading={isActivityContentLoading}
        onOpenDeleteModal={() =>
          dispatch({
            type: "set_modal_visibility",
            modalVisibility: "deletionModal",
          })
        }
        onCloseDeleteModal={() =>
          dispatch({ type: "set_modal_visibility", modalVisibility: "none" })
        }
        onEditActivity={() => dispatch({ type: "select_mode", mode: "edit" })}
        onEditTitle={editTitle}
        onEditContent={editContent}
        onEditIframeSrc={editIframeSrc}
        onRateActivity={lessonActions.rateContent}
        onDeleteActivity={activityActions.deleteActivity}
        onClose={() =>
          mode === "write"
            ? dispatch({ type: "select_last_activity_from_current_lesson" })
            : dispatch({ type: "select_mode", mode: "read" })
        }
        onBack={() =>
          dispatch({ type: "select_mode", mode: "activity_type_selection" })
        }
        onRefreshActivity={activityActions.refreshSelectedLesson}
        onSaveActivity={activityActions.saveActivity}
      >
        {mode === "read" &&
          (canNavigateAsAdmin ? (
            <AdminActivityNavigation
              modalVisibility={modalVisibility}
              isFirstActivitySelected={computed.isFirstActivitySelected}
              isLastActivitySelected={computed.isLastActivitySelected}
              isLastLessonOfCurrentCourse={computed.isLastLessonOfCurrentCourse}
              hasNextLesson={computed.hasNextLesson}
              onPreviousActivity={handlePreviousActivity}
              onNextActivity={handleNextActivity}
              onNextLesson={lessonActions.nextLesson}
            />
          ) : (
            <StudentActivityNavigation
              areAllActivitiesRead={computed.areAllActivitiesRead}
              modalVisibility={modalVisibility}
              isLessonCompleted={computed.isLessonCompleted}
              isFirstActivitySelected={computed.isFirstActivitySelected}
              isLastActivitySelected={computed.isLastActivitySelected}
              isLastLessonSelected={computed.isLastLessonSelected}
              onPreviousActivity={handlePreviousActivity}
              onNextActivity={handleNextActivity}
              onCompleteLesson={smartQuizState.handleCompleteLesson}
            >
              {quizButton}
            </StudentActivityNavigation>
          ))}
      </LessonReaderAndEditor>
      </FadeWrapper>
    </div>
  );
};

export default ModuleContentPreview;
