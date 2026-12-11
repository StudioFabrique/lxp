import type { ReactNode } from "react";
import { FormProvider, type UseFormReturn } from "react-hook-form";
import { Link } from "react-router";
import { LoaderCircle } from "lucide-react";

import Informations from "./GroupFormInformations";
import Details from "./GroupFormDetails";
import FromParcoursWarning from "./GroupFormParcoursWarning";
import Header from "../../../../../src/components/headers/Header";
import PageWrapper from "../../../../components/wrappers/PageWrapper";
import type { GroupFormValues } from "../../group.schema";
import { cn } from "../../../../utils/cn";
import type Group from "../../../../utils/interfaces/group";
import GroupTeachers from "./GroupTeachers";
import GroupCreationTeachers from "./GroupCreationTeachers";
import ModifiedFieldsProvider from "../../../../components/form/ModifiedFieldsProvider";
import { useHasFormChanges } from "../../../../components/form/useHasFormChanges";
import DisabledReason from "../../../../components/UI/disabled-reason";
import { NO_CHANGES_REASON, EMPTY_FORM_REASON } from "../../../../components/form/save-block-reasons";
import { useQueryClient } from "@tanstack/react-query";
import { confirmChanges } from "../../../../components/UI/changes-confirmation/confirm-changes";
import { describeChanges } from "../../../../components/UI/changes-confirmation/describe-changes";
import { useUnsavedChanges } from "../../../../components/UI/unsaved-changes/useUnsavedChanges";

type Props = {
  form: UseFormReturn<GroupFormValues>;
  existingGroup?: Group;
  onSubmitForm: (data: GroupFormValues) => void;
  isLoading: boolean;
  isEditing: boolean;
  /** Apprenants ajoutés, retirés ou modifiés : ils ne font pas partie du formulaire. */
  hasUserChanges?: boolean;
  gridType?: "cols" | "rows";
  fromParcours?: string;
  children?: ReactNode;
};

const GroupForm = ({
  form,
  existingGroup,
  onSubmitForm,
  isLoading,
  isEditing,
  hasUserChanges = false,
  gridType,
  fromParcours,
  children,
}: Props) => {
  const hasFormChanges = useHasFormChanges(form.control);
  const hasChanges = hasFormChanges || hasUserChanges;
  const queryClient = useQueryClient();
  const titleOf = (queryKey: unknown[], id: unknown) =>
    id === 0
      ? "Aucun"
      : queryClient
          .getQueryData<Array<{ id: number; title: string }>>(queryKey)
          ?.find((item) => item.id === id)?.title;

  const listChanges = (values: GroupFormValues) => {
    const changes = describeChanges(form.formState.defaultValues, values, {
      name: "Titre du groupe",
      formationId: {
        label: "Formation",
        format: (id) => titleOf(["formations", "group-form"], id),
      },
      parcoursId: {
        label: "Parcours",
        format: (id) =>
          titleOf(["parcours", "by-formation", values.formationId], id),
      },
    });
    if (hasUserChanges) changes.push({ label: "Apprenants du groupe" });
    return changes;
  };
  useUnsavedChanges(() =>
    isEditing ? listChanges(form.getValues()) : [],
  );

  const handleValidSubmit = async (values: GroupFormValues) => {
    if (isEditing) {
      const changes = listChanges(values);
      if (!(await confirmChanges(changes))) return;
    }
    onSubmitForm(values);
  };

  const cancelTo = fromParcours
    ? `/admin/parcours/edit/${fromParcours}?step=6`
    : "/admin/group";

  return (
    <FormProvider {...form}>
      <ModifiedFieldsProvider control={form.control} enabled={isEditing}>
      <PageWrapper
        as="form"
        autoComplete="off"
        onSubmit={form.handleSubmit(handleValidSubmit)}
      >
        <Header
          title={isEditing ? "Modifier un groupe" : "Créer un groupe"}
          description="Renseignez les informations du groupe et choisissez les apprenants qui le composent"
        >
          <div className="flex gap-2">
            <Link to={cancelTo} className="btn btn-outline md:w-32 normal-case">
              Annuler
            </Link>

            <DisabledReason reason={hasChanges ? undefined : isEditing ? NO_CHANGES_REASON : EMPTY_FORM_REASON} position="bottom">
<button
              type="submit"
              className="btn btn-primary min-w-32 normal-case"
              disabled={isLoading || !hasChanges}
            >
              {isLoading && <LoaderCircle className="h-4 w-4 animate-spin" />}
              {isLoading ? "Sauvegarde…" : "Sauvegarder"}
            </button>
</DisabledReason>
          </div>
        </Header>

        <div
          className={cn("grid", gridType === "rows" ? "grid-rows-2" : "grid-cols-2", "max-lg:grid-cols-1 gap-5")}
        >
          <div>
            <Informations isLoading={isLoading} />
          </div>
          {!fromParcours ? (
            <Details />
          ) : (
            <FromParcoursWarning parcoursId={Number(fromParcours)} />
          )}
        </div>
        {isEditing ? <GroupTeachers group={existingGroup} /> : <GroupCreationTeachers />}
      </PageWrapper>
      </ModifiedFieldsProvider>
      {children}
    </FormProvider>
  );
};

export default GroupForm;
