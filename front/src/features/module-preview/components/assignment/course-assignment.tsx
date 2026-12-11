import { useQuery, useQueryClient } from "@tanstack/react-query";
import LoadingSkeleton from "../../../../components/loaders/LoadingSkeleton";
import { modulePreviewApi } from "../../api/module-preview.api";
import { type Props } from "./course-assignment.types";
import { AssignmentHeader } from "./assignment-header";
import AssignmentActions from "./assignment-actions";
import { StaffAssignment } from "./staff-assignment";
import { StudentAssignment } from "./student-assignment";

export default function CourseAssignmentView({
  course,
  staff,
  initialSubmissionId,
  onChanged,
  onEdit,
  onDelete,
}: Readonly<Props & { onEdit: () => void; onDelete: () => Promise<void> }>) {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["course-assignment", course.id],
    queryFn: () => modulePreviewApi.queries.getCourseAssignment(course.id),
    initialData: course.assignment ?? undefined,
  });

  if (isLoading || !data) {
    return <LoadingSkeleton variant="panel" label="Chargement du devoir" />;
  }
  const hydratedCourse = { ...course, assignment: data };
  const handleChanged = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["course-assignment", course.id],
      }),
      onChanged(),
    ]);
  };

  return (
    // `data-fill-column` : la colonne de contenu s'étire alors jusqu'au bas de la sidebar.
    <div data-fill-column className="flex flex-1 flex-col gap-6">
      <AssignmentHeader course={hydratedCourse}>
        {staff && <AssignmentActions onEdit={onEdit} onDelete={onDelete} />}
      </AssignmentHeader>
      {staff ? (
        <StaffAssignment
          course={hydratedCourse}
          initialSubmissionId={initialSubmissionId}
          onChanged={handleChanged}
        />
      ) : (
        <StudentAssignment course={hydratedCourse} onChanged={handleChanged} />
      )}
    </div>
  );
}
