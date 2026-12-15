import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import { useContext, useId, useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { Link } from "react-router";

import { useHasFormChanges } from "../../../../components/form/useHasFormChanges";
import { NO_CHANGES_REASON } from "../../../../components/form/save-block-reasons";
import PageHeader from "../../../../components/headers/PageHeader";
import { confirmChanges } from "../../../../components/UI/changes-confirmation/confirm-changes";
import DisabledReason from "../../../../components/UI/disabled-reason";
import { useUnsavedChanges } from "../../../../components/UI/unsaved-changes/useUnsavedChanges";
import BoxWrapper from "../../../../components/wrappers/BoxWrapper";
import { AbilityContext } from "../../../../rbac/AbilityProvider";
import { getApiErrorMessage } from "../../../../utils/helpers/api-error-message";
import type Role from "../../../../utils/interfaces/role";
import { roleApi } from "../../api/role.api";
import {
  getCapabilityGroupsForRank,
  describeCapabilityChanges,
  getCapabilityStates,
  getPermissionChanges,
  type CapabilityState,
} from "../../helpers/capabilities";
import { getRoleScopeDescription } from "../../helpers/role-scope";
import {
  roleCapabilitiesSchema,
  type RoleCapabilitiesFormValues,
} from "../../role-capabilities.schema";
import CapabilityField from "./CapabilityField";
import LockedRoleNotice from "./LockedRoleNotice";

type RoleCapabilitiesFormProps = {
  role: Role;
  permissions: string[];
};

export default function RoleCapabilitiesForm({
  role,
  permissions,
}: Readonly<RoleCapabilitiesFormProps>) {
  const formId = useId();
  const queryClient = useQueryClient();
  const ability = useContext(AbilityContext);
  const locked = role.protection >= 2;
  const readOnly = locked || !ability.can("update", "role");
  const values = useMemo(
    () => ({ capabilities: getCapabilityStates(permissions) }),
    [permissions],
  );
  const form = useForm<RoleCapabilitiesFormValues>({
    resolver: zodResolver(roleCapabilitiesSchema),
    defaultValues: values,
    values,
    resetOptions: { keepDirtyValues: true },
  });
  const hasChanges = useHasFormChanges(form.control);

  const listChanges = (current: Record<string, CapabilityState>) =>
    describeCapabilityChanges(values.capabilities, current);
  useUnsavedChanges(() => listChanges(form.getValues("capabilities")));

  const mutation = useMutation({
    mutationFn: (capabilities: Record<string, CapabilityState>) =>
      roleApi.mutations.updatePermissions(
        role._id,
        getPermissionChanges(values.capabilities, capabilities),
      ),
    onSuccess: async (data, capabilities) => {
      toast.success(data.message);
      form.reset({ capabilities });
      void queryClient.invalidateQueries({ queryKey: ["roles"] });
      await queryClient.invalidateQueries({
        queryKey: ["permission-resources", role._id],
      });
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, "Impossible d'enregistrer les droits."),
      );
    },
  });

  const handleSubmit = form.handleSubmit(async ({ capabilities }) => {
    if (mutation.isPending) return;
    if (!(await confirmChanges(listChanges(capabilities)))) return;
    mutation.mutate(capabilities);
  });

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={`Droits du rôle « ${role.label} »`}
        description={getRoleScopeDescription(role.rank)}
      >
        <Link to="/admin/roles" className="btn btn-ghost">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Retour aux rôles
        </Link>
        {readOnly ? null : (
          <DisabledReason reason={hasChanges ? undefined : NO_CHANGES_REASON}>
            <button
              type="submit"
              // L'en-tête peut être déplacé hors du formulaire sur mobile.
              form={formId}
              className="btn btn-primary"
              disabled={!hasChanges || mutation.isPending}
            >
              Enregistrer
              {mutation.isPending ? (
                <LoaderCircle className="size-5 animate-spin" />
              ) : null}
            </button>
          </DisabledReason>
        )}
      </PageHeader>

      {locked ? <LockedRoleNotice role={role} /> : null}

      {/* Le formulaire n'englobe pas l'avis : sa modale contient son propre formulaire. */}
      <form id={formId} onSubmit={handleSubmit}>
        <div className="gap-4 lg:columns-2">
          {getCapabilityGroupsForRank(role.rank).map((group) => (
            <BoxWrapper
              key={group.title}
              className="mb-4 h-auto break-inside-avoid"
            >
              <fieldset className="flex flex-col gap-4">
                <legend className="mb-4 font-bold">{group.title}</legend>
                {group.capabilities.map((capability) => (
                  <Controller
                    key={capability.id}
                    control={form.control}
                    name={`capabilities.${capability.id}`}
                    render={({ field }) => (
                      <CapabilityField
                        capability={capability}
                        state={field.value}
                        disabled={readOnly || mutation.isPending}
                        onChange={field.onChange}
                      />
                    )}
                  />
                ))}
              </fieldset>
            </BoxWrapper>
          ))}
        </div>
      </form>
    </div>
  );
}
