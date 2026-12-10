import type StudentFeedback from "../../../utils/interfaces/student-feedback";

type Sort = { id: string; desc: boolean } | undefined;

function sortValue(feedback: StudentFeedback, column: string): string | number {
  if (column === "feedbackAt") return new Date(feedback.feedbackAt).getTime();
  if (column === "feelingLevel") return Number(feedback.feelingLevel);
  const value = feedback[column as keyof StudentFeedback];
  return typeof value === "string" ? value : "";
}

export function sortFeedbacks(
  feedbacks: StudentFeedback[],
  sort: Sort,
): StudentFeedback[] {
  if (!sort) return feedbacks;
  const direction = sort.desc ? -1 : 1;
  return [...feedbacks].sort((a, b) => {
    const first = sortValue(a, sort.id);
    const second = sortValue(b, sort.id);
    return (
      direction *
      (typeof first === "number" && typeof second === "number"
        ? first - second
        : String(first).localeCompare(String(second), "fr"))
    );
  });
}
