import { formatTitle } from "../../../../../utils/helpers/text-helpers";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { editableTitleSchema } from "../../../../../components/UI/editable-title.schema";
import Header from "../../../../../components/headers/Header";
import FileUpload from "../../../../../components/UI/file-upload/FileUpload";
import PreviewActivitiesFromImport from "./preview-activities-from-import";
import { Eye, BookOpen, PenLine, Check, FilePlus2 } from "lucide-react";
import QuestionMarkTooltip from "../../../../../components/UI/question-mark-tooltip/question-mark-tooltip";
import SelectableCard from "../../../../../components/UI/selectable-card";
import { CourseImport } from "../../../hooks/useImportCourses";
import { ActivityImport } from "../../../../../utils/interfaces/import-types";
import CourseArborescence from "./course-arborescence";
import { formatNumber } from "../../../../../utils/helpers/format-number";

type Props = {
  importedCourses?: CourseImport[];
  error?: string;
  isLoading?: boolean;
  tooltipErrorTip?: string;
  onImportMbz: (file: File) => void;
  onConfirmZipImport: () => void;
  onRemoveCourse?: (courseTitle: string) => void;
  onToggleLessonSelection: (courseId: number, lessonId: number) => void;
  onUpdateCourseTitle: (courseId: number, newTitle: string) => void;
  onUpdateLessonTitle: (
    courseId: number,
    lessonId: number,
    newTitle: string,
  ) => void;
  onUpdateActivityTitle: (
    courseId: number,
    lessonId: number,
    activityId: number,
    newTitle: string,
  ) => void;
  onRemoveActivity: (
    courseId: number,
    lessonId: number,
    activityId: number,
  ) => void;
};

