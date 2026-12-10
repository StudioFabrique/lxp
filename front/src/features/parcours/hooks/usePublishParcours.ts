import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useNavigate, useParams } from "react-router";

import { getApiErrorMessage } from "../../../utils/helpers/api-error-message";
import { parcoursApi } from "../api/parcours.api";
import { parcoursKeys } from "../api/parcours.keys";
import { hasVisibleCourse } from "../helpers/parcours-steps-validation";
import {
  PARCOURS_VALIDATION_TOAST_ID,
  showParcoursValidationToast,
} from "../helpers/show-parcours-validation-toast";
import { useParcoursModules } from "./useParcoursModules";
import useValidateParcours from "./useValidateParcours";

/** Publication d'un parcours depuis son aperçu : validation, confirmation, puis envoi. */
export function usePublishParcours(enabled: boolean) {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { modules } = useParcoursModules(Number(id));
  const { validateParcours, isReady } = useValidateParcours(enabled);
  const [isModalOpen, setModalOpen] = useState(false);

  const mutation = useMutation({
    mutationFn: () => parcoursApi.mutations.publishParcours(id!, true),
    onSuccess: async (data) => {
      toast.success(data.message);
      await queryClient.invalidateQueries({ queryKey: parcoursKeys.all });
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Le parcours n'a pas pu être publié.")),
    onSettled: () => setModalOpen(false),
  });

  const request = () => {
    if (!enabled || !isReady || mutation.isPending) return;

    toast.dismiss(PARCOURS_VALIDATION_TOAST_ID);
    const validationErrors = validateParcours();
    if (validationErrors.length > 0) {
      showParcoursValidationToast(validationErrors, (step) =>
        navigate(`/admin/parcours/edit/${id}?step=${step}`),
      );
      return;
    }
    setModalOpen(true);
  };

  return {
    request,
    confirm: () => mutation.mutate(),
    cancel: () => setModalOpen(false),
    isModalOpen,
    isPublishing: mutation.isPending,
    isPending: enabled && (!isReady || mutation.isPending),
    hasNoVisibleCourse: !hasVisibleCourse(modules),
  };
}
