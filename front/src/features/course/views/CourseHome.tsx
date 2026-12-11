import { useQuery, useQueryClient } from "@tanstack/react-query";

import CourseList from "../components/list/course-list";
import Loader from "../../../components/loaders/Loader";
import { courseApi } from "../api/course.api";

const CourseHome = () => {
  const queryClient = useQueryClient();
  const { data: coursesList, isLoading } = useQuery(courseApi.queries.list());

  const handleRefreshCourses = () =>
    queryClient.invalidateQueries({ queryKey: ["courses"] });

  return (
    <main className="w-full flex justify-center">
      {isLoading ? (
        <div className="w-full">
          <Loader variant="block" label="Chargement des cours" />
        </div>
      ) : (
        <div className="w-full">
          {coursesList ? (
            <CourseList
              coursesList={coursesList}
              onRefreshCourses={handleRefreshCourses}
            />
          ) : null}
        </div>
      )}
    </main>
  );
};

export default CourseHome;
