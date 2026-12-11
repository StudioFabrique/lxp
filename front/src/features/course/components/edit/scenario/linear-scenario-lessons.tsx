import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { lessonDetailsSchema } from "../../../../module-preview/assignment.schema";
import { useFormField } from "../../../../../components/form/useFormField";
import { showFormErrors } from "../../../../../components/form/form-errors";
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router";
import toast from "react-hot-toast";
import {
  useCourseSelector,
  useCourseDispatch,
} from "../../../store/CourseContext";

import Lesson from "../../../../../../src/utils/interfaces/lesson";
import LessonForm from "./lesson-form";
import Tag from "../../../../../../src/utils/interfaces/tag";
import LessonsList from "./lessons-list";
import SubmitButton from "../../../../../components/UI/submit-button";
import AddIcon from "../../../../../../src/components/UI/svg/add-icon";
import EditIcon from "../../../../../../src/components/UI/svg/edit-icon";
import { courseApi } from "../../../api/course.api";
import Modal from "../../../../../components/UI/modal/modal";
import { getApiErrorMessage } from "../../../../../utils/helpers/api-error-message";
import ModifiedFieldsProvider from "../../../../../components/form/ModifiedFieldsProvider";
import { useHasFormChanges } from "../../../../../components/form/useHasFormChanges";
import DisabledReason from "../../../../../components/UI/disabled-reason";
import {
  EMPTY_FORM_REASON,
  NO_CHANGES_REASON,
} from "../../../../../components/form/save-block-reasons";
import { confirmChanges } from "../../../../../components/UI/changes-confirmation/confirm-changes";
import { describeChanges } from "../../../../../components/UI/changes-confirmation/describe-changes";
import ModalSubject from "../../../../../components/UI/modal/modal-subject";
import DeletionImpactList from "../../../../../components/UI/modal/DeletionImpactList";
import { useUnsavedChanges } from "../../../../../components/UI/unsaved-changes/useUnsavedChanges";

interface LinearScenarioLessonsProps {
  lessons: Lesson[];
  loading: boolean;
  success: boolean;
}

const emptyLesson = {
  title: "",
  description: "",
  modalite: "hybride",
  tagId: 0,
};

