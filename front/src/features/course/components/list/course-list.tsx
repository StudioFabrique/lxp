import { formatTitle } from "../../../../utils/helpers/text-helpers";
import { useMemo, useState } from "react";
import {
  BookOpen,
  CloudOff,
  Eye,
  EyeOff,
  LoaderCircle,
  Pencil,
  Plus,
  SquareArrowRightEnter,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Link } from "react-router";
import toast from "react-hot-toast";

import EmptyStatePlaceholder from "../../../../components/UI/empty-state-placeholder";
import HierarchicalListCard from "../../../../components/UI/hierarchical-list-card/HierarchicalListCard";
import { HierarchicalListItemActions } from "../../../../components/UI/hierarchical-list-card/HierarchicalListRow";
import InvisibleIndicator from "../../../../components/UI/invisible-indicator";
import Modal from "../../../../components/UI/modal/modal";
import MultiCriteriaSearch from "../../../../components/UI/multi-criteria-search";
import ParcoursFilterBadges from "../../../../components/UI/parcours-filter-badges";
import PermissionGuard from "../../../../components/guards/PermissionGuard";
import PageWrapper from "../../../../components/wrappers/PageWrapper";
import TablePagination from "../../../../components/table/TablePagination";
import useEagerLoadingList from "../../../../hooks/useEagerLoadingList";
import { getApiErrorMessage } from "../../../../utils/helpers/api-error-message";
import { normalizeSearchText } from "../../../../utils/helpers/normalize-search-text";
import { courseApi } from "../../api/course.api";
import useDeleteCourse from "../../hooks/useDeleteCourse";
import CourseHeader from "./course-header";
import type CustomCourse from "./interfaces/custom-course";
import { formatNumber } from "../../../../utils/helpers/format-number";
import ModalSubject from "../../../../components/UI/modal/modal-subject";
import DeletionImpactList from "../../../../components/UI/modal/DeletionImpactList";

type CourseListProps = {
  coursesList: CustomCourse[];
  onRefreshCourses: () => void | Promise<void>;
};

function visibilityIcon(
  isPending: boolean,
  isVisible: boolean | null,
  iconClassName: string | undefined,
  spinnerClassName: string,
) {
  if (isPending) {
    return <LoaderCircle className={spinnerClassName} />;
  }
  return isVisible ? (
    <EyeOff className={iconClassName} />
  ) : (
    <Eye className={iconClassName} />
  );
}

