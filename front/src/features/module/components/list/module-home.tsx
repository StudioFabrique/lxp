import { useContext, useMemo, useState } from "react";
import {
  BookMarked,
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  Pencil,
  Plus,
  SquareArrowRightEnter,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Link } from "react-router";

import defaultModuleImage from "../../../../assets/images/module-default-thumb.png";
import EmptyStatePlaceholder from "../../../../components/UI/empty-state-placeholder";
import HierarchicalListCard from "../../../../components/UI/hierarchical-list-card/HierarchicalListCard";
import { HierarchicalListItemActions } from "../../../../components/UI/hierarchical-list-card/HierarchicalListRow";
import InvisibleIndicator from "../../../../components/UI/invisible-indicator";
import PermissionGuard from "../../../../components/guards/PermissionGuard";
import PageWrapper from "../../../../components/wrappers/PageWrapper";
import TablePagination from "../../../../components/table/TablePagination";
import MultiCriteriaSearch from "../../../../components/UI/multi-criteria-search";
import ParcoursFilterBadges from "../../../../components/UI/parcours-filter-badges";
import useEagerLoadingList from "../../../../hooks/useEagerLoadingList";
import { AuthContext } from "../../../../store/AuthProvider";
import { isTeacherUser } from "../../../../utils/helpers/user-role";
import { normalizeImageSource } from "../../../../utils/images/image-source";
import { normalizeSearchText } from "../../../../utils/helpers/normalize-search-text";
import type { ModuleListItem } from "../../api/module.api";
import ModuleHeader from "./module-header";
import { formatNumber } from "../../../../utils/helpers/format-number";

type ModuleHomeListProps = {
  modulesList: ModuleListItem[];
  onDeleteModule: (module: ModuleListItem) => void;
  onDeleteCourse: (
    course: ModuleListItem["courses"][number] & { moduleTitle: string },
  ) => void;
  onPublishCourse: (courseId: number) => void;
  onToggleCourseVisibility: (courseId: number, visibility: boolean) => void;
};

