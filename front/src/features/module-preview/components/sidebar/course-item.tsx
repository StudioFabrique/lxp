import { formatTitle } from "../../../../utils/helpers/text-helpers";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  CloudOff,
  ClipboardCheck,
  EyeOff,
  Plus,
  ArrowDownUp,
} from "lucide-react";
import { monitorForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import type { BaseEventPayload, ElementDragType } from "@atlaskit/pragmatic-drag-and-drop/dist/types/internal-types";
import SortableLessonItem from "./sortable-lesson-item";
import Course from "../../../../../src/utils/interfaces/course";
import {
  PropsWithChildren,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { motion } from "motion/react";
import LessonItem from "./lesson-item";
import CalendarLessonActivities from "./calendar-lesson-activities";
import Lesson from "../../../../../src/utils/interfaces/lesson";
import PermissionGuard from "../../../../components/guards/PermissionGuard";
import RoleRankGuard from "../../../../components/guards/RoleRankGuard";
import CourseActionsModal from "./course-actions-modal";
import CourseActions from "./course-actions";
import { AuthContext } from "../../../../store/AuthProvider";
import userBelongsToContacts from "../../../../utils/helpers/user-belongs-to-contacts";
import { AbilityContext } from "../../../../rbac/AbilityProvider";
import { cn } from "../../../../utils/cn";
import EmptyStatePlaceholder from "../../../../components/UI/empty-state-placeholder";
import CreateLessonModal from "./create-lesson-modal";
import type { CourseContentValues, UpdateCourseFormValues } from "./course-form.types";
import type Tag from "../../../../utils/interfaces/tag";
import EditCourseModal from "./edit-course-modal";
import CourseContentModal from "./course-content-modal";
import type { LessonFormValues } from "./lesson-form.types";
import { getUserArea } from "../../../../utils/helpers/user-role";

type CourseItemProps = {
  calendarMode?: boolean;
  disabled?: boolean;
  course: Course;
  selectedLesson: Lesson | undefined;
  assignmentSelected?: boolean;
  onSelectAssignment: () => void;
  onAddAssignment?: () => void;
  onSelectLesson: (lesson: Lesson) => void;
  onDeleteCourse: (courseId: number) => Promise<void>;
  onEnableCourse: (courseId: number, visibility: boolean) => Promise<void>;
  onPublishCourse: (courseId: number) => Promise<void>;
  onUpdateCourse: (
    courseId: number,
    values: UpdateCourseFormValues,
  ) => Promise<boolean>;
  /** Importe des leçons ou ressources existantes dans le cours. */
  onAddCourseContent?: (
    courseId: number,
    values: CourseContentValues,
  ) => Promise<boolean>;
  /** Tags du module, pour rechercher le contenu à importer. */
  parcoursTags?: Tag[];
  openEditOnMount?: boolean;
  /** Ouvre la fenêtre de création de leçon au chargement (lien « Ajouter une leçon »). */
  openCreateLessonOnMount?: boolean;
  editLessonId?: number;
  isOpen: boolean;
  isReorderingLessons?: boolean;
  onToggleLessonReordering?: () => void;
  hideCreateLessonButton?: boolean;
  lessonIdToScroll?: number;
  onLessonScrolled?: (lessonId: number) => void;
  onToggle: () => void;
  onOpen: () => void;
  onDeleteLesson: (lessonId: number) => Promise<void>;
  onCreateLesson: (
    courseId: number,
    data: {
      title: string;
      description: string;
      modalite: string;
      tagId: number;
    },
  ) => Promise<number | false>;
  onLessonCreated?: (lessonId: number) => void;
  onUpdateLesson: (
    lessonId: number,
    values: LessonFormValues,
  ) => Promise<boolean>;
  onLessonReorder?: (courseId: number, args: BaseEventPayload<ElementDragType>) => void;
};

export type ModalCourseType =
  | "visibility"
  | "publish"
  | "deleteCourse"
  | "deleteLesson";

const CourseItem = ({
  calendarMode = false,
  disabled = false,
  course,
  selectedLesson,
  assignmentSelected,
  onSelectAssignment,
  onAddAssignment,
  onSelectLesson,
  onDeleteCourse,
  onEnableCourse,
  onPublishCourse,
  onUpdateCourse,
  onAddCourseContent,
  parcoursTags = [],
  openEditOnMount = false,
  openCreateLessonOnMount = false,
  editLessonId,
  isOpen: isCourseOpen,
  isReorderingLessons = false,
  onToggleLessonReordering,
  hideCreateLessonButton = false,
  lessonIdToScroll,
  onLessonScrolled,
  onToggle,
  onOpen,
  onDeleteLesson,
  onCreateLesson,
  onLessonCreated,
  onUpdateLesson,
  onLessonReorder,
  children,
}: PropsWithChildren<CourseItemProps>) => {
  const { user } = useContext(AuthContext);
  const ability = useContext(AbilityContext);
  const isStaff = getUserArea(user) === "staff";

  const canEditCourse =
    !calendarMode && (ability.can("update", "course") ||
    userBelongsToContacts(user, course.contacts));

  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<ModalCourseType>("visibility");
  const [selectedLessonToDelete, setSelectedLessonToDelete] = useState<
    Lesson | undefined
  >(undefined);
  const [isModalLoading, setIsModalLoading] = useState(false);
  const [isDescriptionExpanded, setDescriptionExpanded] = useState(false);
  const [isCreatingLesson, setIsCreatingLesson] = useState(openCreateLessonOnMount && !hideCreateLessonButton);
  const [isSavingLesson, setIsSavingLesson] = useState(false);
  const [isEditingCourse, setIsEditingCourse] = useState(openEditOnMount);
  const [isSavingCourse, setIsSavingCourse] = useState(false);
  const [isImportingContent, setIsImportingContent] = useState(false);
  const [isSavingContent, setIsSavingContent] = useState(false);

  useEffect(() => {
    if (!isReorderingLessons || !onLessonReorder) return;
    return monitorForElements({
      canMonitor: ({ source }) => source.data.type === "lesson" && source.data.courseId === course.id,
      onDrop: (args) => onLessonReorder(course.id, args),
    });
  }, [course.id, isReorderingLessons, onLessonReorder]);

  const handleCreateLesson = async (data: {
    title: string;
    description: string;
    modalite: string;
    tagId: number;
  }): Promise<boolean> => {
    setIsSavingLesson(true);
    const lessonId = await onCreateLesson(course.id, data);
    setIsSavingLesson(false);
    if (lessonId) {
      setIsCreatingLesson(false);
      onOpen();
      onLessonCreated?.(lessonId);
    }
    return lessonId !== false;
  };

  const handleAddContent = async (values: CourseContentValues) => {
    if (!onAddCourseContent) return false;
    setIsSavingContent(true);
    const added = await onAddCourseContent(course.id, values);
    setIsSavingContent(false);
    if (added) onOpen();
    return added;
  };

  const handleUpdateCourse = async (values: UpdateCourseFormValues) => {
    setIsSavingCourse(true);
    const updated = await onUpdateCourse(course.id, values);
    setIsSavingCourse(false);
    return updated;
  };

  // State for the expander button visibility
  const [showDescriptionExpander, setShowDescriptionExpander] = useState(false);
  const descriptionRef = useRef<HTMLParagraphElement>(null);

  // Fourni par l'API (`calculate-module-progress.ts`), en pourcentage.
  const courseProgress = course.stats?.progress ?? 0;
  const isCourseCompleted = courseProgress === 100;

  // Sans leçon ni devoir, la création est proposée dans l'état vide plutôt que dans l'en-tête.
  const showEmptyState = course.lessons.length === 0 && !course.assignment;

  const handleToggleCourseTab = () => {
    if (disabled) return;
    onToggle();
  };

  const handleClickMenu = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  const handleOpenModal = (
    modalType: ModalCourseType,
    e?: React.MouseEvent,
  ) => {
    e?.stopPropagation();
    setModalType(modalType);
    setShowModal(true);
  };

  const handleOpenLessonDeletionModal = (lesson: Lesson) => {
    setSelectedLessonToDelete(lesson);
    handleOpenModal("deleteLesson");
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setIsModalLoading(false);
  };

  const handleConfirmAction = async () => {
    setIsModalLoading(true);
    switch (modalType) {
      case "deleteCourse":
        await onDeleteCourse(course.id);
        break;
      case "deleteLesson":
        if (selectedLessonToDelete?.id) {
          await onDeleteLesson(selectedLessonToDelete.id);
          setSelectedLessonToDelete(undefined);
        }
        break;
      case "visibility":
        await onEnableCourse(course.id, !course.visibility);
        break;
      case "publish":
        await onPublishCourse(course.id);
        break;
      default:
        break;
    }
    handleCloseModal();
  };

  const handleClickToggleExpandDescription = () => {
    setDescriptionExpanded((prev) => !prev);
  };

  useEffect(() => {
    const element = descriptionRef.current;
    if (!element || !isCourseOpen) return;

    const checkOverflow = () => {
      // If height is 0, the element is likely still hidden/animating, skip calculation
      if (element.clientHeight === 0) return;

      const isOverflowing = element.scrollHeight > element.clientHeight + 1;
      setShowDescriptionExpander(isOverflowing);
    };

    const observer = new ResizeObserver(checkOverflow);
    observer.observe(element);

    // Trigger once immediately
    checkOverflow();

    return () => observer.disconnect();
  }, [isCourseOpen, course.description]);

  return (
    <>
      <CreateLessonModal
        open={!calendarMode && isCreatingLesson}
        courseTitle={formatTitle(course.title)}
        courseTags={course.tags ?? []}
        isSaving={isSavingLesson}
        onClose={() => setIsCreatingLesson(false)}
        onSubmit={handleCreateLesson}
      />
      {!calendarMode && isEditingCourse && (
        <EditCourseModal
          course={course}
          isSubmitting={isSavingCourse}
          onClose={() => setIsEditingCourse(false)}
          onSubmit={handleUpdateCourse}
        />
      )}
      {!calendarMode && isImportingContent && (
        <CourseContentModal
          parcoursTags={parcoursTags}
          isSubmitting={isSavingContent}
          onClose={() => setIsImportingContent(false)}
          onSubmit={handleAddContent}
        />
      )}
      <CourseActionsModal
        modalType={modalType}
        showModal={!calendarMode && showModal}
        isModalLoading={isModalLoading}
        course={course}
        lesson={selectedLessonToDelete}
        onCancel={handleCloseModal}
        onConfirm={handleConfirmAction}
      />

      <div className="flex flex-col w-full relative select-none">
        {!course.isPublished || !course.visibility ? (
          <div
            className={cn(
              "badge absolute -top-3 -left-3 gap-1 tooltip tooltip-right z-11",
              {
                "badge-info tooltip-info": !course.isPublished,
                "badge-warning tooltip-warning":
                  course.isPublished && !course.visibility,
              },
            )}
            data-tip={
              !course.isPublished
                ? "Ce cours n'est pas publié"
                : "Cours invisible"
            }
          >
            {!course.isPublished ? (
              <CloudOff className="w-4 h-4" aria-hidden="true" />
            ) : (
              <EyeOff className="w-4 h-4" aria-hidden="true" />
            )}
            {/* Le statut est écrit : une icône seule ne dit pas qu'il s'agit d'un brouillon. */}
            <span className="text-xs font-semibold">
              {!course.isPublished ? "Brouillon" : "Masqué"}
            </span>
          </div>
        ) : null}
        <div
          className={cn(
            "flex flex-col w-full cursor-pointer group z-10",
            disabled && "pointer-events-none opacity-50",
            isCourseOpen
              ? "bg-primary/80 hover:bg-primary/90"
              : "bg-primary/75 hover:bg-primary/90",
            isStaff && isCourseOpen ? "rounded-t-lg" : "rounded-lg",
          )}
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-disabled={disabled}
          inert={disabled}
          aria-expanded={isCourseOpen}
          aria-label={formatTitle(course.title)}
          onClick={handleToggleCourseTab}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget) return;
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              handleToggleCourseTab();
            }
          }}
        >
          {/* Header Content */}
          <div className="flex flex-col gap-1 p-4">
            <div className="flex justify-between items-center gap-1">
              <span className="flex gap-1 items-center min-w-0">
                <div className="text-primary-content">
                  {isCourseOpen ? (
                    <ChevronDown className="w-5" />
                  ) : (
                    <ChevronRight className="w-5" />
                  )}
                </div>
                <h3 className="font-semibold text-primary-content line-clamp-2 break-words first-letter:uppercase" title={formatTitle(course.title)}>
                  {formatTitle(course.title)}
                </h3>
              </span>
              {isCourseCompleted && (
                <Check className="text-success group-hover:text-primary-content" />
              )}
              {canEditCourse && (
                <div className="flex gap-1 items-center">
                  {isCourseOpen && !hideCreateLessonButton && !showEmptyState && (
                    <PermissionGuard action="write" object="course">
                      <button
                        className="btn btn-primary btn-xs gap-1 tooltip hover:border-primary-content/40 hover:bg-primary-content/20"
                        data-tip="Créer une leçon"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsCreatingLesson(true);
                        }}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </PermissionGuard>
                  )}

                  {isCourseOpen && !calendarMode && !hideCreateLessonButton && course.lessons.length > 1 && (
                    <PermissionGuard action="update" object="lesson">
                      <button
                        type="button"
                        className={cn(
                          "btn btn-xs tooltip",
                          isReorderingLessons
                            ? "btn-secondary"
                            : "btn-ghost border-none text-primary-content shadow-none hover:bg-primary-content/20",
                        )}
                        data-tip={isReorderingLessons ? "Terminer" : "Réorganiser les leçons"}
                        aria-label={isReorderingLessons ? "Terminer la réorganisation des leçons" : "Réorganiser les leçons"}
                        aria-pressed={isReorderingLessons}
                        onClick={(event) => { event.stopPropagation(); onToggleLessonReordering?.(); }}
                      >
                        <ArrowDownUp className="size-4" />
                      </button>
                    </PermissionGuard>
                  )}

                  <PermissionGuard action="update" object="course">
                    <CourseActions
                      course={course}
                      onOpenModal={handleOpenModal}
                      onEdit={(event) => {
                        event.stopPropagation();
                        setIsEditingCourse(true);
                      }}
                      onImportContent={
                        onAddCourseContent
                          ? (event) => {
                              event.stopPropagation();
                              setIsImportingContent(true);
                            }
                          : undefined
                      }
                      onAddAssignment={
                        onAddAssignment
                          ? (event) => {
                              event.stopPropagation();
                              onAddAssignment();
                            }
                          : undefined
                      }
                      onClickMenu={handleClickMenu}
                    />
                  </PermissionGuard>
                </div>
              )}
            </div>
          </div>
          {!isStaff && (
            <RoleRankGuard ranks={[3]}>
              <progress
                className="w-full progress progress-secondary bg-primary rounded-b-full -mt-1.5 transition-all"
                value={courseProgress}
                max={100}
              />
            </RoleRankGuard>
          )}
        </div>
        <motion.div
          className={cn(
            // Pas de défilement propre : la colonne entière défile, deux barres imbriquées seraient laides.
            "bg-primary/20 rounded-b-xl overflow-hidden",
            !isStaff && "-mt-2 pt-2",
          )}
          // Un cours déjà ouvert à l'affichage ne rejoue pas son dépliage.
          initial={false}
          style={{
            visibility: isCourseOpen ? "visible" : "hidden",
          }}
          animate={{
            height: isCourseOpen ? "auto" : 0,
          }}
        >
          <div className="p-4 flex flex-col gap-4">
            {course.description && (
              <span className="flex-1 min-w-0">
                <p
                  ref={descriptionRef}
                  className={cn("text-sm wrap-break-word overflow-hidden min-w-0 first-letter:uppercase", !isDescriptionExpanded && "line-clamp-1")}
                >
                  {course.description}
                </p>

                {/* Render the button based on the state calculated in useEffect */}
                {(showDescriptionExpander || isDescriptionExpanded) && (
                  <span
                    className={cn("text-xs link cursor-pointer select-", disabled && "pointer-events-none opacity-50")}
                    onClick={disabled ? undefined : handleClickToggleExpandDescription}
                  >
                    {`Voir ${isDescriptionExpanded ? "moins" : "plus"}`}
                  </span>
                )}
              </span>
            )}

            {/* Lessons List */}
            {course.lessons.length > 0 ? (
              course.lessons.map(
                (lesson) =>
                  lesson.id && (
                    <SortableLessonItem key={lesson.id} courseId={course.id} lessonId={lesson.id} lessonTitle={formatTitle(lesson.title)} enabled={isReorderingLessons && !calendarMode}>
                      <LessonItem
                        calendarMode={calendarMode}
                        disabled={disabled}
                        lesson={lesson}
                        courseTags={course.tags ?? []}
                        selectedLesson={selectedLesson}
                        canEditLesson={canEditCourse}
                        isReordering={isReorderingLessons}
                        openEditOnMount={lesson.id === editLessonId}
                        isCourseOpen={isCourseOpen}
                        shouldScrollIntoView={lesson.id === lessonIdToScroll}
                        onScrolledIntoView={onLessonScrolled}
                        onSelectLesson={onSelectLesson}
                        onOpenModal={handleOpenLessonDeletionModal}
                        onUpdateLesson={onUpdateLesson}
                      >
                        {isReorderingLessons ? null : calendarMode ? (
                          <CalendarLessonActivities
                            lesson={selectedLesson?.id === lesson.id ? selectedLesson : lesson}
                          />
                        ) : children}
                      </LessonItem>
                    </SortableLessonItem>
                  ),
              )
            ) : showEmptyState ? (
              <EmptyStatePlaceholder
                compact
                withBorder={false}
                icon={BookOpen}
                title="Aucune leçon disponible"
              >
                {canEditCourse && !hideCreateLessonButton && (
                  <PermissionGuard action="write" object="course">
                    <button
                      type="button"
                      className="btn btn-primary btn-xs gap-1"
                      onClick={() => setIsCreatingLesson(true)}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Créer une leçon
                    </button>
                  </PermissionGuard>
                )}
              </EmptyStatePlaceholder>
            ) : null}
            {!calendarMode && course.assignment && (
              <button
                type="button"
                className={cn(
                  "flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-4 text-sm font-medium transition-colors disabled:cursor-default",
                  assignmentSelected
                    ? "bg-primary/20 text-base-content ring-1 ring-primary/40"
                    : "bg-primary/10 text-base-content hover:bg-primary/20",
                )}
                disabled={disabled}
                aria-current={assignmentSelected ? "step" : undefined}
                onClick={(event) => {
                  event.stopPropagation();
                  onSelectAssignment();
                }}
              >
                <span className="flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4" /> Devoir
                </span>
                {course.assignment.submissions.some(
                  (submission) => submission.submittedAt,
                ) && (
                  <Check className="h-5 w-5 rounded-full bg-success p-1 stroke-3 stroke-success-content" />
                )}
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </>
  );
};

export default CourseItem;
