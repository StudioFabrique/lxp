import { assignmentFormSchema } from "../../assignment.schema";
import type {
  AssignmentFormValue,
  CourseAssignment,
} from "../../interfaces/assignment";

export const emptyAssignmentForm = (): AssignmentFormValue => ({
  required: false,
  dueAt: "",
  maxScore: 20,
  rubricVisible: true,
  instructions: "",
  criteria: [],
  files: [],
  removeFileIds: [],
});

/** Répartit le barème à parts égales entre les critères, au demi-point près. */
export function distributeScore(
  criteria: AssignmentFormValue["criteria"],
  maxScore: number,
): AssignmentFormValue["criteria"] {
  const halfPoints = Math.round(maxScore * 2);
  const share = Math.floor(halfPoints / criteria.length);
  const extra = halfPoints % criteria.length;
  return criteria.map((criterion, index) => ({
    ...criterion,
    weight: (share + (index < extra ? 1 : 0)) / 2,
  }));
}

export function assignmentDateForInput(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

/** Valeurs de l'éditeur : le devoir existant, ou un devoir vierge à compléter. */
export function assignmentToForm(
  assignment?: CourseAssignment | null,
): AssignmentFormValue {
  if (!assignment) return { ...emptyAssignmentForm(), required: true };
  return {
    required: true,
    dueAt: assignmentDateForInput(assignment.dueAt),
    maxScore: assignment.maxScore,
    rubricVisible: assignment.rubricVisible,
    instructions: assignment.instructions,
    criteria: assignment.criteria.map((criterion) => ({
      key: String(criterion.id),
      label: criterion.label,
      weight: criterion.weight,
    })),
    files: [],
    removeFileIds: [],
  };
}

export function assignmentFormIsValid(value: AssignmentFormValue) {
  return assignmentFormSchema.safeParse(value).success;
}

/** Premier motif pour lequel le devoir est incomplet, ou `null` s'il est valide. */
export function assignmentFormIssue(value: AssignmentFormValue): string | null {
  const result = assignmentFormSchema.safeParse(value);
  return result.success ? null : (result.error.issues[0]?.message ?? null);
}
