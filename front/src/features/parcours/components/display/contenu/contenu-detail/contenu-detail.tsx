import { formatTitle } from "../../../../../../utils/helpers/text-helpers";
import BookIcon from "../../../../../../../src/components/UI/svg/book-icon";
import { FC, useCallback, useEffect, useState } from "react";
import Course from "../../../../../../../src/utils/interfaces/course";
import { Link, useLocation, useNavigate } from "react-router";
import {
  ArrowRight,
  ChevronRight,
  CloudOff,
  EyeOff,
  Import,
  Plus,
  UploadCloud,
  BookOpen,
} from "lucide-react";
import { cn } from "../../../../../../utils/cn";
import toast from "react-hot-toast";
import PermissionGuard from "../../../../../../components/guards/PermissionGuard";
import { parcoursApi } from "../../../../api/parcours.api";
import LoadingSkeleton from "../../../../../../components/loaders/LoadingSkeleton";
import CardProgress from "../card-progress";
import { formatNumber } from "../../../../../../utils/helpers/format-number";
import ErrorStatePlaceholder from "../../../../../../components/UI/error-state-placeholder";
import EmptyStatePlaceholder from "../../../../../../components/UI/empty-state-placeholder";

// Remplit la hauteur de la colonne des modules ; le reste est derrière « Afficher tout le contenu ».
const MAX_VISIBLE_COURSES = 5;

const ContenuDetail: FC<{
  canEdit?: boolean;
  isStudent?: boolean;
  parcoursId: number;
  moduleId: number;
}> = ({ canEdit, isStudent = false, parcoursId, moduleId }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const currentRoute = pathname.split("/").slice(1) ?? [];

  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  const handlePublish = async (
    e: React.MouseEvent<HTMLButtonElement>,
    course: Course,
  ) => {
    e.stopPropagation();

    try {
      const data = await parcoursApi.mutations.publishCourse(course.id);
      if (data.success) {
        toast.success(data.message);
        setCourses(
          courses.map((c) =>
            c.id === course.id
              ? { ...c, isPublished: true, visibility: true }
              : c,
          ),
        );
      }
    } catch {
      toast.error("Erreur lors de la publication");
    }
  };

  const loadCourses = useCallback(() => {
    setIsLoading(true);
    setIsError(false);
    parcoursApi.queries
      .getCoursesByModule(moduleId)
      .then((data) => {
        setCourses(data.response);
      })
      .catch(() => {
        setIsError(true);
        toast.error("Erreur lors du chargement des cours");
      })
      .finally(() => setIsLoading(false));
  }, [moduleId]);

  useEffect(() => {
    // Le chargement est relancé lorsque le module change.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCourses();
  }, [loadCourses]);

  const contentsList =
    !isLoading && courses.length > 0 ? (
      courses.slice(0, MAX_VISIBLE_COURSES).map((course, i) => (
        <div
          onClick={() =>
            navigate(`/${currentRoute[0]}/parcours/module/${moduleId}`, {
              state: {
                lessonId:
                  (isStudent
                    ? course.lessons.find(
                        (lesson) =>
                          !lesson.lessonsRead?.some((read) => read.finishedAt),
                      )?.id
                    : undefined) ?? course.lessons[0]?.id ?? null,
              },
            })
          }
          key={course?.id}
          className="group relative flex justify-between items-center bg-base-100 hover:bg-base-300 text-base-content p-4 rounded-lg cursor-pointer transition-colors shadow-sm"
        >
          <span className="w-12 h-12 shrink-0 text-primary">
            <BookIcon />
          </span>
          <div className="flex flex-col truncate w-full px-4">
            <span className="truncate text-sm opacity-70">{`Cours ${i + 1}`}</span>
            <span className="text-base-content font-bold truncate">
              {formatTitle(course.title)}
            </span>
          </div>

          <PermissionGuard action="update" object="course">
            <div className="flex gap-2">
              {!course.isPublished && (
                <button
                  onClick={(e) => handlePublish(e, course)}
                  className={cn("btn btn-ghost btn-sm tooltip ")}
                  data-tip="Publier le cours"
                >
                  <UploadCloud className="w-6 h-6" />
                </button>
              )}
            </div>
          </PermissionGuard>

          {/* La ligne mène au cours : un chevron glisse en place au survol. */}
          <ChevronRight
            className="size-5 shrink-0 -translate-x-2 text-primary opacity-0 transition-all duration-200 ease-out group-hover:translate-x-0 group-hover:opacity-100 motion-reduce:transition-none"
            aria-hidden="true"
          />

          {!course.isPublished || !course.visibility ? (
            <div
              className={cn(
                "badge absolute -top-3 -left-2 tooltip tooltip-right z-11",
                { "badge-info": !course.isPublished || !course.visibility },
                { "badge-warning": !course.visibility && course.isPublished },
              )}
              data-tip={`Ce cours ${
                !course.isPublished ? "n'est pas publié" : "est invisible"
              }`}
            >
              {!course.isPublished ? (
                <CloudOff className="w-4 h-4" />
              ) : (
                <EyeOff className="w-4 h-4" />
              )}
            </div>
          ) : null}
          {isStudent && (
            <CardProgress
              progress={course.stats?.progress}
              label={`Progression du cours ${formatTitle(course.title)}`}
            />
          )}
        </div>
      ))
    ) : isLoading ? (
      <LoadingSkeleton variant="rows" label="Chargement des cours du module" />
    ) : isError ? (
      <ErrorStatePlaceholder
        title="Les cours du module n'ont pas pu être chargés"
        onRetry={loadCourses}
        withBorder={false}
        compact
      />
    ) : (
      <EmptyStatePlaceholder compact withBorder={false} icon={BookOpen} title="Aucun cours disponible" />
    );

  return (
    <div className="flex flex-1 flex-col gap-y-4 mt-5">
      <span className="flex justify-between gap-4">
        <h2 className="text-xl font-bold text-primary select-none">
          Contenu du module ({formatNumber(courses.length)})
        </h2>
        {canEdit && (
          <PermissionGuard action="write" object="course">
            <div className="flex flex-wrap justify-end gap-2">
              <Link
                to={`/admin/parcours/module/${moduleId}?createCourse=true`}
                className="btn btn-primary btn-sm"
              >
                <Plus size={20} />
                Créer un cours
              </Link>
              <Link
                to="/admin/course/import"
                state={{ parcoursId, moduleId }}
                className="btn btn-primary btn-sm text-base-100"
              >
                <Import size={20} />
                Importer
              </Link>
            </div>
          </PermissionGuard>
        )}
      </span>
      {/* La zone de liste absorbe la hauteur libre : le bouton reste en bas et l'état vide se centre. */}
      <div
        className={cn(
          "flex flex-1 flex-col gap-y-3",
          (isLoading || courses.length === 0) && "justify-center",
        )}
      >
        {contentsList}
      </div>
      {!isLoading && courses.length > 0 ? (
        <Link
          to={`/${currentRoute[0]}/parcours/module/${moduleId}`}
          className="btn btn-sm btn-outline btn-primary mt-auto self-end"
        >
          Afficher tout le contenu
          <ArrowRight className="h-4 w-4" />
        </Link>
      ) : null}
    </div>
  );
};

export default ContenuDetail;
