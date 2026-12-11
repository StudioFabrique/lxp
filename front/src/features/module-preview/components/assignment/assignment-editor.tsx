import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { showFormErrors } from "../../../../components/form/form-errors";
import ModifiedFieldsProvider from "../../../../components/form/ModifiedFieldsProvider";
import { NO_CHANGES_REASON } from "../../../../components/form/save-block-reasons";
import { useFormField } from "../../../../components/form/useFormField";
import { useHasFormChanges } from "../../../../components/form/useHasFormChanges";
import { confirmChanges } from "../../../../components/UI/changes-confirmation/confirm-changes";
import { describeChanges } from "../../../../components/UI/changes-confirmation/describe-changes";
import DisabledReason from "../../../../components/UI/disabled-reason";
import { useUnsavedChanges } from "../../../../components/UI/unsaved-changes/useUnsavedChanges";
import type Course from "../../../../utils/interfaces/course";
import { assignmentEditorSchema } from "../../assignment.schema";
import type { AssignmentFormValue } from "../../interfaces/assignment";
import AssignmentFields from "../sidebar/assignment-fields";
import {
  assignmentFormIssue,
  assignmentToForm,
} from "../sidebar/assignment-form.helpers";

type Props = {
  course: Course;
  onCancel: () => void;
  onSave: (assignment: AssignmentFormValue) => Promise<void>;
};

export default function AssignmentEditor({
  course,
  onCancel,
  onSave,
}: Readonly<Props>) {
  const isNew = !course.assignment;
  const form = useForm({
    resolver: zodResolver(assignmentEditorSchema),
    defaultValues: { assignment: assignmentToForm(course.assignment) },
  });
  const [assignment, setAssignment] = useFormField(form, "assignment");
  const hasChanges = useHasFormChanges(form.control);
  const { isSubmitting } = form.formState;

  const listChanges = (values: { assignment: AssignmentFormValue }) =>
    describeChanges(form.formState.defaultValues, values, {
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
  useUnsavedChanges(() => listChanges(form.getValues()));

  const handleSubmit = form.handleSubmit(async (values) => {
    if (!isNew && !(await confirmChanges(listChanges(values)))) return;
    await onSave(values.assignment);
  }, showFormErrors);

  const issue = assignmentFormIssue(assignment);
  const blockReason =
    !isNew && !hasChanges ? NO_CHANGES_REASON : (issue ?? undefined);

  return (
    <ModifiedFieldsProvider control={form.control} enabled={!isNew}>
      <form className="flex flex-col gap-6" onSubmit={handleSubmit} noValidate>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">
              {isNew ? "Ajouter un devoir" : "Modifier le devoir"}
            </h2>
            <p className="mt-1 text-sm text-base-content/70 first-letter:uppercase">
              {course.title}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-outline"
            disabled={isSubmitting}
            onClick={onCancel}
          >
            Annuler
          </button>
        </div>
        <AssignmentFields
          errors={form.formState.errors.assignment}
          value={assignment}
          existingFiles={course.assignment?.files}
          onChange={setAssignment}
        />
        <div className="flex justify-end">
          <DisabledReason reason={blockReason} position="left">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={Boolean(blockReason) || isSubmitting}
            >
              {isSubmitting && (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              )}
              Enregistrer
            </button>
          </DisabledReason>
        </div>
      </form>
    </ModifiedFieldsProvider>
  );
}
