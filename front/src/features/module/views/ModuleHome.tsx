import { formatTitle } from "../../../utils/helpers/text-helpers";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import Loader from "../../../components/loaders/Loader";
import Modal from "../../../components/UI/modal/modal";
import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { courseApi } from "../../course/api/course.api";
import ModuleHomeList from "../components/list/module-home";
import { moduleApi, type ModuleListItem } from "../api/module.api";
import ModalDetailList from "../../../components/UI/modal/modal-detail-list";
import {
  courseDeletionDetails,
  moduleDeletionDetails,
} from "../../../components/UI/modal/deletion-details";

type CourseToDelete = ModuleListItem["courses"][number] & {
  moduleTitle: string;
};

const ModuleHome = () => {
  const [moduleToDelete, setModuleToDelete] = useState<ModuleListItem | null>(
    null,
  );
  const [courseToDelete, setCourseToDelete] = useState<CourseToDelete | null>(
    null,
  );
  const queryClient = useQueryClient();
  const { data: modules = [], isLoading } = useQuery(moduleApi.queries.list());

  const deleteModuleMutation = useMutation({
    mutationFn: moduleApi.mutations.remove,
    onSuccess: (data) => {
      toast.success(data.message);
      setModuleToDelete(null);
      void queryClient.invalidateQueries({ queryKey: ["modules"] });
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, "Le module n'a pas pu être supprimé."),
      );
    },
  });

  const deleteCourseMutation = useMutation({
    mutationFn: courseApi.mutations.deleteCourse,
    onSuccess: (data) => {
      toast.success(data.message);
      setCourseToDelete(null);
      void queryClient.invalidateQueries({ queryKey: ["modules"] });
      void queryClient.invalidateQueries({ queryKey: ["courses"] });
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, "Le cours n'a pas pu être supprimé."),
      );
    },
  });

  const refreshCourseLists = () => {
    void queryClient.invalidateQueries({ queryKey: ["modules"] });
    void queryClient.invalidateQueries({ queryKey: ["courses"] });
  };

  const publishCourseMutation = useMutation({
    mutationFn: courseApi.mutations.publish,
    onSuccess: (data) => {
      toast.success(data.message);
      refreshCourseLists();
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, "Le cours n'a pas pu être publié."),
      );
    },
  });

  const visibilityMutation = useMutation({
    mutationFn: ({
      courseId,
      visibility,
    }: {
      courseId: number;
      visibility: boolean;
    }) => courseApi.mutations.setVisibility(courseId, visibility),
    onSuccess: (data) => {
      toast.success(data.message);
      refreshCourseLists();
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(
          error,
          "La visibilité du cours n'a pas pu être modifiée.",
        ),
      );
    },
  });

  const handleConfirmDelete = () => {
    if (!moduleToDelete) return;
    deleteModuleMutation.mutate(moduleToDelete.id);
  };

  const handleConfirmCourseDelete = () => {
    if (!courseToDelete) return;
    deleteCourseMutation.mutate(courseToDelete.id);
  };

  return (
    <main className="w-full">
      {isLoading ? (
        <div className="flex items-center justify-center">
          <Loader variant="cards" label="Chargement des modules" />
        </div>
      ) : (
        <ModuleHomeList
          modulesList={modules}
          onDeleteModule={setModuleToDelete}
          onDeleteCourse={setCourseToDelete}
          onPublishCourse={(courseId) => publishCourseMutation.mutate(courseId)}
          onToggleCourseVisibility={(courseId, visibility) =>
            visibilityMutation.mutate({ courseId, visibility })
          }
        />
      )}

      {moduleToDelete ? (
        <Modal
          title={`Supprimer le module « ${formatTitle(moduleToDelete.title)} »`}
          leftLabel="Annuler"
          rightLabel="Confirmer"
          isSubmitting={deleteModuleMutation.isPending}
          onLeftClick={() => setModuleToDelete(null)}
          onRightClick={handleConfirmDelete}
        >
          <p className="py-4">
            Le module sera définitivement supprimé, ainsi que :
          </p>
          <ModalDetailList items={moduleDeletionDetails} />
        </Modal>
      ) : null}

      {courseToDelete ? (
        <Modal
          title={`Supprimer le cours « ${formatTitle(courseToDelete.title)} »`}
          leftLabel="Annuler"
          rightLabel="Confirmer"
          isSubmitting={deleteCourseMutation.isPending}
          onLeftClick={() => setCourseToDelete(null)}
          onRightClick={handleConfirmCourseDelete}
        >
          <p className="py-4">
            Le cours du module « {courseToDelete.moduleTitle} » sera
            définitivement supprimé, ainsi que :
          </p>
          <ModalDetailList items={courseDeletionDetails} />
        </Modal>
      ) : null}
    </main>
  );
};

export default ModuleHome;
