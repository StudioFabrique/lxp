import { LoaderCircle } from "lucide-react";
import { useContext, useEffect, useId, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { roleFormSchema } from "../../role.schema";
import { useFormField } from "../../../../components/form/useFormField";
import { showFormErrors } from "../../../../components/form/form-errors";
import QuestionMarkTooltip from "../../../../components/UI/question-mark-tooltip/question-mark-tooltip";
import BoxWrapper from "../../../../components/wrappers/BoxWrapper";
import { AuthContext } from "../../../../store/AuthProvider";
import { getApiErrorMessage } from "../../../../utils/helpers/api-error-message";
import type Role from "../../../../utils/interfaces/role";
import { roleApi, type RoleFormPayload } from "../../api/role.api";
import { setInputStyle } from "../../helpers/formClasses";
import RoleTypeSelector from "./RoleTypeSelector";
import ModifiedIndicator from "../../../../components/form/ModifiedIndicator";
import ModifiedFieldsProvider from "../../../../components/form/ModifiedFieldsProvider";
import { useHasFormChanges } from "../../../../components/form/useHasFormChanges";
import DisabledReason from "../../../../components/UI/disabled-reason";
import {
  NO_CHANGES_REASON,
  EMPTY_FORM_REASON,
} from "../../../../components/form/save-block-reasons";
import { confirmChanges } from "../../../../components/UI/changes-confirmation/confirm-changes";
import { describeChanges } from "../../../../components/UI/changes-confirmation/describe-changes";

type RoleFormProps = {
  role?: Role;
  duplicateFrom?: Role;
  embedded?: boolean;
  onRoleCreated?: () => void;
  /** Reçoit l'identifiant du rôle quand la soumission a créé un rôle. */
  onSuccess?: (createdRoleId?: string) => void;
};
import {
  DEFAULT_ROLE_LABELS,
  getRoleLabelForRank,
} from "../../helpers/role-labels";
import { useUnsavedChanges } from "../../../../components/UI/unsaved-changes/useUnsavedChanges";

const getInitialLabel = (role?: Role, duplicateFrom?: Role) =>
  role?.label ?? (duplicateFrom ? `${duplicateFrom.label} (copie)` : "");

const RoleForm = ({
  role,
  duplicateFrom,
  embedded = false,
  onRoleCreated,
  onSuccess,
}: RoleFormProps) => {
  const { user } = useContext(AuthContext);
  const actorRank = user?.roles[0]?.rank ?? 4;
  const defaultRoleType = Math.min(actorRank + 1, 4);
  const formId = useId();
  const roleForm = useForm({
    resolver: zodResolver(roleFormSchema),
    defaultValues: {
      label: getInitialLabel(role, duplicateFrom),
      rank: role?.rank ?? duplicateFrom?.rank ?? defaultRoleType,
    },
  });
  const hasChanges = useHasFormChanges(roleForm.control);
  const [label, setLabel] = useFormField(roleForm, "label");
  const [currentRoleType, setCurrentRoleType] = useFormField(roleForm, "rank");
  const labelInputRef = useRef<HTMLInputElement | null>(null);
  const labelHasError = Boolean(roleForm.formState.errors.label);

  const finishMutation = (createdRoleId?: string) => {
    onRoleCreated?.();
    onSuccess?.(createdRoleId);
  };

  const createMutation = useMutation({
    mutationFn: (body: RoleFormPayload) => roleApi.mutations.createRole(body),
    onSuccess: (data) => {
      toast.success(data.message);
      if (!duplicateFrom) {
        setLabel("");
        setCurrentRoleType(defaultRoleType);
      }
      finishMutation(data.data._id);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Impossible de créer ce rôle."));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: string;
      body: Omit<RoleFormPayload, "duplicateFromId">;
    }) => roleApi.mutations.updateRole(id, body),
    onSuccess: (data) => {
      toast.success(data.message);
      roleForm.reset(roleForm.getValues());
      finishMutation();
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Impossible de modifier ce rôle."));
    },
  });

  const isRequestLoading = createMutation.isPending || updateMutation.isPending;

  const listChanges = (values: Parameters<Parameters<typeof roleForm.handleSubmit>[0]>[0]) => {
    const changes = describeChanges(
      roleForm.formState.defaultValues,
      values,
      {
        label: "Nom du rôle",
        rank: {
          label: "Modèle de rôle",
          format: (rank) =>
            getRoleLabelForRank(DEFAULT_ROLE_LABELS, Number(rank), "Root"),
        },
      },
    );
    return changes;
  };
  useUnsavedChanges(() =>
    role ? listChanges(roleForm.getValues()) : [],
  );

  const handleSubmitRole = roleForm.handleSubmit(async (values) => {
    if (isRequestLoading) return;
    const body = { label: values.label, rank: values.rank };

    if (role) {
      const changes = listChanges(values);
      if (!(await confirmChanges(changes))) return;
      updateMutation.mutate({ id: role._id, body });
      return;
    }

    createMutation.mutate({
      ...body,
      duplicateFromId: duplicateFrom?._id,
    });
  }, showFormErrors);

  useEffect(() => {
    labelInputRef.current?.focus();
  }, []);

  const form = (
    <ModifiedFieldsProvider control={roleForm.control} enabled={Boolean(role)}>
      <form
        autoComplete="off"
        className="grid grid-cols-1 w-full min-w-0 gap-5 md:grid-cols-2"
        onSubmit={handleSubmitRole}
      >
        <div className="flex min-w-0 flex-col gap-y-1 md:col-span-2">
          <div className="flex items-center gap-2">
            <label htmlFor={`${formId}-label`}>
              Nom du rôle *
              <ModifiedIndicator name="label" />
            </label>
            <QuestionMarkTooltip
              tooltipPosition="left"
              tooltipValue="Nom du rôle visible pour les utilisateurs de l'application"
            />
          </div>
          <input
            aria-invalid={labelHasError}
            ref={labelInputRef}
            name="label"
            id={`${formId}-label`}
            className={setInputStyle(labelHasError)}
            maxLength={50}
            onChange={(event) => setLabel(event.target.value)}
            value={label}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-y-2 md:col-span-2">
          <div className="flex items-center gap-2">
            <span id={`${formId}-model-label`}>
              Modèle de rôle *
              <ModifiedIndicator
                name="rank"
                format={(rank) =>
                  getRoleLabelForRank(DEFAULT_ROLE_LABELS, Number(rank), "Root")
                }
              />
            </span>
            <QuestionMarkTooltip tooltipValue="Affecte un modèle de permissions prédéfinies au rôle actuel" />
          </div>
          <RoleTypeSelector
            id={`${formId}-model`}
            currentRoleType={currentRoleType}
            onSetCurrentRoleType={setCurrentRoleType}
            editMode={Boolean(role)}
            disabled={Boolean(duplicateFrom || (role && role.protection >= 1))}
            minimumRank={actorRank}
          />
        </div>

        <div className="flex items-end md:col-span-2 md:justify-end">
          <DisabledReason
            reason={
              duplicateFrom || hasChanges
                ? undefined
                : role
                  ? NO_CHANGES_REASON
                  : EMPTY_FORM_REASON
            }
            className="w-full md:w-auto"
          >
            <button
              type="submit"
              className="btn btn-primary text-base-100 w-full md:w-auto"
              // Une copie est enregistrable telle quelle.
              disabled={isRequestLoading || (!duplicateFrom && !hasChanges)}
            >
              {role ? "Enregistrer" : duplicateFrom ? "Dupliquer" : "Créer"}
              {isRequestLoading ? (
                <LoaderCircle className="size-5 animate-spin" />
              ) : null}
            </button>
          </DisabledReason>
        </div>
      </form>
    </ModifiedFieldsProvider>
  );

  if (embedded) return form;

  return (
    <div className="flex flex-col gap-5">
      <span className="ml-2 flex flex-col gap-y-1">
        <h2 className="text-xl font-bold">
          {role ? "Détails du rôle" : "Création d'un rôle"}
        </h2>
        <p className="text-sm">
          {role
            ? "Vous pouvez modifier les informations du rôle"
            : "Après avoir créé un rôle, vous pourrez lui ajouter des permissions"}
        </p>
      </span>
      <BoxWrapper>{form}</BoxWrapper>
    </div>
  );
};

export default RoleForm;
