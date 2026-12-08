import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router";
import { getApiErrorMessage } from "../../utils/helpers/api-error-message";
import { followUpFormApi } from "./api/follow-up-form.api";
import { parcoursPublicationPath } from "./follow-up-form.paths";
import { showPublishRequiredToast } from "./show-publish-required-toast";

/** Raccourci d'un parcours : ouvre son formulaire de suivi, ou propose de le créer. */
export function useFollowUpFormShortcut(parcoursId: number) {
  const navigate = useNavigate();
  const [isMissing, setIsMissing] = useState(false);
  // Mutation et non requête : la lecture est déclenchée au clic et doit refléter l'état du moment.
  const lookup = useMutation({
    mutationFn: () => followUpFormApi.byParcours(parcoursId),
    onSuccess: ({ form, isPublished }) => {
      if (form) void navigate(`/admin/follow-up-forms/${form.id}`);
      else if (isPublished) setIsMissing(true);
      else showPublishRequiredToast(() => void navigate(parcoursPublicationPath(parcoursId)));
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Le formulaire de suivi n'a pas pu être consulté.")),
  });

  return {
    open: () => lookup.mutate(),
    isPending: lookup.isPending,
    isMissing,
    close: () => setIsMissing(false),
    create: () => void navigate(`/admin/follow-up-forms/new?parcoursId=${parcoursId}`),
  };
}