export default function CourseList({
  coursesList,
  onRefreshCourses,
}: Readonly<CourseListProps>) {
  const [lessonToDelete, setLessonToDelete] = useState<{
    id: number;
    title: string;
    courseTitle: string;
  } | null>(null);
  const [isDeletingLesson, setIsDeletingLesson] = useState(false);
  const [pendingCourseAction, setPendingCourseAction] = useState<{
    courseId: number;
    type: "publish" | "visibility";
  } | null>(null);
  const [pendingLessonVisibilityId, setPendingLessonVisibilityId] = useState<
    number | null
  >(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedParcours, setSelectedParcours] = useState<string | null>(null);
  const parcours = useMemo(
    () => coursesList.map((course) => course.parcours),
    [coursesList],
  );
  const filteredCourses = useMemo(() => {
    const normalizedQuery = normalizeSearchText(searchQuery);

    return coursesList.filter((course) => {
      const matchesParcours =
        selectedParcours === null || course.parcours === selectedParcours;
      const matchesSearch =
        !normalizedQuery ||
        [course.title, course.module, course.parcours, course.author].some(
          (value) => normalizeSearchText(value).includes(normalizedQuery),
        );

      return matchesParcours && matchesSearch;
    });
  }, [coursesList, searchQuery, selectedParcours]);
  const sortedCourses = useMemo(
    () =>
      [...filteredCourses].sort((firstCourse, secondCourse) =>
        firstCourse.title.localeCompare(secondCourse.title, "fr", {
          numeric: true,
          sensitivity: "base",
        }),
      ),
    [filteredCourses],
  );
  const { list, limit, page, totalPages, setLimit, setPage } =
    useEagerLoadingList(sortedCourses, "title", 25, "id", "sidebar-courses");
  const { showModal, handleShowModal, handleCloseModal, handleDeleteCourse } =
    useDeleteCourse<CustomCourse>(onRefreshCourses);
  const handleDeleteLesson = async () => {
    if (!lessonToDelete) return;

    setIsDeletingLesson(true);
    try {
      const data = await courseApi.mutations.deleteLesson(lessonToDelete.id);
      toast.success(data.message);
      setLessonToDelete(null);
      onRefreshCourses();
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "La leçon n'a pas pu être supprimée."),
      );
    } finally {
      setIsDeletingLesson(false);
    }
  };

  const handlePublishCourse = async (course: CustomCourse) => {
    setPendingCourseAction({ courseId: course.id, type: "publish" });
    try {
      const data = await courseApi.mutations.publish(course.id);
      if (data.success) {
        toast.success(data.message);
        await onRefreshCourses();
      }
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Le cours n'a pas pu être publié."),
      );
    } finally {
      setPendingCourseAction(null);
    }
  };

  const handleToggleCourseVisibility = async (course: CustomCourse) => {
    const visibility = !course.visibility;
    setPendingCourseAction({ courseId: course.id, type: "visibility" });
    try {
      const data = await courseApi.mutations.setVisibility(
        course.id,
        visibility,
      );
      if (data.success) {
        toast.success(data.message);
        await onRefreshCourses();
      }
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "La visibilité du cours n'a pas pu être modifiée.",
        ),
      );
    } finally {
      setPendingCourseAction(null);
    }
  };

  const handleToggleLessonVisibility = async (
    lesson: CustomCourse["lessons"][number],
  ) => {
    setPendingLessonVisibilityId(lesson.id);
    try {
      await courseApi.mutations.setLessonVisibility(
        lesson.id,
        !lesson.visibility,
      );
      toast.success(
        lesson.visibility
          ? "La leçon est maintenant invisible."
          : "La leçon est maintenant visible.",
      );
      await onRefreshCourses();
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "La visibilité de la leçon n'a pas pu être modifiée.",
        ),
      );
    } finally {
      setPendingLessonVisibilityId(null);
    }
  };

  return (
    <PageWrapper as="main">
      <CourseHeader />

      <ParcoursFilterBadges
        parcours={parcours}
        selectedParcours={selectedParcours}
        onSelect={(value) => {
          setSelectedParcours(value);
          setPage(1);
        }}
      />

      {coursesList.length > 0 ? (
        <MultiCriteriaSearch
          value={searchQuery}
          onChange={(value) => {
            setSearchQuery(value);
            setPage(1);
          }}
          criteria={["titre du cours", "module", "parcours", "auteur"]}
          placeholder="Rechercher un cours..."
        />
      ) : null}

      <div data-fill-page>
        {list && list.length > 0 ? (
          <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 xl:grid-cols-3">
            {(list as CustomCourse[]).map((course) => (
              <HierarchicalListCard
                key={course.id}
                label="Cours"
                labelAccessory={
                  <div className="flex flex-wrap items-center gap-1">
                    {!course.isPublished && (
                      <span className="badge badge-info badge-sm gap-1">
                        <CloudOff className="size-3" aria-hidden="true" />
                        Non publié
                      </span>
                    )}
                    {!course.visibility ? <InvisibleIndicator /> : null}
                  </div>
                }
                title={course.title}
                description={
                  <div className="flex flex-wrap gap-x-2 gap-y-1">
                    <span>{course.module}</span>
                  </div>
                }
                action={
                  // Mobile : les icônes d'action s'empilent à droite du titre au lieu de le serrer.
                  <div className="flex flex-col items-center gap-1 md:flex-row">
                    <PermissionGuard action="read" object="course">
                      <Link
                        className="btn btn-square btn-sm btn-ghost tooltip tooltip-left"
                        data-tip="Accéder au cours"
                        to={`/admin/parcours/module/${course.moduleId}`}
                        state={{ lessonId: course.lessons[0]?.id }}
                        aria-label={`Accéder au cours ${course.title}`}
                      >
                        <SquareArrowRightEnter className="size-[1.2em]" />
                      </Link>
                    </PermissionGuard>
                    <PermissionGuard action="update" object="course">
                      {!course.isPublished ? (
                        <button
                          type="button"
                          className="btn btn-square btn-sm btn-ghost text-primary tooltip tooltip-left"
                          data-tip="Publier le cours"
                          aria-label={`Publier le cours ${course.title}`}
                          disabled={pendingCourseAction?.courseId === course.id}
                          onClick={() => handlePublishCourse(course)}
                        >
                          {pendingCourseAction?.courseId === course.id &&
                          pendingCourseAction.type === "publish" ? (
                            <LoaderCircle className="size-[1.2em] animate-spin" />
                          ) : (
                            <UploadCloud className="size-[1.2em]" />
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-square btn-sm btn-ghost tooltip tooltip-left"
                          data-tip={
                            course.visibility
                              ? "Rendre invisible"
                              : "Rendre visible"
                          }
                          aria-label={`${
                            course.visibility
                              ? "Rendre invisible"
                              : "Rendre visible"
                          } le cours ${course.title}`}
                          disabled={pendingCourseAction?.courseId === course.id}
                          onClick={() => handleToggleCourseVisibility(course)}
                        >
                          {visibilityIcon(
                            pendingCourseAction?.courseId === course.id &&
                              pendingCourseAction.type === "visibility",
                            course.visibility,
                            "size-[1.2em]",
                            "size-[1.2em] animate-spin",
                          )}
                        </button>
                      )}
                    </PermissionGuard>
                    <PermissionGuard action="update" object="course">
                      <Link
                        className="btn btn-square btn-sm btn-ghost tooltip tooltip-left"
                        data-tip="Modifier le cours"
                        to={`/admin/parcours/module/${course.moduleId}?editCourseId=${course.id}`}
                        aria-label={`Modifier le cours ${course.title}`}
                      >
                        <Pencil className="size-[1.2em]" />
                      </Link>
                    </PermissionGuard>
                    <PermissionGuard action="delete" object="course">
                      <button
                        type="button"
                        className="btn btn-square btn-sm btn-ghost text-error tooltip tooltip-left"
                        data-tip="Supprimer le cours"
                        aria-label={`Supprimer le cours ${course.title}`}
                        onClick={() => handleShowModal(course)}
                      >
                        <Trash2 className="size-[1.2em]" />
                      </button>
                    </PermissionGuard>
                  </div>
                }
                items={course.lessons.map((lesson) => ({
                  id: lesson.id,
                  title: lesson.title,
                  description: `Leçon ${lesson.order + 1}`,
                  titleAccessory: !lesson.visibility ? (
                    <InvisibleIndicator label="Leçon invisible" />
                  ) : null,
                  icon: <BookOpen strokeWidth="1.5" />,
                  to: `/admin/parcours/module/${course.moduleId}`,
                  state: { lessonId: lesson.id },
                  action: (dismissOverflow, menuControl) => (
                    <HierarchicalListItemActions
                      title={lesson.title}
                      menuControl={menuControl}
                      actions={[
                        {
                          label: "Accéder à la leçon",
                          icon: <SquareArrowRightEnter />,
                          to: `/admin/parcours/module/${course.moduleId}`,
                          state: { lessonId: lesson.id },
                        },
                        {
                          label: lesson.visibility
                            ? "Rendre invisible"
                            : "Rendre visible",
                          icon: visibilityIcon(
                            pendingLessonVisibilityId === lesson.id,
                            lesson.visibility,
                            undefined,
                            "size-5 animate-spin",
                          ),
                          onSelect: () => {
                            if (pendingLessonVisibilityId !== lesson.id) {
                              void handleToggleLessonVisibility(lesson);
                            }
                          },
                          permission: { action: "update", object: "lesson" },
                        },
                        {
                          label: "Modifier la leçon",
                          icon: <Pencil />,
                          to: `/admin/parcours/module/${course.moduleId}?editLessonId=${lesson.id}`,
                          state: { lessonId: lesson.id },
                          permission: { action: "update", object: "lesson" },
                        },
                        {
                          label: "Supprimer la leçon",
                          icon: <Trash2 />,
                          onSelect: () =>
                            setLessonToDelete({
                              id: lesson.id,
                              title: lesson.title,
                              courseTitle: course.title,
                            }),
                          destructive: true,
                          permission: { action: "delete", object: "lesson" },
                        },
                      ]}
                      dismissOverflow={dismissOverflow}
                    />
                  ),
                }))}
                emptyState={
                  <EmptyStatePlaceholder compact withBorder={false} icon={BookOpen} title="Aucune leçon associée">
                    <PermissionGuard action="write" object="lesson">
                      <Link
                        className="btn btn-primary btn-sm"
                        to={`/admin/parcours/module/${course.moduleId}?createLessonCourseId=${course.id}`}
                      >
                        <Plus className="size-4" aria-hidden="true" />
                        Ajouter une leçon
                      </Link>
                    </PermissionGuard>
                  </EmptyStatePlaceholder>
                }
                moreItemsLabel={(count) => `Afficher plus de leçons (${formatNumber(count)})`}
                overflowTitle={`Autres leçons de ${course.title}`}
              />
            ))}
          </section>
        ) : (
          <EmptyStatePlaceholder
            icon={BookOpen}
            title={
              searchQuery || selectedParcours !== null
                ? "Aucun cours ne correspond à votre recherche"
                : "Aucun cours disponible"
            }
            description={
              searchQuery || selectedParcours !== null
                ? undefined
                : "Ajoutez un cours depuis la page d'un module."
            }
          />
        )}
      </div>

      {list && list.length > 0 ? (
        <TablePagination
          currentPage={page}
          maxPage={totalPages}
          itemsPerPage={limit}
          leftText={`Cours : ${formatNumber(filteredCourses.length)}`}
          onSetCurrentPage={setPage}
          onSetItemsPerPage={(itemsPerPage) => {
            setLimit(itemsPerPage);
            setPage(1);
          }}
          onSetPreviousPage={() =>
            setPage((current) => Math.max(current - 1, 1))
          }
          onSetNextPage={() =>
            setPage((current) => Math.min(current + 1, totalPages))
          }
        />
      ) : null}

      {showModal ? (
        <Modal
          title={`Supprimer le cours « ${formatTitle(showModal.title)} »`}
          onLeftClick={handleCloseModal}
          onRightClick={handleDeleteCourse}
          leftLabel="Annuler"
          rightLabel="Confirmer"
        >
          <p className="py-4">
            Le cours sera définitivement supprimé, ainsi que :
          </p>
          <DeletionImpactList type="course" id={showModal.id!} />
        </Modal>
      ) : null}

      {lessonToDelete ? (
        <Modal
          title={`Supprimer la leçon « ${formatTitle(lessonToDelete.title)} »`}
          onLeftClick={() => setLessonToDelete(null)}
          onRightClick={handleDeleteLesson}
          leftLabel="Annuler"
          rightLabel="Confirmer"
          isSubmitting={isDeletingLesson}
        >
          <p className="py-4">
            La leçon du cours «&nbsp;<ModalSubject>{lessonToDelete.courseTitle}</ModalSubject>&nbsp;» sera
            définitivement supprimée, ainsi que :
          </p>
          <DeletionImpactList type="lesson" id={lessonToDelete.id!} />
        </Modal>
      ) : null}
    </PageWrapper>
  );
}
