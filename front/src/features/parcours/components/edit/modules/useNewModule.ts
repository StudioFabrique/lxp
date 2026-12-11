import {
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import { useParams, useSearchParams } from "react-router";
import toast from "react-hot-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  moduleCreateSchema,
  type ModuleCreateFormValues,
} from "../../../parcours.schema";
import { scrollToTop } from "../../../../../utils/helpers/scroll-to-top";
import {
  moduleReducer,
  initialState,
  withRequiredContact,
  withSelectedModuleAssociations,
} from "./useNewModuleReducer";
import type SuccessWithMessage from "../../../../../../src/utils/interfaces/success-with-message";
import type { ModuleData, SourceModule } from "../../../interfaces/new-module";
import Contact from "../../../../../../src/utils/interfaces/contact";
import Skill from "../../../../../../src/utils/interfaces/skill";
import { parcoursApi } from "../../../api/parcours.api";
import { useQueryClient } from "@tanstack/react-query";
import { parcoursKeys } from "../../../api/parcours.keys";
import { AuthContext } from "../../../../../store/AuthProvider";
import { isTeacherUser } from "../../../../../utils/helpers/user-role";
import { getApiErrorMessage } from "../../../../../utils/helpers/api-error-message";
import { useAssignModuleContacts } from "../../../hooks/useAssignModuleContacts";
import { useAssignModuleSkills } from "../../../hooks/useAssignModuleSkills";
import { useRemoveModuleContact } from "../../../hooks/useRemoveModuleContact";
import { useRemoveModuleSkill } from "../../../hooks/useRemoveModuleSkill";
import { useHasFormChanges } from "../../../../../components/form/useHasFormChanges";
import { confirmChanges } from "../../../../../components/UI/changes-confirmation/confirm-changes";
import { describeChanges } from "../../../../../components/UI/changes-confirmation/describe-changes";
import { useUnsavedChanges } from "../../../../../components/UI/unsaved-changes/useUnsavedChanges";

const emptyModuleFormValues = {
  moduleId: undefined,
  title: "",
  description: "",
  duration: undefined,
  quizInstructions: "",
};