const ModuleHomeList = ({
  modulesList,
  onDeleteModule,
  onDeleteCourse,
  onPublishCourse,
  onToggleCourseVisibility,
}: ModuleHomeListProps) => {
  const { user } = useContext(AuthContext);
  const isTeacher = isTeacherUser(user);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedParcours, setSelectedParcours] = useState<string | null>(null);
  const parcours = useMemo(
    () => modulesList.map((module) => module.parcours),
    [modulesList],
  );
  const filteredModules = useMemo(() => {
    const normalizedQuery = normalizeSearchText(searchQuery);

    return modulesList.filter((module) => {
      const matchesParcours =
        selectedParcours === null || module.parcours === selectedParcours;
      const matchesSearch =
        !normalizedQuery ||
        [module.title, module.parcours, module.formation].some((value) =>
          normalizeSearchText(value).includes(normalizedQuery),
        );

      return matchesParcours && matchesSearch;
    });
  }, [modulesList, searchQuery, selectedParcours]);
  const { list, limit, page, totalPages, setLimit, setPage } =
    useEagerLoadingList(filteredModules, "title", 25, "id", "sidebar-modules");

  return (
    <PageWrapper as="main">
      <ModuleHeader />

      <ParcoursFilterBadges
        parcours={parcours}
        selectedParcours={selectedParcours}
        onSelect={(value) => {
          setSelectedParcours(value);
          setPage(1);
        }}
      />

      {modulesList.length > 0 ? (
        <MultiCriteriaSearch
          value={searchQuery}
          onChange={(value) => {
            setSearchQuery(value);
            setPage(1);
          }}
          criteria={["titre du module", "parcours", "formation"]}
          placeholder="Rechercher un module..."
        />
      ) : null}

      {list && list.length > 0 ? (
        <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 xl:grid-cols-3">
          {(list as ModuleListItem[]).map((module) => (
            <HierarchicalListCard
              key={module.id}
              label="Module"
              title={module.title}
              truncateTitle
              headerBackgroundImage={
                normalizeImageSource(module.thumb) ?? defaultModuleImage
              }
              description={
                <div className="flex flex-wrap gap-x-2 gap-y-1">
                  <span>{module.parcours}</span>
                </div>
              }
              action={
                <div className="flex items-center gap-1">
                  <PermissionGuard action="read" object="module">
                    <Link
                      className="btn btn-square btn-sm border-0 bg-base-100/90 text-base-content shadow-sm tooltip tooltip-left transition hover:scale-110 hover:bg-primary hover:text-primary-content"
                      data-tip="Accéder au module"
                      to={`/admin/parcours/module/${module.id}`}
                      aria-label={`Accéder au module ${module.title}`}
                    >
                      <SquareArrowRightEnter className="size-[1.2em]" />
                    </Link>
                  </PermissionGuard>
                  <PermissionGuard action="update" object="module">
                    <Link
                      className="btn btn-square btn-sm border-0 bg-base-100/90 text-base-content shadow-sm tooltip tooltip-left transition hover:scale-110 hover:bg-primary hover:text-primary-content"
                      data-tip="Modifier le module"
                      to={`/admin/parcours/edit/${module.parcoursId}?step=4&moduleId=${module.id}`}
                      aria-label={`Modifier le module ${module.title}`}
                    >
                      <Pencil className="size-[1.2em]" />
                    </Link>
                  </PermissionGuard>
                  <PermissionGuard action="delete" object="module">
                    <button
                      type="button"
                      className="btn btn-square btn-sm border-0 bg-base-100/90 text-error shadow-sm tooltip tooltip-left transition hover:scale-110 hover:bg-error hover:text-error-content"
                      data-tip="Supprimer le module"
                      aria-label={`Supprimer le module ${module.title}`}
                      onClick={() => onDeleteModule(module)}
                    >
                      <Trash2 className="size-[1.2em]" />
                    </button>
                  </PermissionGuard>
                </div>
              }
              items={module.courses.map((course) => ({
                id: course.id,
                title: course.title,
                titleAccessory: !course.visibility ? (
                  <InvisibleIndicator />
                ) : null,
                description: `Cours ${course.order + 1}`,
                subDescription: course.isPublished ? (
                  <span className="text-success">Publié</span>
                ) : (
                  <span className="text-info">Non publié</span>
                ),
                icon: <BookMarked strokeWidth="1.5" />,
                to: `/admin/parcours/module/${module.id}`,
                state: course.firstLessonId
                  ? { lessonId: course.firstLessonId }
                  : undefined,
                action: (dismissOverflow, menuControl) => (
                  <HierarchicalListItemActions
                    title={course.title}
                    menuControl={menuControl}
                    actions={[
                      ...(!course.isPublished
                        ? [
                            {
                              label: "Publier le cours",
                              icon: <UploadCloud />,
                              onSelect: () => onPublishCourse(course.id),
                              permission: {
                                action: "update",
                                object: "course",
                              },
                            },
                          ]
                        : []),
                      {
                        label: course.visibility
                          ? "Rendre le cours invisible"
                          : "Rendre le cours visible",
                        icon: course.visibility ? <EyeOff /> : <Eye />,
                        onSelect: () =>
                          onToggleCourseVisibility(
                            course.id,
                            !course.visibility,
                          ),
                        permission: { action: "update", object: "course" },
                      },
                      {
                        label: "Accéder au cours",
                        icon: <SquareArrowRightEnter />,
                        to: `/admin/parcours/module/${module.id}`,
                        state: course.firstLessonId
                          ? { lessonId: course.firstLessonId }
                          : undefined,
                      },
                      {
                        label: "Modifier le cours",
                        icon: <Pencil />,
                        to: `/admin/parcours/module/${module.id}?editCourseId=${course.id}`,
                        permission: { action: "update", object: "course" },
                      },
                      {
                        label: "Supprimer le cours",
                        icon: <Trash2 />,
                        onSelect: () =>
                          onDeleteCourse({
                            ...course,
                            moduleTitle: module.title,
                          }),
                        destructive: true,
                        permission: { action: "delete", object: "course" },
                      },
                    ]}
                    dismissOverflow={dismissOverflow}
                  />
                ),
              }))}
              emptyState={
                <EmptyStatePlaceholder compact withBorder={false} icon={BookOpen} title="Aucun cours associé">
                  <PermissionGuard action="write" object="course">
                    <Link className="btn btn-primary btn-sm" to={`/admin/parcours/module/${module.id}?createCourse=true`}>
                      <Plus className="size-4" aria-hidden="true" />
                      Ajouter un cours
                    </Link>
                  </PermissionGuard>
                </EmptyStatePlaceholder>
              }
              moreItemsLabel={(count) => `Afficher plus de cours (${formatNumber(count)})`}
              overflowTitle={`Autres cours de ${module.title}`}
            />
          ))}
        </section>
      ) : (
        <EmptyStatePlaceholder
          icon={BookMarked}
          title={
            searchQuery || selectedParcours !== null
              ? "Aucun module ne correspond à votre recherche"
              : isTeacher
                ? "Aucun module affecté"
                : "Aucun module disponible"
          }
          description={
            searchQuery || selectedParcours !== null
              ? undefined
              : isTeacher
                ? "Les modules qui vous seront confiés apparaîtront ici."
                : "Ajoutez un module depuis l'étape « Modules » d'un parcours."
          }
        >
          {searchQuery || selectedParcours !== null || isTeacher ? null : (
            <PermissionGuard action="update" object="parcours">
              <Link className="btn btn-primary" to="/admin/parcours">
                <GraduationCap className="size-5" />
                Accéder aux parcours
              </Link>
            </PermissionGuard>
          )}
        </EmptyStatePlaceholder>
      )}

      {list && list.length > 0 ? (
        <TablePagination
          currentPage={page}
          maxPage={totalPages}
          itemsPerPage={limit}
          leftText={`Modules : ${formatNumber(filteredModules.length)}`}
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
    </PageWrapper>
  );
};

export default ModuleHomeList;