const CoursesPreview = ({
  importedCourses,
  error,
  isLoading,
  tooltipErrorTip,
  onImportMbz,
  onConfirmZipImport,
  onRemoveCourse,
  onToggleLessonSelection,
  onUpdateCourseTitle,
  onUpdateLessonTitle,
  onUpdateActivityTitle,
  onRemoveActivity,
}: Props) => {
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [selectedActivity, setSelectedActivity] =
    useState<ActivityImport | null>(null);

  const [isEditingCourseTitle, setIsEditingCourseTitle] = useState(false);
  const titleForm = useForm({
    resolver: zodResolver(editableTitleSchema),
    defaultValues: { title: "" },
  });
  const titleError = titleForm.formState.errors.title;
  const selectedCourse =
    importedCourses?.find((course) => course.id === selectedCourseId) ??
    importedCourses?.[0] ??
    null;

  let headerDescription = "Sélectionner le contenu pédagogique à importer";
  if (error) {
    headerDescription = error;
  } else if (importedCourses) {
    const plural = importedCourses.length > 1;
    const prefix = plural ? `${importedCourses.length} c` : "C";
    const suffix = plural ? "s" : "";
    headerDescription = `${prefix}ours prêt${suffix} à être importé${suffix}`;
  }

  const handlePreviewCourse = (course: CourseImport) => {
    setSelectedCourseId(course.id);
    setSelectedActivity(null);
    titleForm.reset({ title: course.title });
    setIsEditingCourseTitle(false);
  };

  const handleSaveCourseTitle = titleForm.handleSubmit(({ title }) => {
    if (!selectedCourse) return;
    onUpdateCourseTitle(selectedCourse.id, title);
    setIsEditingCourseTitle(false);
  });

  return (
    <div className="flex flex-col gap-6 ml-5">
      <Header
        title="Première étape"
        description="Importer le fichier d'import de cours en .mbz"
        disabled
        isSubHeader
      />
      <div data-course-import-tour="preview-actions">
        <Header
          title="Seconde étape"
          isSubHeader
          description={headerDescription}
          hasError={Boolean(error)}
        >
          <div className="flex items-center gap-3">
          <FileUpload
            compact
            preserveButtonLabel
            buttonLabel="Ajouter un fichier .mbz"
            icon={<FilePlus2 className="w-4" />}
            maxSize={50 * 1024 * 1024} // 100 Mo
            onFileSelect={onImportMbz}
            fileType="mbz"
            isLoading={isLoading}
          />

          <button
            className="btn btn-sm btn-primary ml-2 mr-2"
            disabled={(!importedCourses && Boolean(error)) || isLoading}
            onClick={onConfirmZipImport}
          >
            Confirmer l'importation
          </button>
          {tooltipErrorTip && (
            <QuestionMarkTooltip
              tooltipValue={tooltipErrorTip}
              tooltipPosition="left"
            />
          )}
          </div>
        </Header>
      </div>

      {importedCourses && importedCourses.length > 0 && (
        <div className="ml-5 flex flex-col gap-4">
          <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            data-course-import-tour="course-selection"
          >
            {importedCourses.map((course, idx) => {
              const isSelected = selectedCourse?.id === course.id;
              const subtitle = `${formatNumber(course.lessons.filter((l) => l.isSelected).length)} / ${formatNumber(course.lessons.length)} leçons`;

              return (
                <SelectableCard
                  key={idx}
                  title={course.title}
                  error={
                    course.hasError ? "Des ressources sont manquantes" : ""
                  }
                  subtitle={subtitle}
                  icon={<BookOpen className="w-5 h-5" />}
                  isSelected={isSelected}
                  onAction={() => handlePreviewCourse(course)}
                  actionLabel="Détails"
                  actionIcon={<Eye className="w-4 h-4" />}
                  onDelete={() => {
                    onRemoveCourse?.(course.title);
                  }}
                  deleteTooltip="Retirer de l'import"
                  onEditTitle={(newTitle) =>
                    onUpdateCourseTitle(course.id, newTitle)
                  }
                />
              );
            })}
          </div>

          {selectedCourse && (
            <div className="grid grid-cols-12 gap-6 h-150 bg-base-300 rounded-xl border border-base-200 p-4 mt-2">
              <div
                className="select-none col-span-4 overflow-y-auto border-r border-secondary/20 pr-4 custom-scrollbar"
                data-course-import-tour="course-tree"
              >
                <div className="mb-3">
                  <div className="flex items-center gap-2 min-h-8">
                    <h3 className="text-sm capitalize tracking-wide text-primary font-bold whitespace-nowrap">
                      Cours :
                    </h3>
                    {isEditingCourseTitle ? (
                      <div className="flex items-center gap-1 w-full">
                        <input
                          type="text"
                          {...titleForm.register("title")}
                          aria-label="Titre du cours"
                          aria-invalid={Boolean(titleError)}
                          className="input input-xs input-bordered w-full"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") void handleSaveCourseTitle();
                          }}
                          autoFocus
                        />
                        <button
                          className="btn btn-xs btn-square btn-primary"
                          type="button"
                          aria-label="Enregistrer le titre"
                          onClick={() => void handleSaveCourseTitle()}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 w-full group">
                        <span className="truncate text-sm font-bold capitalize">
                          {formatTitle(selectedCourse.title)}
                        </span>
                        <button
                          onClick={() => {
                            titleForm.reset({ title: selectedCourse.title });
                            setIsEditingCourseTitle(true);
                          }}
                          className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-base-200 rounded"
                        >
                          <PenLine className="w-3 h-3 text-base-content/60" />
                        </button>
                      </div>
                    )}
                  </div>
                  {selectedCourse.sourceFileName && (
                    <p className="truncate pl-0 text-xs text-base-content/60">
                      {selectedCourse.sourceFileName}
                    </p>
                  )}
                </div>
                <CourseArborescence
                  activeCourse={selectedCourse}
                  onSelectActivity={setSelectedActivity}
                  selectedActivityId={selectedActivity?.id}
                  onToggleLessonSelection={onToggleLessonSelection}
                  onUpdateLessonTitle={onUpdateLessonTitle}
                  onUpdateActivityTitle={onUpdateActivityTitle}
                  onRemoveActivity={onRemoveActivity}
                />
              </div>

              <div
                className="col-span-8 overflow-y-auto custom-scrollbar bg-base-100 rounded-lg shadow-sm border border-base-200 h-full"
                data-course-import-tour="activity-preview"
              >
                <PreviewActivitiesFromImport activity={selectedActivity} />
              </div>
            </div>
          )}
        </div>
      )}

      <Header
        title="Dernière étape"
        description="Sélectionner le parcours auquels les cours seront rattachés"
        disabled
        isSubHeader
      />
    </div>
  );
};

export default CoursesPreview;