const useNewModule = () => {
  const { user } = useContext(AuthContext);
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const moduleIdParam = searchParams.get("moduleId");
  const requestedModuleId =
    moduleIdParam !== null ? Number(moduleIdParam) : null;
  const shouldCreateModule = searchParams.get("create") === "true";
  const shouldEditModule = searchParams.get("edit") === "true";
  const handledCreateRef = useRef(false);
  const queryClient = useQueryClient();
  const assignContactsMutation = useAssignModuleContacts(Number(id));
  const assignSkillsMutation = useAssignModuleSkills(Number(id));
  const removeContactMutation = useRemoveModuleContact(Number(id));
  const removeSkillMutation = useRemoveModuleSkill(Number(id));
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmittingModule, setIsSubmittingModule] = useState(false);
  const [moduleImageFile, setModuleImageFile] = useState<File | null>(null);
  const isModuleSubmissionRunning = useRef(false);
  const [error, setError] = useState<string>("");

  const [state, dispatch] = useReducer(moduleReducer, initialState);
  const currentTeacherContact = isTeacherUser(user)
    ? state.parcours?.contacts.find((contact) => contact.idMdb === user?._id)
    : undefined;

  const {
    control,
    register,
    reset,
    formState: { errors, defaultValues },
    getValues,
    trigger,
  } = useForm<ModuleCreateFormValues>({
    resolver: zodResolver(moduleCreateSchema),
    defaultValues: emptyModuleFormValues,
    mode: "onBlur",
    reValidateMode: "onChange",
  });
  const hasFormChanges = useHasFormChanges(control);
  const highlightedModuleId =
    requestedModuleId !== null &&
    Number.isInteger(requestedModuleId) &&
    state.modules.some((module) => module.id === requestedModuleId)
      ? requestedModuleId
      : null;
  const existingModuleImage = state.moduleToDuplicate
    ? state.moduleToDuplicate.thumb
    : state.moduleToUpdate !== null
      ? state.modules.find((module) => module.id === state.moduleToUpdate)
          ?.thumb
      : null;

  const highlightModule = (moduleId: number) => {
    setSearchParams(
      (currentSearchParams) => {
        const nextSearchParams = new URLSearchParams(currentSearchParams);
        nextSearchParams.set("moduleId", String(moduleId));
        return nextSearchParams;
      },
      { replace: true },
    );
  };

  const getParcoursModules = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await parcoursApi.queries.getModules(+id!);
      dispatch({ type: "SET_MODULES", payload: data.modules });
      dispatch({ type: "SET_PARCOURS", payload: data.parcoursData });
    } catch (error) {
      setError(
        getApiErrorMessage(error, "Erreur lors du chargement des modules"),
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  const runModuleSubmission = async (
    submission: (values: ModuleCreateFormValues) => Promise<void>,
  ) => {
    if (isModuleSubmissionRunning.current) return;

    isModuleSubmissionRunning.current = true;
    setIsSubmittingModule(true);
    try {
      if (!(await trigger(undefined, { shouldFocus: true }))) return;
      await submission(moduleCreateSchema.parse(getValues()));
    } finally {
      isModuleSubmissionRunning.current = false;
      setIsSubmittingModule(false);
    }
  };

  const moduleFormData = (data: object) => {
    const payload = new FormData();
    payload.append("module", JSON.stringify(data));
    if (moduleImageFile) payload.append("image", moduleImageFile);
    return payload;
  };

  const refreshModules = () =>
    Promise.all([
      getParcoursModules(),
      queryClient.invalidateQueries({ queryKey: parcoursKeys.detail(+id!) }),
    ]);

  const finishCreation = async (module: ModuleData) => {
    reset();
    dispatch({
      type: "MODULE_CREATED",
      payload: withSelectedModuleAssociations(module, {
        contacts: state.currentContacts,
        skills: state.currentSkills,
      }),
    });
    await refreshModules();
    highlightModule(module.id);
    setModuleImageFile(null);
  };

  const handleSubmitNewModule = async (e: React.FormEvent) => {
    e.preventDefault();
    await runModuleSubmission(async (values) => {
      const moduleData = {
        ...values,
        formationId: state.parcours?.formationId,
        parcoursId: +id!,
        duration: values.duration,
        contacts: state.currentContacts.map((item) => item.id),
        skills: state.currentSkills.map((item) => item.id),
      };

      const formData = moduleFormData(moduleData);

      try {
        const data = await parcoursApi.mutations.createModule(formData);
        await finishCreation(data.data);
      } catch (error) {
        toast.error(
          getApiErrorMessage(error, "Erreur lors de la création du module"),
        );
      }
    });
  };

  const handleCancelForm = () => {
    setModuleImageFile(null);
    reset(emptyModuleFormValues);
    dispatch({ type: "CANCEL_FORM" });
    scrollToTop();
  };

  const handleCreateNewModule = useCallback(() => {
    setModuleImageFile(null);
    reset(emptyModuleFormValues);
    dispatch({
      type: "START_CREATE",
      payload: currentTeacherContact ? [currentTeacherContact] : [],
    });
  }, [currentTeacherContact, reset]);

  const showDeleteModal = (id: number) => {
    const item = state.modules.find((module) => module.id === id);
    dispatch({ type: "SET_MODULE_TO_DELETE", payload: item ?? null });
  };

  const handleDeleteModule = async () => {
    try {
      const data: SuccessWithMessage = await parcoursApi.mutations.deleteModule(
        state.moduleToDelete!.id,
      );
      dispatch({ type: "REMOVE_MODULE", payload: state.moduleToDelete!.id });
      dispatch({ type: "CLOSE_DELETE_MODAL" });
      await queryClient.invalidateQueries({
        queryKey: parcoursKeys.detail(+id!),
      });
      toast.success(data.message);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Erreur lors de la suppression du module"),
      );
    }
  };

  const handleCancelDeletion = () => {
    dispatch({ type: "SET_MODULE_TO_DELETE", payload: null });
  };

  const handleDuplicateModule = () => {
    if (!state.sourceModules) {
      getSourceModules();
    } else {
      dispatch({ type: "SET_SHOW_DUPLICATE_MODAL", payload: false });
      const drawer = document.getElementById("duplicate_module_drawer");
      (drawer as HTMLDialogElement).click();
    }
  };

  const getSourceModules = async () => {
    try {
      const data: SourceModule[] =
        await parcoursApi.queries.getModulesByFormation(
          state.parcours!.formationId,
        );
      dispatch({ type: "SET_SOURCE_MODULES", payload: data });
      dispatch({ type: "SET_SHOW_DUPLICATE_MODAL", payload: false });
      const drawer = document.getElementById("duplicate_module_drawer");
      (drawer as HTMLDialogElement).click();
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Erreur lors du chargement des modules"),
      );
    }
  };

  const handleCloseDuplicateModal = () => {
    dispatch({ type: "SET_SHOW_DUPLICATE_MODAL", payload: false });
  };

  const handleCopyModule = (module: SourceModule) => {
    setModuleImageFile(null);
    const sourceSkillDescriptions = new Set(
      module.bonusSkills.map((skill) => skill.description.trim().toLowerCase()),
    );
    const duplicatedSkills = (state.parcours?.bonusSkills ?? []).filter(
      (skill) =>
        sourceSkillDescriptions.has(skill.description.trim().toLowerCase()),
    );

    dispatch({
      type: "PREPARE_DUPLICATE",
      payload: {
        source: module,
        skills: duplicatedSkills,
      },
    });

    reset({
      moduleId: module.id,
      title: module.title,
      description: module.description,
      duration: module.duration ?? undefined,
      quizInstructions: module.quizInstructions,
    });
    const drawer = document.getElementById("duplicate_module_drawer");
    (drawer as HTMLDialogElement).click();
  };

  const handleUpdateModule = useCallback(
    (moduleToUpdate: ModuleData) => {
      setModuleImageFile(null);
      dispatch({
        type: "UPDATE_MODULE",
        payload: {
          id: moduleToUpdate.id,
          contacts: moduleToUpdate.contacts,
          skills: moduleToUpdate.skills,
          duration: moduleToUpdate.duration ? +moduleToUpdate.duration : 1,
        },
      });
      reset({
        title: moduleToUpdate.title,
        description: moduleToUpdate.description,
        duration: moduleToUpdate.duration,
        quizInstructions: moduleToUpdate.quizInstructions,
      });
    },
    [reset],
  );

  const handleSubmitDuplicateModule = async (e: React.FormEvent) => {
    e.preventDefault();
    await runModuleSubmission(async (values) => {
      const isEmptyObject = (obj: unknown) =>
        obj == null ||
        (typeof obj === "object" &&
          !Array.isArray(obj) &&
          Object.keys(obj).length === 0);

      try {
        if (!isEmptyObject(state.moduleToDuplicate)) {
          const data = await parcoursApi.mutations.duplicateModule(
            state.moduleToDuplicate!.id,
            {
              duration: values.duration,
              contactsIds: state.currentContacts
                .map((item) => item.id)
                .filter((item): item is number => typeof item === "number"),
              skillsIds: state.currentSkills
                .map((item) => item.id)
                .filter((item): item is number => typeof item === "number"),
              parcoursId: +id!,
            },
          );
          await finishCreation(data.response);
          toast.success(data.message);
        }
      } catch (error) {
        toast.error(
          getApiErrorMessage(error, "Erreur lors de la duplication du module"),
        );
      }
    });
  };

  const listChanges = (values: ModuleCreateFormValues) => {
    const changes = describeChanges(defaultValues, values, {
      title: "Titre du module",
      duration: "Durée en heures",
      description: "Description",
      quizInstructions: "Instructions pour le quiz",
    });
    if (moduleImageFile) changes.push({ label: "Image du module" });
    return changes;
  };
  useUnsavedChanges(() =>
    state.moduleToUpdate !== null ? listChanges(getValues()) : [],
  );

  const handleSubmitUpdateModule = async (e: React.FormEvent) => {
    e.preventDefault();
    await runModuleSubmission(async (values) => {
      const changes = listChanges(values);
      if (!(await confirmChanges(changes))) return;
      try {
        const updatedModule = {
          id: state.moduleToUpdate,
          ...values,
          contactsIds: state.currentContacts
            ? state.currentContacts.map((item) => item.id)
            : [],
          bonusSkillsIds: state.currentSkills
            ? state.currentSkills.map((item) => item.id)
            : [],
        };
        const formData = moduleFormData(updatedModule);
        const data = await parcoursApi.mutations.updateModule(formData);
        if (data.success) {
          dispatch({
            type: "SUCCESSFUL_MODULE_UPDATE",
            payload: withSelectedModuleAssociations(data.response, {
              contacts: state.currentContacts,
              skills: state.currentSkills,
            }),
          });
          toast.success(data.message);
          await refreshModules();
          reset();
          highlightModule(data.response.id);
          setModuleImageFile(null);
        }
      } catch (error) {
        toast.error(
          getApiErrorMessage(error, "Erreur lors de la mise à jour du module"),
        );
      }
    });
  };

  const handleAssignContacts = async (
    moduleId: number,
    contactIds: number[],
  ) => {
    try {
      await assignContactsMutation.mutateAsync({
        moduleIds: [moduleId],
        contactIds,
      });
      await getParcoursModules();
      return true;
    } catch {
      return false;
    }
  };

  const handleAssignSkills = async (moduleId: number, skillIds: number[]) => {
    try {
      await assignSkillsMutation.mutateAsync({
        moduleIds: [moduleId],
        skillIds,
      });
      await getParcoursModules();
      return true;
    } catch {
      return false;
    }
  };

  const handleRemoveContact = async (moduleId: number, contactId: number) => {
    try {
      await removeContactMutation.mutateAsync({ moduleId, contactId });
      await getParcoursModules();
      return true;
    } catch {
      return false;
    }
  };

  const handleRemoveSkill = async (moduleId: number, skillId: number) => {
    try {
      await removeSkillMutation.mutateAsync({ moduleId, skillId });
      await getParcoursModules();
      return true;
    } catch {
      return false;
    }
  };

  useEffect(() => {
    // Le chargement est volontairement relancé lorsque l'identifiant du parcours change.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void getParcoursModules();
  }, [getParcoursModules]);

  useEffect(() => {
    if (!shouldCreateModule) {
      handledCreateRef.current = false;
      return;
    }

    if (!state.parcours) return;
    if (handledCreateRef.current) return;

    handledCreateRef.current = true;
    handleCreateNewModule();

    const nextSearchParams = new URLSearchParams(searchParams);
    nextSearchParams.delete("create");
    setSearchParams(nextSearchParams, { replace: true });
  }, [
    handleCreateNewModule,
    searchParams,
    setSearchParams,
    shouldCreateModule,
    state.parcours,
  ]);

  // Arrivée par « Modifier le module » : son formulaire s'ouvre dès que les modules sont chargés.
  useEffect(() => {
    if (!shouldEditModule || !state.parcours) return;

    const requested = state.modules.find(
      (module) => module.id === requestedModuleId,
    );
    if (requested) handleUpdateModule(requested);

    const nextSearchParams = new URLSearchParams(searchParams);
    nextSearchParams.delete("edit");
    nextSearchParams.delete("moduleId");
    setSearchParams(nextSearchParams, { replace: true });
  }, [
    handleUpdateModule,
    requestedModuleId,
    searchParams,
    setSearchParams,
    shouldEditModule,
    state.modules,
    state.parcours,
  ]);

  useEffect(() => {
    if (highlightedModuleId === null || shouldEditModule) return;

    const timeout = window.setTimeout(() => {
      const nextSearchParams = new URLSearchParams(searchParams);
      nextSearchParams.delete("moduleId");
      setSearchParams(nextSearchParams, { replace: true });
    }, 4000);
    return () => window.clearTimeout(timeout);
  }, [highlightedModuleId, searchParams, setSearchParams, shouldEditModule]);

  useEffect(() => {
    if (error && error.length > 0) {
      if (error === "MODULE_ALREADY_EXISTS") {
        dispatch({ type: "SET_SHOW_DUPLICATE_MODAL", payload: true });
      } else {
        toast.error(error);
      }
    }
  }, [error]);

  useEffect(() => {
    const modal = document.getElementById("duplicate_module_modal");
    if (state.showDuplicateModal) {
      (modal as HTMLDialogElement).showModal();
    } else {
      (modal as HTMLDialogElement).close();
    }
  }, [state.showDuplicateModal]);

  return {
    id,
    ...state,
    control,
    // Une copie est enregistrable telle quelle.
    hasChanges:
      hasFormChanges ||
      moduleImageFile !== null ||
      Boolean(state.moduleToDuplicate),
    register,
    errors,
    getValues,
    isLoading,
    isSubmittingModule,
    isAssigningContacts: assignContactsMutation.isPending,
    isAssigningSkills: assignSkillsMutation.isPending,
    removingContact: removeContactMutation.isPending
      ? (removeContactMutation.variables ?? null)
      : null,
    removingSkill: removeSkillMutation.isPending
      ? (removeSkillMutation.variables ?? null)
      : null,
    highlightedModuleId,
    existingModuleImage,
    setModuleImageFile,
    handleSubmit: handleSubmitNewModule,
    handleCancelForm,
    handleCreateNewModule,
    setCurrentContacts: (contacts: Contact[]) =>
      dispatch({
        type: "SET_CURRENT_CONTACTS",
        payload: withRequiredContact(contacts, currentTeacherContact),
      }),
    lockedContactId: currentTeacherContact?.id,
    setCurrentSkills: (skills: Skill[]) =>
      dispatch({ type: "SET_CURRENT_SKILLS", payload: skills }),
    showDeleteModal,
    moduleToDelete: state.moduleToDelete,
    handleDeleteModule,
    handleCancelDeletion,
    handleDuplicateModule,
    handleCopyModule,
    handleCloseDuplicateModal,
    error,
    reloadModules: getParcoursModules,
    handleUpdateModule,
    handleSubmitUpdateModule,
    handleSubmitDuplicateModule,
    handleAssignContacts,
    handleAssignSkills,
    handleRemoveContact,
    handleRemoveSkill,
  };
};

export default useNewModule;
