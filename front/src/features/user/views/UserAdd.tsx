import { useContext, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import UserForm from "../components/user-form/UserForm";
import { userApi } from "../api/user.api";
import {
  addStudentToGroupReturnPath,
  getSafeGroupReturnPath,
} from "../../group/helpers/group-form-draft";
import {
  getApiErrorMessage,
  isConflictError,
} from "../../../utils/helpers/api-error-message";
import { AuthContext } from "../../../store/AuthProvider";
import {
  addCreatedContactToReturnPath,
  getSafeParcoursReturnPath,
  PARCOURS_CONTACT_ROLE_RANK,
} from "../../parcours/helpers/parcours-contact-creation";
import { parcoursKeys } from "../../parcours/api/parcours.keys";
import GroupUserCreationProgress from "../../group/components/GroupUserCreationProgress";

const UserAdd = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useContext(AuthContext);
  const returnTo = searchParams.get("returnTo");
  const safeReturnTo = getSafeGroupReturnPath(returnTo);
  const safeParcoursReturnTo = safeReturnTo
    ? null
    : getSafeParcoursReturnPath(returnTo);
  const queryClient = useQueryClient();
  const requestedRoleRank = Number(searchParams.get("roleRank"));
  const currentUserRank = user?.roles.length
    ? (user.roles[0]?.rank ?? 4)
    : 4;
  const initialRoleRank = safeParcoursReturnTo ? PARCOURS_CONTACT_ROLE_RANK : safeReturnTo ? 3 :
    [1, 2, 3].includes(requestedRoleRank) &&
    requestedRoleRank > currentUserRank
      ? requestedRoleRank
      : undefined;
  const initialSendEmail = searchParams.get("invite") === "true";

  // Le message du serveur est relayé au formulaire, qui le signale à la fois
  // en toast et sous le champ concerné quand il porte sur l'email.
  const [submitError, setSubmitError] = useState<{
    message: string;
    conflictingEmail: string | null;
  } | null>(null);

  const { mutate, isPending } = useMutation({
    mutationFn: ({
      userData,
      file,
    }: {
      userData: Record<string, unknown>;
      file: File | null;
    }) => userApi.mutations.create(userData, file, safeReturnTo ? "group" : safeParcoursReturnTo ? "parcours" : undefined),
    onSuccess: (data) => {
      toast.success(data.message ?? "Utilisateur créé avec succès");
      const groupReturnPath = data.userId
        ? addStudentToGroupReturnPath(safeReturnTo, data.userId)
        : safeReturnTo;
      if (safeParcoursReturnTo) {
        // Le nouveau membre doit apparaître dans la liste des contacts sélectionnables.
        void queryClient.invalidateQueries({
          queryKey: parcoursKeys.availableContacts(),
        });
      }
      const parcoursReturnPath =
        safeParcoursReturnTo && data.userId
          ? addCreatedContactToReturnPath(safeParcoursReturnTo, data.userId)
          : safeParcoursReturnTo;
      navigate(groupReturnPath ?? parcoursReturnPath ?? "/admin/user");
    },
    onError: (error, variables) => {
      // Sur ces deux routes, un 409 ne peut venir que de l'adresse email :
      // le message est donc aussi épinglé sous le champ, avec l'adresse
      // refusée pour que la correction fasse disparaître le repère.
      setSubmitError({
        message: getApiErrorMessage(error, "L'utilisateur n'a pas pu être créé."),
        conflictingEmail: isConflictError(error)
          ? String(variables.userData.email ?? "")
          : null,
      });
    },
  });

  const handleSubmit = (
    userData: Record<string, unknown>,
    file: File | null,
  ) => {
    setSubmitError(null);
    mutate({ userData, file });
  };

  return (
    <>
      <UserForm
        onSubmitForm={handleSubmit}
        error={submitError?.message}
        emailConflict={
          submitError?.conflictingEmail
            ? {
                email: submitError.conflictingEmail,
                message: submitError.message,
              }
            : undefined
        }
        isLoading={isPending}
        initialRoleRank={initialRoleRank}
        initialRoleId={searchParams.get("role") ?? undefined}
        requiredRoleRank={safeParcoursReturnTo ? PARCOURS_CONTACT_ROLE_RANK : safeReturnTo ? 3 : undefined}
        initialSendEmail={initialSendEmail}
        cancelTo={safeReturnTo ?? safeParcoursReturnTo ?? undefined}
        groupCreationContext={safeReturnTo ? (invitation) => <GroupUserCreationProgress returnTo={safeReturnTo} action={invitation} /> : undefined}
      />
    </>
  );
};

export default UserAdd;
