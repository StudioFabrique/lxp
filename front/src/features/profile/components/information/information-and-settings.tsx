import { toTitleCase } from "../../../../utils/helpers/text-helpers";
import { useFormField } from "../../../../components/form/useFormField";
import { FC, Ref, useEffect, useState } from "react";
import Info from "./info";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { profileInformationSchema } from "../../schemas/info-schema";
import { profileApi } from "../../api/profile.api";
import Loader from "../../../../components/loaders/Loader";
import ProfileItemsEditor from "./ProfileItemsEditor";
import type Hobby from "../../../user/interfaces/hobby";
import type { Link } from "../../../user/interfaces/link";
import type { z } from "zod";
import ModifiedFieldsProvider from "../../../../components/form/ModifiedFieldsProvider";
import { confirmChanges } from "../../../../components/UI/changes-confirmation/confirm-changes";
import { describeChanges } from "../../../../components/UI/changes-confirmation/describe-changes";
import { getApiErrorMessage } from "../../../../utils/helpers/api-error-message";
import { useUnsavedChanges } from "../../../../components/UI/unsaved-changes/useUnsavedChanges";

type UserInformation = {
  _id: string;
  firstname: string;
  lastname: string;
  nickname?: string;
  email: string;
  address: string;
  city: string;
  postCode?: string;
  phoneNumber?: string;
  hobbies?: Hobby[];
  links?: Link[];
};

const InformationAndSettings: FC<{
  formRef: Ref<HTMLFormElement>;
  onSaved?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  /** Suit l'enregistrement en cours, pour que le conteneur (modale) désactive ses boutons. */
  onSubmittingChange?: (submitting: boolean) => void;
  isStudent?: boolean;
}> = ({ formRef, onSaved, onDirtyChange, onSubmittingChange, isStudent = false }) => {
  const [isLoading, setIsLoading] = useState(true);

  const form = useForm({
    resolver: zodResolver(profileInformationSchema),
    defaultValues: {
      firstname: "",
      lastname: "",
      nickname: "",
      email: "",
      address: "",
      city: "",
      postCode: "",
      phoneNumber: "",
      hobbies: [] as Hobby[],
      links: [] as Link[],
    },
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
    reset,
  } = form;
  const [hobbies, setHobbies] = useFormField(form, "hobbies");
  const [links, setLinks] = useFormField(form, "links");

  const [userData, setUserData] = useState<UserInformation>();
  const listChanges = (data: Parameters<Parameters<typeof form.handleSubmit>[0]>[0]) => {
    const changes = describeChanges(form.formState.defaultValues, data, {
      firstname: "Prénom",
      lastname: "Nom",
      nickname: "Pseudo",
      email: "Email",
      address: "Adresse",
      city: "Ville",
      postCode: "Code postal",
      phoneNumber: "Téléphone",
      hobbies: "Mes passions",
      links: "Mes liens",
    });
    return changes;
  };
  useUnsavedChanges(() =>
    isLoading ? [] : listChanges(form.getValues()),
  );

  const onSubmit = async (data: z.infer<typeof profileInformationSchema>) => {
    if (isSubmitting) return;
    const changes = listChanges(data);
    if (!(await confirmChanges(changes))) return;
    const formData = new FormData();
    formData.append("data", JSON.stringify({ user: data }));

    await profileApi.mutations
      .updateInformation(formData)
      .then((response) => {
        toast.success(
          response.emailChangeRequested
            ? "Profil sauvegardé. Consultez votre nouvelle adresse pour valider l'email."
            : "Profil sauvegardé avec succès !",
        );
        reset(data);
        onSaved?.();
      })
      .catch((err) => {
        const errorMessage = getApiErrorMessage(err, "Erreur inconnue");
        toast.error(errorMessage);
      });
  };

  useEffect(() => {
    profileApi.queries
      .getInformation()
      .then((data) => setUserData(data.data))
      .catch((err) => {
        const errorMessage = getApiErrorMessage(err, "Erreur inconnue");
        toast.error(errorMessage);
      })
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    if (userData) {
      reset({
        // Le serveur enregistre les noms en minuscules : on les affiche avec leurs majuscules.
        firstname: toTitleCase(userData.firstname),
        lastname: toTitleCase(userData.lastname),
        nickname: userData.nickname ?? "",
        email: userData.email,
        address: userData.address ?? "",
        city: userData.city ?? "",
        postCode: userData.postCode ?? "",
        phoneNumber: userData.phoneNumber ?? "",
        hobbies: userData.hobbies ?? [],
        links: userData.links ?? [],
      });
    }
  }, [userData, reset]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);

  if (isLoading) return <Loader />;

  return (
    <ModifiedFieldsProvider control={form.control}>
    <form
      ref={formRef}
      onSubmit={handleSubmit(onSubmit, (errs) => {
        const firstError = Object.values(errs)[0];
        if (firstError?.message) toast.error(firstError.message);
      })}
    >
      <Info formProps={{ register, errors }} />
      {isStudent && (
        <ProfileItemsEditor
          hobbies={hobbies}
          links={links}
          onHobbiesChange={(items) => {
            setHobbies(items);
          }}
          onLinksChange={(items) => {
            setLinks(items);
          }}
        />
      )}
    </form>
    </ModifiedFieldsProvider>
  );
};

export default InformationAndSettings;
