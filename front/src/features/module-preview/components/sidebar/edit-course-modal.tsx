import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { courseDetailsSchema } from "../../assignment.schema";
import { useFormField } from "../../../../components/form/useFormField";
import { showFormErrors } from "../../../../components/form/form-errors";
import { useQuery } from "@tanstack/react-query";
import { LoaderCircle, Check, X } from "lucide-react";
import { createPortal } from "react-dom";

import { modulePreviewApi } from "../../api/module-preview.api";
import type Course from "../../../../utils/interfaces/course";
import type Tag from "../../../../utils/interfaces/tag";
import { cn } from "../../../../utils/cn";
import type { UpdateCourseFormValues } from "./course-form.types";
import AssignmentFields from "./assignment-fields";
import {
  assignmentDateForInput,
  assignmentFormIsValid,
  emptyAssignmentForm,
} from "./assignment-form.helpers";
import { readableTextColor } from "../../../../utils/helpers/color-helpers";
import ModifiedIndicator from "../../../../components/form/ModifiedIndicator";
import ModifiedFieldsProvider from "../../../../components/form/ModifiedFieldsProvider";
import { useHasFormChanges } from "../../../../components/form/useHasFormChanges";
import DisabledReason from "../../../../components/UI/disabled-reason";
import { NO_CHANGES_REASON } from "../../../../components/form/save-block-reasons";
import { confirmChanges } from "../../../../components/UI/changes-confirmation/confirm-changes";
import { describeChanges } from "../../../../components/UI/changes-confirmation/describe-changes";
import { useUnsavedChanges } from "../../../../components/UI/unsaved-changes/useUnsavedChanges";

type Props = {
  course: Course;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (values: UpdateCourseFormValues) => Promise<boolean>;
};

