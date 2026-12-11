import {
  type CSSProperties,
  type PropsWithChildren,
  useEffect,
  useState,
} from "react";
import type Course from "../../../../../src/utils/interfaces/course";
import CourseItem from "./course-item";
import type Lesson from "../../../../../src/utils/interfaces/lesson";
import FloatingBottomNavigation from "../../../../components/buttons/FloatingBottomNavigation";
import PermissionGuard from "../../../../components/guards/PermissionGuard";
import RoleRankGuard from "../../../../components/guards/RoleRankGuard";
import FadeWrapper from "../../../../../src/components/wrappers/FadeWrapper";
import type { CourseContentValues, UpdateCourseFormValues } from "./course-form.types";
import type Tag from "../../../../utils/interfaces/tag";
import type { LessonFormValues } from "./lesson-form.types";
import { cn } from "../../../../utils/cn";
import { monitorForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import type {
  BaseEventPayload,
  ElementDragType,
} from "@atlaskit/pragmatic-drag-and-drop/dist/types/internal-types";
import SortableCourseItem from "./sortable-course-item";
import EmptyStatePlaceholder from "../../../../components/UI/empty-state-placeholder";
import { BookOpen } from "lucide-react";

// Type definition pour les props du composant
type SidebarCoursesListProps = {
  courses: Course[];
  calendarMode?: boolean;
  calendarSelectedCourseId?: number;
  calendarAdding?: boolean;
  calendarOrphanIds?: number[];
  onAddCalendarCourse?: (courseId: number) => void;
  onSelectCalendarCourse?: (courseId: number) => void;
  /** Pourcentage fourni par l'API, jamais recalculé ici. */
  moduleProgress: number;
  selectedLesson: Lesson | undefined;
  /** Leçon dont le cours est ouvert dès le premier affichage. */
  restoredLessonId?: number;
  selectedAssignmentCourseId?: number;
  onSelectAssignment?: (courseId: number) => void;
  onAddAssignment?: (courseId: number) => void;
  onSelectLesson: (lesson: Lesson) => void;
  onDeleteCourse: (courseId: number) => Promise<void>;
  onEnableCourse: (courseId: number, visibility: boolean) => Promise<void>;
  onPublishCourse: (courseId: number) => Promise<void>;
  onUpdateCourse: (
    courseId: number,
    values: UpdateCourseFormValues,
  ) => Promise<boolean>;
  onAddCourseContent?: (
    courseId: number,
    values: CourseContentValues,
  ) => Promise<boolean>;
  parcoursTags?: Tag[];
  onCourseReorder?: (args: BaseEventPayload<ElementDragType>) => void;
  isReorderingCourses?: boolean;
  isReorderingActivities?: boolean;
  editCourseId?: number;
  editLessonId?: number;
  /** Cours dont la fenêtre de création de leçon s'ouvre au chargement. */
  createLessonCourseId?: number;
  openedCourseId?: number;
  lessonIdToScroll?: number;
  onLessonScrolled?: (lessonId: number) => void;
  onDeleteLesson: (lessonId: number) => Promise<void>;
  onCreateLesson: (
    courseId: number,
    data: LessonFormValues,
  ) => Promise<number | false>;
  onLessonCreated?: (lessonId: number) => void;
  onUpdateLesson: (
    lessonId: number,
    values: LessonFormValues,
  ) => Promise<boolean>;
  onLessonReorder?: (courseId: number, args: BaseEventPayload<ElementDragType>) => void;
  disableCourseCreationFloating?: boolean;
  children: React.ReactNode[];
};

const SidebarCoursesList = ({
  courses,
  calendarMode = false,
  calendarSelectedCourseId,
  calendarAdding = false,
  calendarOrphanIds = [],
  onAddCalendarCourse,
  onSelectCalendarCourse,
  moduleProgress,
  selectedLesson,
  restoredLessonId,
  selectedAssignmentCourseId,
  onSelectAssignment,
  onAddAssignment,
  onSelectLesson,
  onDeleteCourse,
  onEnableCourse,
  onPublishCourse,
  onUpdateCourse,
  onAddCourseContent,
  parcoursTags,
  onCourseReorder,
  isReorderingCourses = false,
  isReorderingActivities = false,
  editCourseId,
  editLessonId,
  createLessonCourseId,
  openedCourseId,
  lessonIdToScroll,
  onLessonScrolled,
  onDeleteLesson,
  onCreateLesson,
  onLessonCreated,
  onUpdateLesson,
  onLessonReorder,
  disableCourseCreationFloating = false,
  children,
}: PropsWithChildren<SidebarCoursesListProps>) => {
  const [openCourseId, setOpenCourseId] = useState<number | undefined>(() => {
    if (calendarMode) return undefined;
    const courseContainingSelectedLesson = courses.find((course) =>
      course.lessons.some((lesson) => lesson.id === selectedLesson?.id),
    );
    const courseContainingEditedLesson = courses.find((course) =>
      course.lessons.some((lesson) => lesson.id === editLessonId),
    );

    const courseContainingRestoredLesson = courses.find((course) =>
      course.lessons.some((lesson) => lesson.id === restoredLessonId),
    );

    return (
      courseContainingSelectedLesson?.id ??
      courseContainingEditedLesson?.id ??
      openedCourseId ??
      courseContainingRestoredLesson?.id
    );
  });
  const [reorderingLessonCourseId, setReorderingLessonCourseId] = useState<number | undefined>();

  useEffect(() => {
    if (!isReorderingCourses || !onCourseReorder) return;

    return monitorForElements({
      canMonitor: ({ source }) => source.data.type === "course",
      onDrop: onCourseReorder,
    });
  }, [isReorderingCourses, onCourseReorder]);

  useEffect(() => {
    if (calendarMode) {
      return;
    }
    const selectedCourse = courses.find((course) =>
      course.lessons.some((lesson) => lesson.id === selectedLesson?.id),
    ) ?? courses.find((course) => course.id === selectedAssignmentCourseId);
    const editedCourse = courses.find((course) =>
      course.lessons.some((lesson) => lesson.id === editLessonId),
    );
    const nextOpenCourseId =
      selectedCourse?.id ??
      editedCourse?.id ??
      openedCourseId;
    if (!nextOpenCourseId) return;

    // L'ouverture automatique doit aussi refermer le cours précédemment ouvert.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpenCourseId(nextOpenCourseId);
  }, [
    calendarMode,
    courses,
    editLessonId,
    openedCourseId,
    selectedAssignmentCourseId,
    selectedLesson,
  ]);

  // Style du cercle de progression, en pourcentage.
  const radialStyle = (percentage: number) => {
    return {
      "--value": percentage,
    } as CSSProperties;
  };

  const isEmpty = courses.length === 0;
  const canCreateCourse = !calendarMode && Boolean(children[0]);

  // Barre « Ajouter un cours » : la même que celle du bas de « Modifier le parcours », qui flotte au bas de l'écran
  // tant que le bas de la carte le dépasse. Pendant la saisie d'une activité texte, elle reste en fin de liste.
  // Sans cours, elle perd son habillage et suit l'état vide. Elle garde la même place dans l'arbre : la création du
  // premier cours ne doit pas la remonter, sous peine de perdre la fenêtre d'ajout de contenu qui suit.
  const actionsBar =
    canCreateCourse && !isReorderingCourses && reorderingLessonCourseId === undefined ? (
      <PermissionGuard action="update" object="course" demoLock={false}>
        {disableCourseCreationFloating ? (
          <div className="mt-3">{children[0]}</div>
        ) : (
          <FloatingBottomNavigation
            className={cn(
              "mt-3 md:py-3",
              isEmpty && "static max-w-xs border-transparent bg-transparent shadow-none backdrop-blur-none md:px-0",
            )}
            stuckWidthClassName="md:w-full"
            stuckBottomClassName="bottom-0"
            startActionsClassName="min-w-0 flex-1"
            startActions={children[0]}
          />
        )}
      </PermissionGuard>
    ) : null;

  return (
    // La colonne défile avec la page : ni hauteur plafonnée ni défilement propre. Elle s'étire au moins jusqu'au bas du contenu de droite.
    <div data-chatbot-target="module-sidebar" className={cn("flex flex-1 flex-col border border-base-300 bg-base-200 rounded-lg p-2 sm:p-3 lg:p-5 select-none shadow-sm", isEmpty && "justify-center")}>
      <div className={cn(!isEmpty && "flex-1")}>
      {/* En-tête avec le titre et l'indicateur de progression */}
      <RoleRankGuard ranks={[3]}>
        {courses.length > 0 ? (
          <div className="flex flex-col items-center gap-2 mb-3 sm:flex-row sm:justify-between sm:mb-4 lg:mb-5">
            <h2 className="hidden text-xl font-bold w-28 text-primary sm:block">
              Progression
            </h2>

            <FadeWrapper>
              <span
                className="radial-progress self-end text-primary"
                style={radialStyle(moduleProgress)}
              >
                <p className="text-base-content font-bold text-sm">
                  {moduleProgress}%
                </p>
                <span
                  className="absolute radial-progress text-primary/20"
                  style={radialStyle(100)}
                />
              </span>
            </FadeWrapper>
          </div>
        ) : null}
      </RoleRankGuard>
      {calendarMode && calendarAdding && (
        <output role="status" className="block mb-5 rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm font-medium text-base-content">
          Cliquez sur un cours disponible ci-dessous pour l’ajouter au calendrier.
          Les cours grisés sont déjà planifiés.
        </output>
      )}
      {/* Liste des cours */}
      <div className="flex flex-col items-center gap-5">
        {courses.length > 0 ? (
          courses.map((course) => (
            <SortableCourseItem
              key={course.id}
              courseId={course.id}
              courseTitle={course.title}
              enabled={isReorderingCourses}
            >
            <div className={cn("relative w-full rounded-lg transition-opacity", {
              "ring-2 ring-primary ring-offset-4 ring-offset-base-200": calendarMode && calendarSelectedCourseId === course.id,
              "opacity-30": calendarMode && calendarAdding && !calendarOrphanIds.includes(course.id),
              "opacity-50": reorderingLessonCourseId !== undefined && reorderingLessonCourseId !== course.id,
            })}>
            <div
              inert={(calendarMode && calendarAdding) || isReorderingCourses || (reorderingLessonCourseId !== undefined && reorderingLessonCourseId !== course.id)}
              className={cn((calendarMode && calendarAdding) || isReorderingCourses || (reorderingLessonCourseId !== undefined && reorderingLessonCourseId !== course.id) ? "pointer-events-none" : undefined)}
            >
            <CourseItem
              calendarMode={calendarMode}
              disabled={isReorderingActivities}
              course={course}
              selectedLesson={selectedLesson}
              assignmentSelected={selectedAssignmentCourseId === course.id}
              onSelectAssignment={() => onSelectAssignment?.(course.id)}
              onAddAssignment={
                onAddAssignment ? () => onAddAssignment(course.id) : undefined
              }
              onSelectLesson={onSelectLesson}
              onDeleteCourse={onDeleteCourse}
              onEnableCourse={onEnableCourse}
              onPublishCourse={onPublishCourse}
              onUpdateCourse={onUpdateCourse}
              onAddCourseContent={onAddCourseContent}
              parcoursTags={parcoursTags}
              openEditOnMount={!calendarMode && course.id === editCourseId}
              editLessonId={calendarMode ? undefined : editLessonId}
              openCreateLessonOnMount={!calendarMode && course.id === createLessonCourseId}
              isOpen={!calendarAdding && !isReorderingCourses && course.id === openCourseId}
              isReorderingLessons={reorderingLessonCourseId === course.id}
              onToggleLessonReordering={() => setReorderingLessonCourseId((current) => current === course.id ? undefined : course.id)}
              hideCreateLessonButton={isReorderingCourses}
              lessonIdToScroll={lessonIdToScroll}
              onLessonScrolled={onLessonScrolled}
              onToggle={() => {
                if (calendarMode && calendarAdding) return;
                if (reorderingLessonCourseId === course.id) return;
                if (calendarMode) onSelectCalendarCourse?.(course.id);
                setOpenCourseId((currentId) =>
                  currentId === course.id ? undefined : course.id,
                );
              }}
              onOpen={() => setOpenCourseId(course.id)}
              onDeleteLesson={onDeleteLesson}
              onCreateLesson={onCreateLesson}
              onLessonCreated={onLessonCreated}
              onUpdateLesson={onUpdateLesson}
              onLessonReorder={onLessonReorder}
              children={children[1]}
            />
            </div>
            {calendarMode && calendarAdding && calendarOrphanIds.includes(course.id) && (
              <button type="button" className="absolute inset-0 z-20 cursor-pointer rounded-lg ring-2 ring-primary/30 hover:ring-primary focus-visible:ring-primary"
                aria-label={`Ajouter ${course.title} au calendrier`} onClick={() => onAddCalendarCourse?.(course.id)} />
            )}
            </div>
            </SortableCourseItem>
          ))
        ) : (
          <EmptyStatePlaceholder
            title="Aucun cours disponible"
            description={canCreateCourse ? "Ajoutez un premier cours à ce module." : "Les cours de ce module apparaîtront ici."}
            icon={BookOpen}
            withBorder={false}
            compact
          />
        )}
      </div>
        {/* Pendant la saisie d'une activité texte, la barre suit la liste au lieu de rester épinglée. */}
        {disableCourseCreationFloating ? actionsBar : null}
      </div>
      {disableCourseCreationFloating ? null : actionsBar}
    </div>
  );
};

export default SidebarCoursesList;