const LinearScenarioLessons = (props: LinearScenarioLessonsProps) => {
  const { courseId } = useParams();
  const dispatch = useCourseDispatch();
  const form = useForm({
    resolver: zodResolver(lessonDetailsSchema),
    defaultValues: emptyLesson,
  });
  const hasChanges = useHasFormChanges(form.control);
  const [mode, setMode] = useFormField(form, "modalite");
  const tagId = form.watch("tagId");
  const setTag = (value: Tag | null) =>
    form.setValue("tagId", value?.id ?? 0, { shouldDirty: true });
  const tagsList = useCourseSelector((state) => state.course?.tags) as Tag[];
  const tag = tagsList?.find((item) => item.id === tagId) ?? null;
  const [isLoading, setIsLoading] = useState(false);
  const [editionMode, setEditionMode] = useState(false);
  const formRef = useRef<HTMLInputElement>(null);
  const [editedLesson, setEditedLesson] = useState<Lesson | null>(null);
  const [lessonToDelete, setLessonToDelete] = useState<number | null>(null);

  const handleSubmitLesson = form.handleSubmit(async (values) => {
    if (isLoading) return;
    setIsLoading(true);
    try {
      const data = await courseApi.mutations.addLesson(courseId!, {
        ...values,
      });
      dispatch({ type: "NEW_LESSON", payload: data });
      handleResetForm();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, "Erreur inconnue"));
    }
    setIsLoading(false);
  }, showFormErrors);

  const listChanges = (values: Parameters<Parameters<typeof form.handleSubmit>[0]>[0]) => {
    const changes = describeChanges(form.formState.defaultValues, values, {
      title: "Titre du contenu",
      description: "Description",
      tagId: {
        label: "Tag",
        format: (id) => tagsList?.find((item) => item.id === id)?.name,
      },
      modalite: "Modalité",
    });
    return changes;
  };
  useUnsavedChanges(() =>
    editionMode ? listChanges(form.getValues()) : [],
  );

  const handleUpdateLesson = form.handleSubmit(async (values) => {
    if (isLoading) return;
    const changes = listChanges(values);
    if (!(await confirmChanges(changes))) return;
    setIsLoading(true);
    try {
      const data = await courseApi.mutations.updateLesson({
        id: editedLesson!.id!,
        ...values,
      });
      dispatch({ type: "UPDATE_LESSON", payload: data });
      handleResetForm();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, "Erreur inconnue"));
    } finally {
      setIsLoading(false);
    }
  }, showFormErrors);

  const handleEditLesson = (lesson: Lesson) => {
    setEditedLesson(lesson);
    setEditionMode(true);
    // `reset` : la leçon chargée devient la référence des champs modifiés.
    form.reset({
      title: lesson.title,
      description: lesson.description ?? "",
      tagId: lesson.tag?.id ?? 0,
      modalite: lesson.modalite,
    });
  };

  const setDeletion = (lesson: Lesson) => {
    setLessonToDelete(lesson.id!);
  };

  const handleDeleteLesson = async () => {
    try {
      const data = await courseApi.mutations.deleteLesson(lessonToDelete!);
      if (data.success) {
        dispatch({
          type: "DELETE_LESSON",
          payload: lessonToDelete ?? undefined,
        });
        toast.success(data.message);
        setLessonToDelete(null);
      }
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, "Erreur inconnue"));
    }
  };

  const handleResetForm = () => {
    form.reset(emptyLesson);
    setEditionMode(false);
  };

  useEffect(() => {
    if (formRef?.current && editionMode) {
      formRef.current.scrollIntoView({ behavior: "smooth" });
      formRef.current.focus();
    }
  }, [editionMode]);

  return (
    <>
      <ModifiedFieldsProvider control={form.control} enabled={editionMode}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {editionMode ? (
            <LessonForm
              ref={formRef}
              form={form}
              mode={mode}
              tag={tag}
              isLoading={isLoading}
              onSetTag={setTag}
              tags={tagsList}
              onSetMode={setMode}
              onSubmitLesson={handleUpdateLesson}
            >
              <div className="w-full flex justify-between items-center">
                <button
                  className="btn btn-primary btn-outline"
                  type="button"
                  onClick={handleResetForm}
                >
                  Annuler
                </button>
                <DisabledReason
                  reason={hasChanges ? undefined : NO_CHANGES_REASON}
                >
                  <SubmitButton
                    isDisabled={!hasChanges}
                    label="Mettre à jour le contenu"
                    loadingLabel="Mise à jour en cours"
                    isLoading={isLoading}
                  >
                    <div className="w-- h-6">
                      <EditIcon />
                    </div>
                  </SubmitButton>
                </DisabledReason>
              </div>
            </LessonForm>
          ) : (
            <LessonForm
              ref={formRef}
              form={form}
              mode={mode}
              tag={tag}
              isLoading={isLoading}
              onSetTag={setTag}
              tags={tagsList}
              onSetMode={setMode}
              onSubmitLesson={handleSubmitLesson}
            >
              <div>
                <DisabledReason
                  reason={hasChanges ? undefined : EMPTY_FORM_REASON}
                >
                  <SubmitButton
                    isDisabled={!hasChanges}
                    label="Créer un nouveau contenu"
                    loadingLabel="Ajout en cours"
                    isLoading={isLoading}
                  >
                    <div className="w-- h-6">
                      <AddIcon />
                    </div>
                  </SubmitButton>
                </DisabledReason>
              </div>
            </LessonForm>
          )}
          <LessonsList
            lessonsList={props.lessons}
            onEdit={handleEditLesson}
            onDelete={setDeletion}
            loading={props.loading}
            success={props.success}
          />
        </div>
      </ModifiedFieldsProvider>
      {lessonToDelete ? (
        <Modal
          onLeftClick={() => setLessonToDelete(null)}
          onRightClick={handleDeleteLesson}
          title="Supprimer un contenu"
          isSubmitting={isLoading}
          leftLabel="Annuler"
          rightLabel="Confirmer"
        >
          <p className="py-4">
            Le contenu{" "}
            <ModalSubject>
              {props.lessons.find((item) => item.id === lessonToDelete)?.title}
            </ModalSubject>{" "}
            sera définitivement supprimé, ainsi que :
          </p>
          <DeletionImpactList type="lesson" id={lessonToDelete} />
        </Modal>
      ) : null}
    </>
  );
};

export default LinearScenarioLessons;