export default function EditCourseModal({
  course,
  isSubmitting,
  onClose,
  onSubmit,
}: Props) {
  const form = useForm({
    resolver: zodResolver(courseDetailsSchema),
    defaultValues: {
      title: course.title,
      description: course.description ?? "",
      visibility: course.visibility ?? true,
      tagIds: (course.tags ?? []).map((tag) => tag.id),
      assignment: course.assignment
        ? {
            required: true,
            dueAt: assignmentDateForInput(course.assignment.dueAt),
            maxScore: course.assignment.maxScore,
            rubricVisible: course.assignment.rubricVisible,
            instructions: course.assignment.instructions,
            criteria: course.assignment.criteria.map((criterion) => ({
              key: String(criterion.id),
              label: criterion.label,
              weight: criterion.weight,
            })),
            files: [],
            removeFileIds: [],
          }
        : emptyAssignmentForm(),
    },
  });
  const [title, setTitle] = useFormField(form, "title");
  const [description, setDescription] = useFormField(form, "description");
  const [visibility, setVisibility] = useFormField(form, "visibility");
  const [selectedTagIds, setSelectedTagIds] = useFormField(form, "tagIds");
  const [assignment, setAssignment] = useFormField(form, "assignment");

  const hasChanges = useHasFormChanges(form.control);

  const { data: tags = [] } = useQuery({
    queryKey: ["tags", "course-edit"],
    queryFn: async (): Promise<Tag[]> => {
      return modulePreviewApi.queries.getTags();
    },
  });

  const toggleTag = (tagId: number) => {
    setSelectedTagIds((current) =>
      current.includes(tagId)
        ? current.length > 1
          ? current.filter((id) => id !== tagId)
          : current
        : [...current, tagId],
    );
  };

  const listChanges = (values: Parameters<Parameters<typeof form.handleSubmit>[0]>[0]) => {
    const changes = describeChanges(form.formState.defaultValues, values, {
      title: "Titre",
      description: "Description",
      visibility: "Visible par les apprenants",
      tagIds: {
        label: "Tags du cours",
        format: (ids) =>
          tags
            .filter((tag) => (ids as number[] | undefined)?.includes(tag.id))
            .map((tag) => tag.name)
            .join(", "),
      },
      "assignment.required": "Remise d’un devoir",
      "assignment.maxScore": "Barème",
      "assignment.dueAt": {
        label: "Date limite de remise",
        format: (value) =>
          value ? new Date(String(value)).toLocaleString("fr-FR") : "Vide",
      },
      "assignment.criteria": "Grille de critères",
      "assignment.rubricVisible": "Grille visible aux apprenants",
      "assignment.instructions": "Instructions de remise",
      "assignment.files": "Fichiers de consigne ajoutés",
      "assignment.removeFileIds": {
        label: "Fichiers de consigne retirés",
        format: () => undefined,
      },
    });
    return changes;
  };
  useUnsavedChanges(() =>
    listChanges(form.getValues()),
  );

  const handleSubmit = form.handleSubmit(async (values) => {
    if (isSubmitting) return;
    const changes = listChanges(values);
    if (!(await confirmChanges(changes))) return;
    const success = await onSubmit(values);
    if (success) onClose();
  }, showFormErrors);

  return createPortal(
    <ModifiedFieldsProvider control={form.control}>
    <dialog className="modal modal-open z-[100]">
      <div className="modal-box flex max-h-[90vh] max-w-[45vw] flex-col overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-base-300 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold">Modifier le cours</h3>
            <p className="text-sm text-base-content/60 first-letter:uppercase">
              {course.title}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-square"
            onClick={onClose}
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          id={`edit-course-form-${course.id}`}
          className="scroll-fade-bottom flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5"
          onSubmit={handleSubmit}
        >
          <label className="flex flex-col gap-2">
            <span className="text-sm font-semibold">Titre *<ModifiedIndicator name="title" /></span>
            <input
              aria-invalid={Boolean(form.formState.errors.title)}
              autoFocus
              className="input input-bordered w-full"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-sm font-semibold">Description<ModifiedIndicator name="description" /></span>
            <textarea
              aria-invalid={Boolean(form.formState.errors.description)}
              className="textarea textarea-bordered min-h-28 w-full resize-y"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-3 border-y border-base-300 py-4">
            <span className="block text-sm font-semibold">
              Visible par les apprenants<ModifiedIndicator name="visibility" />
            </span>
            <input
              type="checkbox"
              className="toggle toggle-primary"
              checked={visibility}
              onChange={(event) => setVisibility(event.target.checked)}
            />
          </label>

          <section className="flex flex-col gap-3">
            <div>
              <h4 className="text-sm font-semibold">Tags du cours *<ModifiedIndicator name="tagIds" format={(ids) => tags.filter((tag) => (ids as number[] | undefined)?.includes(tag.id)).map((tag) => tag.name).join(", ") || undefined} /></h4>
              <p className="text-xs text-base-content/60">
                Au moins un tag doit rester associé au cours.
              </p>
            </div>
            <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto rounded-lg border border-base-300 p-3">
              {tags.map((tag) => {
                const selected = selectedTagIds.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    className={cn(
                      "btn btn-xs border-2",
                      selected
                        ? "border-primary ring-2 ring-primary/30"
                        : "border-transparent",
                    )}
                    style={{ backgroundColor: tag.color, color: readableTextColor(tag.color) }}
                    onClick={() => toggleTag(tag.id)}
                    aria-pressed={selected}
                    disabled={selected && selectedTagIds.length === 1}
                  >
                    {selected && <Check className="h-3 w-3" />}
                    {tag.name}
                  </button>
                );
              })}
            </div>
          </section>

          <AssignmentFields
            errors={form.formState.errors.assignment}
            value={assignment}
            existingFiles={course.assignment?.files}
            onChange={setAssignment}
          />
        </form>

        <div className="flex justify-end gap-3 border-t border-base-300 bg-base-100 px-6 py-4">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Annuler
          </button>
          <DisabledReason reason={!hasChanges
                ? NO_CHANGES_REASON
                : !title.trim()
                  ? "Renseignez le titre du cours"
                  : selectedTagIds.length === 0
                    ? "Sélectionnez au moins un tag"
                    : !assignmentFormIsValid(assignment)
                      ? "Complétez le devoir"
                      : undefined}>
<button
            type="submit"
            form={`edit-course-form-${course.id}`}
            className="btn btn-primary"
            disabled={
              !hasChanges ||
              !title.trim() ||
              selectedTagIds.length === 0 ||
              isSubmitting ||
              !assignmentFormIsValid(assignment)
            }
          >
            {isSubmitting && (
              <LoaderCircle className="size-4 animate-spin" />
            )}
            Enregistrer
          </button>
</DisabledReason>
        </div>
      </div>
    </dialog>
    </ModifiedFieldsProvider>,
    document.body,
  );
}
