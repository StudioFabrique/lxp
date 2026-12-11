import type Course from "../../../utils/interfaces/course";
import type Module from "../../../utils/interfaces/module";
import useCourseQuiz from "../../quiz/hooks/use-course-quiz";
import useSmartQuizPrompt from "../../quiz/hooks/use-smart-quiz-prompt";
import type { ModuleContentStore } from "../hooks/use-module-content";
import type { ModuleCalendarStore } from "../hooks/use-module-calendar";
import AssignmentEditor from "./assignment/assignment-editor";
import CourseAssignmentView from "./assignment/course-assignment";
import ModuleCourseCalendar from "./calendar/module-course-calendar";
import ModuleData from "./module-data/module-data";
import ModuleContentPreview from "./preview/module-content-preview";
import NextCourseButton from "./sidebar/next-course-button";

type ModuleContentBodyProps = {
  module: Module & { parcours: string };
  store: ModuleContentStore;
  calendar?: ModuleCalendarStore;
  selectedCourse?: Course;
  selectedAssignmentCourseId?: number;
  requestedAssignmentSubmissionId?: number;
  quiz: ReturnType<typeof useCourseQuiz>;
  smartQuiz: ReturnType<typeof useSmartQuizPrompt>;
  canEditSelectedLesson: boolean;
  canNavigateAsAdmin: boolean;
  isStaff: boolean;
  onSelectAssignment: (courseId?: number) => void;
  isEditingAssignment: boolean;
  onEditAssignment: (courseId: number) => void;
  /** Mobile : zone de la barre du bas où déposer les boutons précédent / suivant de l'activité. */
  mobileNavigationSlot?: HTMLElement | null;
};

export default function ModuleContentBody({
  module,
  store,
  calendar,
  selectedCourse,
  selectedAssignmentCourseId,
  requestedAssignmentSubmissionId,
  quiz,
  smartQuiz,
  canEditSelectedLesson,
  canNavigateAsAdmin,
  isStaff,
  onSelectAssignment,
  isEditingAssignment,
  onEditAssignment,
  mobileNavigationSlot,
}: Readonly<ModuleContentBodyProps>) {
  const { scrollTopRef } = store;

  if (calendar) {
    return <ModuleCourseCalendar module={module} store={calendar} />;
  }

  if (isEditingAssignment && isStaff && selectedCourse) {
    const closeEditor = () =>
      onSelectAssignment(
        selectedCourse.assignment ? selectedCourse.id : undefined,
      );
    return (
      <AssignmentEditor
        key={selectedCourse.id}
        course={selectedCourse}
        onCancel={closeEditor}
        onSave={async (assignment) => {
          const saved = await store.courseActions.saveAssignment(
            selectedCourse.id,
            assignment,
          );
          if (saved) onSelectAssignment(selectedCourse.id);
        }}
      />
    );
  }

  if (selectedAssignmentCourseId && selectedCourse?.assignment) {
    return (
      <CourseAssignmentView
        course={selectedCourse}
        staff={isStaff}
        initialSubmissionId={requestedAssignmentSubmissionId}
        onChanged={store.moduleActions.fetchModuleData}
        onEdit={() => onEditAssignment(selectedCourse.id)}
        onDelete={async () => {
          const deleted = await store.courseActions.deleteAssignment(
            selectedCourse.id,
          );
          if (deleted) onSelectAssignment(undefined);
        }}
      />
    );
  }

  if (!store.state.selectedLesson) {
    return (
      <ModuleData
        moduleData={module}
        nextCourseAction={!selectedAssignmentCourseId && (
          <NextCourseButton
            courses={module.courses}
            onSelectLesson={(lesson) => {
              onSelectAssignment(undefined);
              if (lesson.id) store.dispatch({ type: "select_lesson_by_id", id: lesson.id });
            }}
            onSelectAssignment={onSelectAssignment}
          />
        )}
      />
    );
  }

  return (
    <div ref={scrollTopRef} className="flex flex-col has-[[data-fill-column]]:flex-1">
      <ModuleContentPreview
        store={store}
        quizState={quiz}
        aiIndexed={selectedCourse?.aiIndexed !== false}
        smartQuizState={smartQuiz}
        canEditSelectedLesson={canEditSelectedLesson}
        canNavigateAsAdmin={canNavigateAsAdmin}
        mobileNavigationSlot={mobileNavigationSlot}
      />
    </div>
  );
}
